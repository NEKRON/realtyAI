import { ArchitecturalStyleEnum } from '../enums/architectural-style.enum';
import { ListingToneEnum } from '../enums/listing-tone.enum';
import { PropertyTypeEnum } from '../enums/property-type.enum';

export interface PropertyFormInterface {
  readonly propertyTitle: string;
  readonly priceDisplay: string;
  readonly propertyType: PropertyTypeEnum;
  readonly bedrooms: number;
  readonly bathrooms: number;
  readonly squareFeet: number;
  readonly architecturalStyle: ArchitecturalStyleEnum;
  readonly keyFeatures: ReadonlyArray<string>;
  readonly neighborhood: string;
  readonly tone: ListingToneEnum;
  readonly language: string;
  readonly photosBase64: ReadonlyArray<string>;
  readonly isFavorite?: boolean;
}
