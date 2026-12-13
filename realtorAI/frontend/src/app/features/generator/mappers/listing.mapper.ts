import { GenerateListingResponseDto } from '../interfaces/generate-listing-response.dto';
import { GeneratedListingInterface } from '../interfaces/generated-listing.interface';

export function humanizeText(text: string): string {
  if (!text) return '';
  return text
    .replace(/SINGLE_FAMILY/gi, 'Single-Family Home')
    .replace(/MULTI_FAMILY/gi, 'Multi-Family Residence')
    .replace(/TOWNHOUSE/gi, 'Townhouse')
    .replace(/CONDO/gi, 'Condo')
    .replace(/COMMERCIAL/gi, 'Commercial Space')
    .replace(/_/g, ' ')
    .trim();
}

export interface ListingMetaOptions {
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
}

export function mapListingDtoToInterface(
  dto: GenerateListingResponseDto,
  metaOrTitle?: string | ListingMetaOptions,
  photoUrl?: string
): GeneratedListingInterface {
  const meta: ListingMetaOptions = typeof metaOrTitle === 'string'
    ? { propertyTitle: metaOrTitle, photoUrl }
    : (metaOrTitle || {});

  const cleanTitle = humanizeText(meta.propertyTitle || dto.variants?.mls_standard?.title || 'Luxury Modern Residence');

  return Object.freeze({
    id: dto.id || `temp_${Date.now()}`,
    createdAt: dto.created_at || new Date().toISOString(),
    propertyTitle: cleanTitle,
    photoUrl: meta.photoUrl || 'assets/images/villa.jpg',
    bedrooms: meta.bedrooms,
    bathrooms: meta.bathrooms,
    squareFeet: meta.squareFeet,
    neighborhood: meta.neighborhood,
    propertyType: meta.propertyType,
    priceDisplay: meta.priceDisplay,
    language: meta.language,
    isFavorite: meta.isFavorite ?? false,
    variants: Object.freeze({
      mlsStandard: Object.freeze({
        title: humanizeText(dto.variants?.mls_standard?.title || 'MLS Official Listing'),
        body: dto.variants?.mls_standard?.body || '',
        wordCount: dto.variants?.mls_standard?.word_count || 0
      }),
      emotionalStory: Object.freeze({
        title: humanizeText(dto.variants?.emotional_story?.title || 'Luxury Retreat'),
        body: dto.variants?.emotional_story?.body || '',
        wordCount: dto.variants?.emotional_story?.word_count || 0
      }),
      socialHooks: Object.freeze({
        hook: dto.variants?.social_hooks?.hook || '',
        body: dto.variants?.social_hooks?.body || '',
        hashtags: Object.freeze([...(dto.variants?.social_hooks?.hashtags || [])]),
        callToAction: dto.variants?.social_hooks?.call_to_action || 'Send DM for private tour & details'
      })
    }),
    detectedFeatures: Object.freeze([...(dto.detected_features || [])]),
    remainingCredits: typeof dto.remaining_credits === 'number' ? dto.remaining_credits : 5
  });
}
