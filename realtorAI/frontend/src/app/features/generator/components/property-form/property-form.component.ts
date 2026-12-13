import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { ArchitecturalStyleEnum } from '../../enums/architectural-style.enum';
import { ListingToneEnum } from '../../enums/listing-tone.enum';
import { PropertyTypeEnum } from '../../enums/property-type.enum';
import { PropertyFormInterface } from '../../interfaces/property-form.interface';

interface CategoryOption {
  readonly type: PropertyTypeEnum;
  readonly label: string;
  readonly iconType: 'home' | 'apartment' | 'townhouse' | 'villa' | 'office';
}

@Component({
  selector: 'app-property-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './property-form.component.html',
  styleUrl: './property-form.component.scss'
})
export class PropertyFormComponent {
  readonly photos = input<ReadonlyArray<string>>([]);
  readonly isGenerating = input<boolean>(false);
  readonly disabled = input<boolean>(false);

  readonly formSubmitted = output<PropertyFormInterface>();
  readonly viewAllClicked = output<void>();

  // Señales reactivas del formulario
  readonly propertyType = signal<PropertyTypeEnum>(PropertyTypeEnum.SINGLE_FAMILY);
  readonly bedrooms = signal<number>(4);
  readonly bathrooms = signal<number>(3);
  readonly squareFeet = signal<number>(2850);
  readonly architecturalStyle = signal<ArchitecturalStyleEnum>(ArchitecturalStyleEnum.MODERN);
  readonly tone = signal<ListingToneEnum>(ListingToneEnum.LUXURY);
  readonly neighborhood = signal<string>('Boca Raton, FL');
  readonly priceDisplay = signal<string>('$850,000');
  readonly propertyTitle = signal<string>('11 Green Bank Residence');
  readonly language = signal<string>('EN_US');
  readonly isFavorite = signal<boolean>(false);
  readonly validationError = signal<string | null>(null);

  // Categorías minimalistas con iconos SVG
  readonly categories: ReadonlyArray<CategoryOption> = [
    { type: PropertyTypeEnum.SINGLE_FAMILY, label: 'Home', iconType: 'home' },
    { type: PropertyTypeEnum.CONDO, label: 'Apartment', iconType: 'apartment' },
    { type: PropertyTypeEnum.TOWNHOUSE, label: 'Townhouse', iconType: 'townhouse' },
    { type: PropertyTypeEnum.MULTI_FAMILY, label: 'Villa', iconType: 'villa' },
    { type: PropertyTypeEnum.COMMERCIAL, label: 'Office', iconType: 'office' }
  ];

  readonly tones = [
    { value: ListingToneEnum.LUXURY, label: 'Luxury & Elevated' },
    { value: ListingToneEnum.WARM_FAMILY, label: 'Warm Family Story' },
    { value: ListingToneEnum.INVESTOR_ROI, label: 'High ROI Investor' },
    { value: ListingToneEnum.MODERN_CHIC, label: 'Modern Chic' }
  ];

  readonly languages = [
    { code: 'EN_US', label: 'English', flag: '🇺🇸' },
    { code: 'ES_LA', label: 'Español', flag: '🇪🇸' }
  ];

  readonly availableFeatures = [
    'Quartz Countertops',
    'Wide-Plank Oak',
    'Heated Pool & Spa',
    'Chef Kitchen',
    'Walk-in Closet',
    'Smart Home Tech',
    'Floor-to-Ceiling Glass',
    'Double Height Ceilings'
  ];

  readonly selectedFeatures = signal<string[]>([
    'Quartz Countertops',
    'Wide-Plank Oak',
    'Heated Pool & Spa',
    'Floor-to-Ceiling Glass'
  ]);

  readonly activePreviewPhoto = computed(() => {
    const list = this.photos();
    return list.length > 0 ? list[0] : 'assets/images/villa.jpg';
  });

  selectLanguage(code: string): void {
    this.language.set(code);
  }

  selectCategory(type: PropertyTypeEnum): void {
    this.propertyType.set(type);
  }

  toggleFavorite(): void {
    this.isFavorite.update(fav => !fav);
  }

  onViewAll(): void {
    this.viewAllClicked.emit();
  }

  scrollToParams(): void {
    const el = document.getElementById('listing-params-card');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  onNeighborhoodInput(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const sanitized = inputEl.value
      .replace(/[<>`"'{}[\]]/g, '')
      .slice(0, 60);
    inputEl.value = sanitized;
    this.neighborhood.set(sanitized);
    this.validationError.set(null);
  }

  onPropertyTitleInput(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const sanitized = inputEl.value
      .replace(/[<>`"'{}[\]]/g, '')
      .slice(0, 70);
    inputEl.value = sanitized;
    this.propertyTitle.set(sanitized);
    this.validationError.set(null);
  }

  onSquareFeetInput(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const digitsOnly = inputEl.value.replace(/\D/g, '').slice(0, 6);
    inputEl.value = digitsOnly;
    const num = digitsOnly ? parseInt(digitsOnly, 10) : 0;
    this.squareFeet.set(num);
    this.validationError.set(null);
  }

  onSquareFeetBlur(): void {
    const current = this.squareFeet();
    if (current < 100) {
      this.squareFeet.set(100);
    } else if (current > 100000) {
      this.squareFeet.set(100000);
    }
  }

  onPriceInput(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const sanitized = inputEl.value
      .replace(/[^0-9$€.,/kKmM\s]/g, '')
      .slice(0, 20);
    inputEl.value = sanitized;
    this.priceDisplay.set(sanitized);
    this.validationError.set(null);
  }

  stepBedrooms(delta: number): void {
    const next = this.bedrooms() + delta;
    if (next >= 1 && next <= 20) {
      this.bedrooms.set(next);
    }
  }

  stepBathrooms(delta: number): void {
    const next = this.bathrooms() + delta;
    if (next >= 1 && next <= 20) {
      this.bathrooms.set(next);
    }
  }

  toggleFeature(feature: string): void {
    const current = this.selectedFeatures();
    if (current.includes(feature)) {
      this.selectedFeatures.set(current.filter(f => f !== feature));
    } else {
      this.selectedFeatures.set([...current, feature]);
    }
  }

  onSubmit(): void {
    if (this.disabled() || this.isGenerating()) return;

    const cleanTitle = this.propertyTitle().replace(/\s+/g, ' ').trim();
    const cleanNeighborhood = this.neighborhood().replace(/\s+/g, ' ').trim();
    const cleanPrice = this.priceDisplay().replace(/\s+/g, ' ').trim() || '$850,000';
    const cleanSqFt = Math.max(100, Math.min(100000, Math.round(this.squareFeet())));

    if (cleanTitle.length < 3) {
      this.validationError.set('Please enter a valid Property Name (at least 3 characters).');
      this.scrollToParams();
      return;
    }

    if (cleanNeighborhood.length < 2) {
      this.validationError.set('Please enter a valid Location or Neighborhood.');
      return;
    }

    this.validationError.set(null);

    const payload: PropertyFormInterface = {
      propertyTitle: cleanTitle,
      priceDisplay: cleanPrice,
      propertyType: this.propertyType(),
      bedrooms: this.bedrooms(),
      bathrooms: this.bathrooms(),
      squareFeet: cleanSqFt,
      architecturalStyle: this.architecturalStyle(),
      keyFeatures: Object.freeze([...this.selectedFeatures()]),
      neighborhood: cleanNeighborhood,
      tone: this.tone(),
      language: this.language(),
      photosBase64: this.photos(),
      isFavorite: this.isFavorite()
    };

    this.formSubmitted.emit(payload);
  }
}
