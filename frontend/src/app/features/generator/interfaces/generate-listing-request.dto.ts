export interface GenerateListingRequestDto {
  readonly device_id: string;
  readonly property_type: string;
  readonly bedrooms: number;
  readonly bathrooms: number;
  readonly square_feet: number;
  readonly architectural_style: string;
  readonly key_features: ReadonlyArray<string>;
  readonly neighborhood: string;
  readonly tone: string;
  readonly language: string;
  readonly photos_base64: ReadonlyArray<string>;
}
