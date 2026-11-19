package usecase

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"time"

	"microapps/backend/internal/delivery/http/dto"
	"microapps/backend/internal/infrastructure"
)

// ErrInsufficientCredits se dispara cuando el usuario agotó sus 5 generaciones gratis
var ErrInsufficientCredits = errors.New("has alcanzado el límite de 5 generaciones gratuitas. Actualiza a Pro para generaciones ilimitadas")

// ListingUseCase orquesta la lógica de negocio y consumo de IA
type ListingUseCase struct {
	openAIClient *infrastructure.OpenAIClient
	quotaStore   *infrastructure.QuotaStore
}

// NewListingUseCase inicializa el caso de uso
func NewListingUseCase(openAIClient *infrastructure.OpenAIClient, quotaStore *infrastructure.QuotaStore) *ListingUseCase {
	return &ListingUseCase{
		openAIClient: openAIClient,
		quotaStore:   quotaStore,
	}
}

// GenerateListing ejecuta la verificación de cuota y genera las 3 variantes
func (uc *ListingUseCase) GenerateListing(ctx context.Context, req dto.GenerateListingRequestDTO) (*dto.GenerateListingResponseDTO, error) {
	// 1. Verificar créditos disponibles
	credits := uc.quotaStore.GetCredits(req.DeviceID)
	if credits <= 0 {
		return nil, ErrInsufficientCredits
	}

	// 2. Moderación automática de fotos (OpenAI omni-moderation)
	if err := uc.openAIClient.CheckModeration(ctx, req.PhotosBase64); err != nil {
		return nil, err
	}

	// 3. Invocar motor de IA (OpenAI / Vision / Fair Housing)
	variants, detectedFeatures, err := uc.openAIClient.GenerateListings(
		ctx,
		req.PropertyType,
		req.Bedrooms,
		req.Bathrooms,
		req.SquareFeet,
		req.ArchitecturalStyle,
		req.KeyFeatures,
		req.Neighborhood,
		req.Tone,
		req.Language,
		req.PhotosBase64,
	)
	if err != nil {
		return nil, err
	}

	// 3. Descontar crédito de forma atómica tras éxito
	remainingCredits, _ := uc.quotaStore.DeductCredit(req.DeviceID)

	// 4. Generar ID único para el listado
	randomBytes := make([]byte, 4)
	_, _ = rand.Read(randomBytes)
	listingID := "list_" + hex.EncodeToString(randomBytes)

	// 5. Mapear al DTO de salida
	return &dto.GenerateListingResponseDTO{
		ID:        listingID,
		CreatedAt: time.Now().UTC(),
		Variants: dto.ListingVariantsDTO{
			MLSStandard: dto.MLSVariantDTO{
				Title:     variants.MLSStandard.Title,
				Body:      variants.MLSStandard.Body,
				WordCount: variants.MLSStandard.WordCount,
			},
			EmotionalStory: dto.EmotionalVariantDTO{
				Title:     variants.EmotionalStory.Title,
				Body:      variants.EmotionalStory.Body,
				WordCount: variants.EmotionalStory.WordCount,
			},
			SocialHooks: dto.SocialVariantDTO{
				Hook:         variants.SocialHooks.Hook,
				Body:         variants.SocialHooks.Body,
				Hashtags:     variants.SocialHooks.Hashtags,
				CallToAction: variants.SocialHooks.CallToAction,
			},
		},
		DetectedFeatures: detectedFeatures,
		RemainingCredits: remainingCredits,
	}, nil
}

// GetUserQuota obtiene los créditos restantes
func (uc *ListingUseCase) GetUserQuota(deviceID string) dto.QuotaResponseDTO {
	credits := uc.quotaStore.GetCredits(deviceID)
	isPremium := uc.quotaStore.IsPremium(deviceID)
	return dto.QuotaResponseDTO{
		DeviceID:         deviceID,
		RemainingCredits: credits,
		IsPremium:        isPremium,
	}
}

// SubscribePro activa la membresía Pro para el dispositivo
func (uc *ListingUseCase) SubscribePro(deviceID string) dto.QuotaResponseDTO {
	uc.quotaStore.SetPremium(deviceID, true)
	return dto.QuotaResponseDTO{
		DeviceID:         deviceID,
		RemainingCredits: 999,
		IsPremium:        true,
	}
}

// DeleteAccount borra los datos de la cuenta (Cumplimiento Apple)
func (uc *ListingUseCase) DeleteAccount(deviceID string) {
	uc.quotaStore.DeleteAccount(deviceID)
}

// VerifyPhoto inspecciona la seguridad de una foto antes de ser cargada en el cliente
func (uc *ListingUseCase) VerifyPhoto(ctx context.Context, photoBase64 string) (bool, string, string, error) {
	return uc.openAIClient.CheckPhotoSafety(ctx, photoBase64)
}
