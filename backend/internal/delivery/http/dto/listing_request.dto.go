package dto

import (
	"errors"
	"strings"
)

// GenerateListingRequestDTO define el payload entrante para generar el copy
type GenerateListingRequestDTO struct {
	DeviceID           string   `json:"device_id"`
	PropertyType       string   `json:"property_type"`
	Bedrooms           int      `json:"bedrooms"`
	Bathrooms          float64  `json:"bathrooms"`
	SquareFeet         int      `json:"square_feet"`
	ArchitecturalStyle string   `json:"architectural_style"`
	KeyFeatures        []string `json:"key_features"`
	Neighborhood       string   `json:"neighborhood"`
	Tone               string   `json:"tone"`
	Language           string   `json:"language"`
	PhotosBase64       []string `json:"photos_base64"`
}

// SanitizeAndValidate aplica validaciones estrictas y sanitización OWASP
func (dto *GenerateListingRequestDTO) SanitizeAndValidate() error {
	dto.DeviceID = strings.TrimSpace(dto.DeviceID)
	if dto.DeviceID == "" {
		return errors.New("device_id es requerido para el control de cuotas")
	}

	dto.PropertyType = strings.ToUpper(strings.TrimSpace(dto.PropertyType))
	if dto.PropertyType == "" {
		dto.PropertyType = "SINGLE_FAMILY"
	}

	if dto.Bedrooms < 0 || dto.Bedrooms > 50 {
		return errors.New("el número de habitaciones no es válido")
	}

	if dto.Bathrooms < 0 || dto.Bathrooms > 50 {
		return errors.New("el número de baños no es válido")
	}

	dto.Neighborhood = strings.TrimSpace(dto.Neighborhood)
	if len(dto.Neighborhood) > 120 {
		dto.Neighborhood = dto.Neighborhood[:120]
	}

	dto.Tone = strings.ToUpper(strings.TrimSpace(dto.Tone))
	if dto.Tone == "" {
		dto.Tone = "LUXURY"
	}

	dto.Language = strings.ToUpper(strings.TrimSpace(dto.Language))
	if dto.Language == "" {
		dto.Language = "EN_US"
	}

	// Limitar máximo 5 fotos para no saturar memoria ni tokens de visión
	if len(dto.PhotosBase64) > 5 {
		dto.PhotosBase64 = dto.PhotosBase64[:5]
	}

	// Sanitizar lista de características clave
	cleanedFeatures := make([]string, 0, len(dto.KeyFeatures))
	for _, feature := range dto.KeyFeatures {
		cleaned := strings.TrimSpace(feature)
		if cleaned != "" && len(cleaned) <= 100 {
			cleanedFeatures = append(cleanedFeatures, cleaned)
		}
	}
	dto.KeyFeatures = cleanedFeatures

	// Validación estricta Fair Housing Act (FHA) contra términos excluyentes o discriminatorios
	prohibitedFHAKeywords := []string{
		"no kids", "no children", "adults only", "white only", "black only",
		"christian only", "jewish only", "bachelor pad", "no disabled",
		"sin niños", "solo adultos", "solo blancos", "solo cristianos", "sin discapacitados",
	}

	fullInputToCheck := strings.ToLower(dto.Neighborhood + " " + strings.Join(dto.KeyFeatures, " "))
	for _, kw := range prohibitedFHAKeywords {
		if strings.Contains(fullInputToCheck, kw) {
			return errors.New("Violación de la Ley de Vivienda Justa (Fair Housing Act): no se permiten términos excluyentes o discriminatorios en la descripción")
		}
	}

	return nil
}
