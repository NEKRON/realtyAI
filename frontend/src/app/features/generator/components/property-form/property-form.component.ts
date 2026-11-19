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

  // Señales reactivas del formulario
  readonly propertyType = signal<PropertyTypeEnum>(PropertyTypeEnum.SINGLE_FAMILY);
  readonly bedrooms = signal<number>(4);
  readonly bathrooms = signal<number>(3.5);
  readonly squareFeet = signal<number>(2850);
  readonly architecturalStyle = signal<ArchitecturalStyleEnum>(ArchitecturalStyleEnum.MODERN);
  readonly tone = signal<ListingToneEnum>(ListingToneEnum.LUXURY);
  readonly neighborhood = signal<string>('Boca Raton, FL');
  readonly priceDisplay = signal<string>('$14.5k/m');
  readonly propertyTitle = signal<string>('11 Green Bank Residence');
  readonly language = signal<string>('EN_US');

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

  selectLanguage(code: string): void {
    this.language.set(code);
  }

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

  selectCategory(type: PropertyTypeEnum): void {
    this.propertyType.set(type);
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

    const payload: PropertyFormInterface = {
      propertyType: this.propertyType(),
      bedrooms: this.bedrooms(),
      bathrooms: this.bathrooms(),
      squareFeet: this.squareFeet(),
      architecturalStyle: this.architecturalStyle(),
      keyFeatures: Object.freeze([...this.selectedFeatures()]),
      neighborhood: this.neighborhood(),
      tone: this.tone(),
      language: this.language(),
      photosBase64: this.photos()
    };

    this.formSubmitted.emit(payload);
  }
}
