package dto

import "time"

// MLSVariantDTO representa la variante MLS en la respuesta
type MLSVariantDTO struct {
	Title     string `json:"title"`
	Body      string `json:"body"`
	WordCount int    `json:"word_count"`
}

// EmotionalVariantDTO representa la variante emocional
type EmotionalVariantDTO struct {
	Title     string `json:"title"`
	Body      string `json:"body"`
	WordCount int    `json:"word_count"`
}

// SocialVariantDTO representa la variante para redes
type SocialVariantDTO struct {
	Hook         string   `json:"hook"`
	Body         string   `json:"body"`
	Hashtags     []string `json:"hashtags"`
	CallToAction string   `json:"call_to_action"`
}

// ListingVariantsDTO agrupa las 3 variantes
type ListingVariantsDTO struct {
	MLSStandard    MLSVariantDTO       `json:"mls_standard"`
	EmotionalStory EmotionalVariantDTO `json:"emotional_story"`
	SocialHooks    SocialVariantDTO    `json:"social_hooks"`
}

// GenerateListingResponseDTO define la respuesta tipada del backend
type GenerateListingResponseDTO struct {
	ID               string             `json:"id"`
	CreatedAt        time.Time          `json:"created_at"`
	Variants         ListingVariantsDTO `json:"variants"`
	DetectedFeatures []string           `json:"detected_features"`
	RemainingCredits int                `json:"remaining_credits"`
}

// QuotaResponseDTO informa sobre el estado de la cuota del usuario
type QuotaResponseDTO struct {
	DeviceID         string `json:"device_id"`
	RemainingCredits int    `json:"remaining_credits"`
	IsPremium        bool   `json:"is_premium"`
}
