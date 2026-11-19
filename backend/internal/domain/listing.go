package domain

import "time"

// PropertyType define el tipo de propiedad
type PropertyType string

const (
	PropertyTypeSingleFamily PropertyType = "SINGLE_FAMILY"
	PropertyTypeCondo        PropertyType = "CONDO"
	PropertyTypeTownhouse    PropertyType = "TOWNHOUSE"
	PropertyTypeMultiFamily  PropertyType = "MULTI_FAMILY"
	PropertyTypeCommercial   PropertyType = "COMMERCIAL"
)

// ListingTone define el tono del texto
type ListingTone string

const (
	ListingToneLuxury      ListingTone = "LUXURY"
	ListingToneWarmFamily  ListingTone = "WARM_FAMILY"
	ListingToneInvestorROI ListingTone = "INVESTOR_ROI"
	ListingToneModernChic  ListingTone = "MODERN_CHIC"
)

// MLSStandardListing es la variante técnica para sistemas MLS
type MLSStandardListing struct {
	Title     string `json:"title"`
	Body      string `json:"body"`
	WordCount int    `json:"word_count"`
}

// EmotionalStoryListing es la variante inmersiva para portales como Zillow
type EmotionalStoryListing struct {
	Title     string `json:"title"`
	Body      string `json:"body"`
	WordCount int    `json:"word_count"`
}

// SocialHooksListing es la variante optimizada con hooks y emojis
type SocialHooksListing struct {
	Hook         string   `json:"hook"`
	Body         string   `json:"body"`
	Hashtags     []string `json:"hashtags"`
	CallToAction string   `json:"call_to_action"`
}

// ListingVariants agrupa las 3 variantes obligatorias
type ListingVariants struct {
	MLSStandard    MLSStandardListing    `json:"mls_standard"`
	EmotionalStory EmotionalStoryListing `json:"emotional_story"`
	SocialHooks    SocialHooksListing    `json:"social_hooks"`
}

// GeneratedListing representa el resultado completo del análisis de la propiedad
type GeneratedListing struct {
	ID               string          `json:"id"`
	CreatedAt        time.Time       `json:"created_at"`
	Variants         ListingVariants `json:"variants"`
	DetectedFeatures []string        `json:"detected_features"`
	RemainingCredits int             `json:"remaining_credits"`
}
