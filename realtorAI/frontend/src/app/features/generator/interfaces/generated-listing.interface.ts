export interface MLSStandardVariant {
  readonly title: string;
  readonly body: string;
  readonly wordCount: number;
}

export interface EmotionalStoryVariant {
  readonly title: string;
  readonly body: string;
  readonly wordCount: number;
}

export interface SocialHooksVariant {
  readonly hook: string;
  readonly body: string;
  readonly hashtags: ReadonlyArray<string>;
  readonly callToAction: string;
}

export interface ListingVariantsGroup {
  readonly mlsStandard: MLSStandardVariant;
  readonly emotionalStory: EmotionalStoryVariant;
  readonly socialHooks: SocialHooksVariant;
}

export interface GeneratedListingInterface {
  readonly id: string;
  readonly createdAt: string;
  readonly variants: ListingVariantsGroup;
  readonly detectedFeatures: ReadonlyArray<string>;
  readonly remainingCredits: number;
  readonly propertyTitle?: string;
  readonly photoUrl?: string;
  readonly bedrooms?: number;
  readonly bathrooms?: number;
  readonly squareFeet?: number;
  readonly neighborhood?: string;
  readonly propertyType?: string;
  readonly priceDisplay?: string;
  readonly language?: string;
  readonly isFavorite?: boolean;
  readonly agentContact?: {
    readonly fullName: string;
    readonly phone: string;
    readonly email: string;
  };
}
