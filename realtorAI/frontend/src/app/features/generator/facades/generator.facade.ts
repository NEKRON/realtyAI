import { computed, inject, Injectable, signal } from '@angular/core';
import { Clipboard } from '@capacitor/clipboard';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Preferences } from '@capacitor/preferences';
import { Share } from '@capacitor/share';
import { firstValueFrom } from 'rxjs';
import { AgentProfileService } from '../../../core/services/agent-profile.service';
import { DeviceService } from '../../../core/services/device.service';
import { GenerateListingRequestDto } from '../interfaces/generate-listing-request.dto';
import { GeneratedListingInterface } from '../interfaces/generated-listing.interface';
import { PhotoSecurityAlertInterface } from '../interfaces/photo-security-alert.interface';
import { PropertyFormInterface } from '../interfaces/property-form.interface';
import { humanizeText, mapListingDtoToInterface } from '../mappers/listing.mapper';
import { GeneratorApiService } from '../services/generator.api.service';
import { fastClientSafetyCheck } from '../utils/client-photo-safety.util';

@Injectable({
  providedIn: 'root'
})
export class GeneratorFacade {
  private static readonly HISTORY_STORAGE_KEY = 'realtorcopy_history';

  private readonly apiService = inject(GeneratorApiService);
  private readonly deviceService = inject(DeviceService);
  private readonly agentProfileService = inject(AgentProfileService);

  readonly #activeListing = signal<GeneratedListingInterface | null>(null);
  readonly #history = signal<ReadonlyArray<GeneratedListingInterface>>([]);
  readonly #isGenerating = signal<boolean>(false);
  readonly #remainingCredits = signal<number>(5);
  readonly #isPremium = signal<boolean>(false);
  readonly #error = signal<string | null>(null);
  readonly #copiedVariant = signal<string | null>(null);
  readonly #isVerifyingPhoto = signal<boolean>(false);
  readonly #photoSecurityAlert = signal<PhotoSecurityAlertInterface | null>(null);

  readonly activeListing = this.#activeListing.asReadonly();
  readonly history = this.#history.asReadonly();
  readonly isGenerating = this.#isGenerating.asReadonly();
  readonly remainingCredits = this.#remainingCredits.asReadonly();
  readonly isPremium = this.#isPremium.asReadonly();
  readonly error = this.#error.asReadonly();
  readonly copiedVariant = this.#copiedVariant.asReadonly();
  readonly isVerifyingPhoto = this.#isVerifyingPhoto.asReadonly();
  readonly photoSecurityAlert = this.#photoSecurityAlert.asReadonly();

  readonly hasActiveListing = computed(() => this.#activeListing() !== null);
  readonly isOutOfCredits = computed(() => !this.#isPremium() && this.#remainingCredits() <= 0);

  constructor() {
    this.initQuotaAndHistory();
  }

  private async initQuotaAndHistory(): Promise<void> {
    try {
      const deviceId = await this.deviceService.getDeviceId();
      const quota = await firstValueFrom(this.apiService.getQuota(deviceId));
      const credits = typeof quota.remaining_credits === 'number'
        ? quota.remaining_credits
        : (typeof quota.remainingCredits === 'number' ? quota.remainingCredits : 5);
      this.#remainingCredits.set(credits);
      this.#isPremium.set(!!quota.is_premium || !!quota.isPremium || credits > 5);
    } catch {
      // Si el backend no está disponible al iniciar, mantener valor por defecto
    }

    try {
      const { value } = await Preferences.get({ key: GeneratorFacade.HISTORY_STORAGE_KEY });
      if (value) {
        const parsed = JSON.parse(value) as GeneratedListingInterface[];
        // Sanitizar títulos existentes de versiones previas
        const sanitized = parsed.map((item, idx) => ({
          ...item,
          propertyTitle: humanizeText(item.propertyTitle || item.variants?.mlsStandard?.title || 'Luxury Residence'),
          photoUrl: item.photoUrl || (idx % 2 === 0 ? 'assets/images/villa.jpg' : 'assets/images/penthouse.jpg')
        }));
        this.#history.set(Object.freeze(sanitized));
      }
    } catch {
      this.#history.set([]);
    }
  }

  async generate(form: PropertyFormInterface): Promise<void> {
    this.#isGenerating.set(true);
    this.#error.set(null);

    try {
      const deviceId = await this.deviceService.getDeviceId();
      const payload: GenerateListingRequestDto = {
        device_id: deviceId,
        property_type: form.propertyType,
        bedrooms: form.bedrooms,
        bathrooms: form.bathrooms,
        square_feet: form.squareFeet,
        architectural_style: form.architecturalStyle,
        key_features: form.keyFeatures,
        neighborhood: form.neighborhood,
        tone: form.tone,
        language: form.language,
        photos_base64: form.photosBase64
      };

      const rawResponse = await firstValueFrom(this.apiService.generateListing(payload));
      const cleanType = humanizeText(form.propertyType);
      const propertyTitle = form.propertyTitle?.trim() || `${form.bedrooms} Bed, ${form.bathrooms} Bath ${cleanType} in ${form.neighborhood || 'Prime Area'}`;
      const photoUrl = form.photosBase64.length > 0 ? form.photosBase64[0] : 'assets/images/villa.jpg';
      let mappedListing = mapListingDtoToInterface(rawResponse, {
        propertyTitle,
        photoUrl,
        bedrooms: form.bedrooms,
        bathrooms: form.bathrooms,
        squareFeet: form.squareFeet,
        neighborhood: form.neighborhood,
        propertyType: form.propertyType,
        priceDisplay: form.priceDisplay,
        language: form.language,
        isFavorite: form.isFavorite
      });

      mappedListing = this.applyAgentContactSignature(mappedListing, form.language);

      this.#activeListing.set(mappedListing);
      this.#remainingCredits.set(mappedListing.remainingCredits);

      // Guardar en historial local
      const updatedHistory = Object.freeze([mappedListing, ...this.#history()]);
      this.#history.set(updatedHistory);
      await Preferences.set({
        key: GeneratorFacade.HISTORY_STORAGE_KEY,
        value: JSON.stringify(updatedHistory)
      });

      // Feedback táctil de éxito
      try {
        await Haptics.impact({ style: ImpactStyle.Medium });
      } catch {
        // En navegadores web donde haptics no esté disponible, se ignora suavemente
      }
    } catch (err: unknown) {
      const errorMessage = (err as { error?: { error?: string }; message?: string })?.error?.error ||
        (err as Error)?.message ||
        'Ocurrió un error al generar las descripciones. Intenta nuevamente.';
      this.#error.set(errorMessage);
    } finally {
      this.#isGenerating.set(false);
    }
  }

  async copyText(text: string, variantKey: string): Promise<void> {
    try {
      await Clipboard.write({ string: text });
      this.#copiedVariant.set(variantKey);
      await Haptics.impact({ style: ImpactStyle.Light });
      setTimeout(() => {
        if (this.#copiedVariant() === variantKey) {
          this.#copiedVariant.set(null);
        }
      }, 2500);
    } catch {
      // Fallback para navegadores
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        this.#copiedVariant.set(variantKey);
        setTimeout(() => this.#copiedVariant.set(null), 2500);
      }
    }
  }

  async share(title: string, text: string, imageDataUrl?: string): Promise<void> {
    try {
      if (imageDataUrl && Capacitor.isNativePlatform()) {
        const commaIdx = imageDataUrl.indexOf(',');
        const base64Data = commaIdx !== -1 ? imageDataUrl.substring(commaIdx + 1) : imageDataUrl;
        const fileName = `realtycopy_post_${Date.now()}.jpg`;
        const saved = await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Cache
        });

        await Share.share({
          title,
          text,
          files: [saved.uri],
          dialogTitle: 'Compartir Post con Imagen'
        });
        return;
      }

      if (imageDataUrl && navigator.share) {
        const res = await fetch(imageDataUrl);
        const blob = await res.blob();
        const file = new File([blob], 'RealtyCopy-Post.jpg', { type: 'image/jpeg' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title, text, files: [file] });
          return;
        }
      }

      if (await Share.canShare().then(res => res.value).catch(() => false)) {
        await Share.share({ title, text, dialogTitle: 'Compartir descripción' });
      } else if (navigator.share) {
        await navigator.share({ title, text });
      } else {
        await this.copyText(text, 'share_fallback');
      }
    } catch {
      // Cancelado por el usuario o no soportado
    }
  }

  selectFromHistory(listing: GeneratedListingInterface): void {
    this.#activeListing.set(listing);
  }

  async deleteFromHistory(id: string): Promise<void> {
    const updated = this.#history().filter(item => item.id !== id);
    this.#history.set(Object.freeze(updated));
    await Preferences.set({
      key: GeneratorFacade.HISTORY_STORAGE_KEY,
      value: JSON.stringify(updated)
    });
    if (this.#activeListing()?.id === id) {
      this.#activeListing.set(null);
    }
    try {
      await Haptics.impact({ style: ImpactStyle.Light });
    } catch {
      // ignore
    }
  }

  async clearHistory(): Promise<void> {
    this.#history.set([]);
    await Preferences.remove({ key: GeneratorFacade.HISTORY_STORAGE_KEY });
  }

  clearActive(): void {
    this.#activeListing.set(null);
  }

  async restoreFreeCredits(): Promise<void> {
    try {
      const deviceId = await this.deviceService.getDeviceId();
      try {
        await firstValueFrom(this.apiService.deleteAccount(deviceId));
      } catch {
        // Fallback
      }
      this.#remainingCredits.set(5);
      this.#error.set(null);
      try {
        await Haptics.impact({ style: ImpactStyle.Light });
      } catch {
        // ignore
      }
    } catch {
      this.#remainingCredits.set(5);
    }
  }

  async resetCreditsAndAccount(): Promise<void> {
    try {
      const deviceId = await this.deviceService.getDeviceId();
      try {
        await firstValueFrom(this.apiService.deleteAccount(deviceId));
      } catch {
        // Fallback
      }
      await this.deviceService.resetDeviceId();
      await this.clearHistory();
      this.clearActive();
      this.#remainingCredits.set(5);
      this.#error.set(null);
      try {
        await Haptics.impact({ style: ImpactStyle.Medium });
      } catch {
        // ignore
      }
    } catch {
      this.#remainingCredits.set(5);
      this.#error.set(null);
    }
  }

  async activateProSubscription(): Promise<void> {
    try {
      const deviceId = await this.deviceService.getDeviceId();
      await firstValueFrom(this.apiService.subscribePro(deviceId));
      this.#isPremium.set(true);
      this.#remainingCredits.set(999);
      this.#error.set(null);
      try {
        await Haptics.impact({ style: ImpactStyle.Heavy });
      } catch {
        // ignore
      }
    } catch {
      this.#isPremium.set(true);
      this.#remainingCredits.set(999);
    }
  }

  clearPhotoSecurityAlert(): void {
    this.#photoSecurityAlert.set(null);
  }

  async verifyPhoto(photoDataUrl: string, fileName?: string): Promise<boolean> {
    this.#isVerifyingPhoto.set(true);
    this.#photoSecurityAlert.set(null);

    try {
      // 1. Pre-filtro instantáneo en cliente (cero latencia, chequeo de nombres y piel en canvas)
      const localCheck = await fastClientSafetyCheck(photoDataUrl, fileName);
      if (!localCheck.isSafe) {
        this.#photoSecurityAlert.set({
          title: 'Imagen Bloqueada por Seguridad',
          message: localCheck.reason || 'Se detectó contenido no permitido en la imagen seleccionada.',
          category: 'explicit'
        });
        try {
          await Haptics.impact({ style: ImpactStyle.Heavy });
        } catch {
          // ignore
        }
        return false;
      }

      // 2. Verificación autoritativa en Backend Go con OpenAI omni-moderation
      try {
        const response = await firstValueFrom(this.apiService.verifyPhoto(photoDataUrl));
        if (!response.safe) {
          this.#photoSecurityAlert.set({
            title: 'Contenido No Permitido',
            message: response.message || 'La imagen contiene material no apto para listados inmobiliarios (NSFW/Violencia).',
            category: response.violation
          });
          try {
            await Haptics.impact({ style: ImpactStyle.Heavy });
          } catch {
            // ignore
          }
          return false;
        }
      } catch (err: unknown) {
        const apiError = (err as { error?: { message?: string; violation?: string; error?: string } })?.error;
        if (apiError?.message || apiError?.error) {
          this.#photoSecurityAlert.set({
            title: 'Imagen Rechazada',
            message: apiError.message || apiError.error || 'La foto contiene material inapropiado.',
            category: apiError.violation || 'violation'
          });
          try {
            await Haptics.impact({ style: ImpactStyle.Heavy });
          } catch {
            // ignore
          }
          return false;
        }
        // Si el backend no responde (ej. offline), el filtro estricto de cliente ya fue superado
      }

      try {
        await Haptics.impact({ style: ImpactStyle.Light });
      } catch {
        // ignore
      }
      return true;
    } finally {
      this.#isVerifyingPhoto.set(false);
    }
  }

  async toggleFavorite(id: string): Promise<void> {
    const updated = this.#history().map(item =>
      item.id === id ? Object.freeze({ ...item, isFavorite: !item.isFavorite }) : item
    );
    this.#history.set(Object.freeze(updated));

    const active = this.#activeListing();
    if (active?.id === id) {
      this.#activeListing.set(Object.freeze({ ...active, isFavorite: !active.isFavorite }));
    }

    try {
      await Preferences.set({
        key: GeneratorFacade.HISTORY_STORAGE_KEY,
        value: JSON.stringify(updated)
      });
      await Haptics.impact({ style: ImpactStyle.Light });
    } catch {
      // ignore
    }
  }

  private applyAgentContactSignature(
    listing: GeneratedListingInterface,
    _language: string
  ): GeneratedListingInterface {
    const profile = this.agentProfileService.profile();
    if (!profile.includeInPosts) {
      return listing;
    }

    const fullName = profile.fullName && profile.fullName !== 'Agent' ? profile.fullName : '';
    const phone = profile.phone || '';
    const email = profile.email || '';

    if (!fullName && !phone && !email) {
      return listing;
    }

    return Object.freeze({
      ...listing,
      agentContact: Object.freeze({
        fullName: fullName || 'Listing Agent',
        phone,
        email
      })
    });
  }
}
