export interface MLSVariantDto {
  readonly title: string;
  readonly body: string;
  readonly word_count: number;
}

export interface EmotionalVariantDto {
  readonly title: string;
  readonly body: string;
  readonly word_count: number;
}

export interface SocialVariantDto {
  readonly hook: string;
  readonly body: string;
  readonly hashtags: ReadonlyArray<string>;
  readonly call_to_action: string;
}

export interface ListingVariantsDto {
  readonly mls_standard: MLSVariantDto;
  readonly emotional_story: EmotionalVariantDto;
  readonly social_hooks: SocialVariantDto;
}

export interface GenerateListingResponseDto {
  readonly id: string;
  readonly created_at: string;
  readonly variants: ListingVariantsDto;
  readonly detected_features: ReadonlyArray<string>;
  readonly remaining_credits: number;
}
