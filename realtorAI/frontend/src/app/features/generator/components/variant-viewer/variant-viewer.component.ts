import { ChangeDetectionStrategy, Component, computed, effect, input, output, signal } from '@angular/core';
import { ListingVariantEnum } from '../../enums/listing-variant.enum';
import { GeneratedListingInterface } from '../../interfaces/generated-listing.interface';
import { humanizeText } from '../../mappers/listing.mapper';
import { downloadPropertyDossierPdf } from '../../utils/pdf-dossier.util';
import { FlyerFormat, generateSocialFlyerDataUrl } from '../../utils/social-flyer.util';

@Component({
  selector: 'app-variant-viewer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './variant-viewer.component.html',
  styleUrl: './variant-viewer.component.scss'
})
export class VariantViewerComponent {
  readonly listing = input.required<GeneratedListingInterface>();
  readonly copiedKey = input<string | null>(null);

  readonly copyClicked = output<{ text: string; key: string }>();
  readonly shareClicked = output<{ title: string; text: string; imageDataUrl?: string }>();
  readonly newListingClicked = output<void>();
  readonly favoriteToggled = output<string>();

  readonly activeTab = signal<ListingVariantEnum>(ListingVariantEnum.MLS_STANDARD);
  readonly flyerFormat = signal<FlyerFormat>('story');
  readonly flyerPreviewUrl = signal<string | null>(null);
  readonly isRenderingFlyer = signal<boolean>(false);
  readonly downloadSuccess = signal(false);
  readonly flyerDownloaded = signal(false);
  readonly VariantEnum = ListingVariantEnum;

  constructor() {
    effect(() => {
      const current = this.listing();
      const format = this.flyerFormat();
      void this.renderFlyerPreview(current, format);
    });
  }

  private async renderFlyerPreview(listing: GeneratedListingInterface, format: FlyerFormat): Promise<void> {
    this.isRenderingFlyer.set(true);
    try {
      const url = await generateSocialFlyerDataUrl(listing, format);
      this.flyerPreviewUrl.set(url);
    } catch {
      this.flyerPreviewUrl.set(null);
    } finally {
      this.isRenderingFlyer.set(false);
    }
  }

  setFlyerFormat(format: FlyerFormat): void {
    this.flyerFormat.set(format);
  }

  onDownloadFlyer(): void {
    const url = this.flyerPreviewUrl();
    if (!url) return;
    const safeTitle =
      this.cleanTitle().toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-') || 'property';
    const link = document.createElement('a');
    link.href = url;
    link.download = `Flyer-${this.flyerFormat()}-${safeTitle}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    this.flyerDownloaded.set(true);
    setTimeout(() => this.flyerDownloaded.set(false), 2200);
  }

  readonly cleanTitle = computed(() => {
    const raw = this.listing().propertyTitle || 'Luxury Residence';
    return humanizeText(raw);
  });

  readonly heroPhoto = computed(() => {
    return this.listing().photoUrl || 'assets/images/villa.jpg';
  });

  readonly displayNeighborhood = computed(() => {
    return this.listing().neighborhood || 'Prime Location';
  });

  readonly displayBedrooms = computed(() => {
    return this.listing().bedrooms ?? 4;
  });

  readonly displayBathrooms = computed(() => {
    return this.listing().bathrooms ?? 3.5;
  });

  readonly displaySqFt = computed(() => {
    const sqft = this.listing().squareFeet ?? 2850;
    return sqft.toLocaleString();
  });

  setTab(tab: ListingVariantEnum): void {
    this.activeTab.set(tab);
  }

  onCopy(text: string, key: string): void {
    const withSignature =
      key === 'mls' || key === 'mls_inline'
        ? text
        : this.appendSignatureForExport(text);
    this.copyClicked.emit({ text: withSignature, key });
  }

  onShare(title: string, text: string): void {
    this.shareClicked.emit({
      title,
      text,
      imageDataUrl: this.flyerPreviewUrl() ?? undefined
    });
  }

  onShareActive(): void {
    const item = this.listing();
    const title = this.cleanTitle();
    let text = '';

    switch (this.activeTab()) {
      case ListingVariantEnum.MLS_STANDARD:
        text = `${item.variants.mlsStandard.title}\n\n${item.variants.mlsStandard.body}`;
        break;
      case ListingVariantEnum.EMOTIONAL_STORY:
        text = this.appendSignatureForExport(`${item.variants.emotionalStory.title}\n\n${item.variants.emotionalStory.body}`);
        break;
      case ListingVariantEnum.SOCIAL_HOOKS:
        text = this.appendSignatureForExport(
          `${item.variants.socialHooks.hook}\n\n${item.variants.socialHooks.body}\n\n${item.variants.socialHooks.callToAction}\n\n${item.variants.socialHooks.hashtags.join(' ')}`
        );
        break;
    }

    this.shareClicked.emit({
      title,
      text,
      imageDataUrl: this.flyerPreviewUrl() ?? undefined
    });
  }

  private appendSignatureForExport(baseText: string): string {
    const c = this.listing().agentContact;
    if (!c) return baseText;

    const lines: string[] = [];
    if (c.fullName) lines.push(c.fullName);
    if (c.phone) lines.push(`Tel: ${c.phone}`);
    if (c.email) lines.push(`Email: ${c.email}`);

    return lines.length > 0 ? `${baseText}\n\n—\n${lines.join(' | ')}` : baseText;
  }

  onNew(): void {
    this.newListingClicked.emit();
  }

  onToggleFavorite(): void {
    this.favoriteToggled.emit(this.listing().id);
  }

  async onDownloadPdf(): Promise<void> {
    const success = await downloadPropertyDossierPdf(this.listing(), this.activeTab());
    if (success) {
      this.downloadSuccess.set(true);
      setTimeout(() => {
        this.downloadSuccess.set(false);
      }, 2500);
    }
  }

  onExportPdf(): void {
    this.onDownloadPdf();
  }
}
