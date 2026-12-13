package dto

import (
	"errors"
	"strings"
	"unicode"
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

// ValidateDeviceID verifica formato seguro de identificador de dispositivo (solo alfanumérico, _ y -)
func ValidateDeviceID(deviceID string) (string, error) {
	clean := strings.TrimSpace(deviceID)
	if len(clean) < 6 || len(clean) > 80 {
		return "", errors.New("device_id inválido o fuera de rango")
	}
	for _, r := range clean {
		if !((r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9') || r == '_' || r == '-') {
			return "", errors.New("device_id contiene caracteres no permitidos")
		}
	}
	return clean, nil
}

// sanitizePromptText elimina caracteres de control y etiquetas HTML/inyección de prompts
func sanitizePromptText(input string, maxLen int) string {
	var b strings.Builder
	for _, r := range input {
		if unicode.IsControl(r) || r == '<' || r == '>' || r == '{' || r == '}' || r == '`' {
			continue
		}
		b.WriteRune(r)
	}
	clean := strings.TrimSpace(b.String())
	if len(clean) > maxLen {
		clean = clean[:maxLen]
	}
	return clean
}

// SanitizeAndValidate aplica validaciones estrictas, allowlists y sanitización OWASP
func (dto *GenerateListingRequestDTO) SanitizeAndValidate() error {
	cleanID, err := ValidateDeviceID(dto.DeviceID)
	if err != nil {
		return err
	}
	dto.DeviceID = cleanID

	allowedPropertyTypes := map[string]bool{
		"SINGLE_FAMILY": true,
		"CONDO":         true,
		"TOWNHOUSE":     true,
		"MULTI_FAMILY":  true,
		"COMMERCIAL":    true,
	}
	dto.PropertyType = strings.ToUpper(strings.TrimSpace(dto.PropertyType))
	if !allowedPropertyTypes[dto.PropertyType] {
		dto.PropertyType = "SINGLE_FAMILY"
	}

	if dto.Bedrooms < 0 || dto.Bedrooms > 50 {
		return errors.New("el número de habitaciones no es válido")
	}

	if dto.Bathrooms < 0 || dto.Bathrooms > 50 {
		return errors.New("el número de baños no es válido")
	}

	if dto.SquareFeet < 0 || dto.SquareFeet > 200000 {
		return errors.New("el área en pies cuadrados no es válida")
	}
	if dto.SquareFeet == 0 {
		dto.SquareFeet = 1000
	}

	allowedStyles := map[string]bool{
		"MODERN":        true,
		"CONTEMPORARY":  true,
		"MEDITERRANEAN": true,
		"COLONIAL":      true,
		"MINIMALIST":    true,
		"TRADITIONAL":   true,
	}
	dto.ArchitecturalStyle = strings.ToUpper(strings.TrimSpace(dto.ArchitecturalStyle))
	if !allowedStyles[dto.ArchitecturalStyle] {
		dto.ArchitecturalStyle = "MODERN"
	}

	dto.Neighborhood = sanitizePromptText(dto.Neighborhood, 120)

	allowedTones := map[string]bool{
		"LUXURY":       true,
		"WARM_FAMILY":  true,
		"INVESTOR_ROI": true,
		"MODERN_CHIC":  true,
	}
	dto.Tone = strings.ToUpper(strings.TrimSpace(dto.Tone))
	if !allowedTones[dto.Tone] {
		dto.Tone = "LUXURY"
	}

	allowedLanguages := map[string]bool{
		"EN_US": true,
		"ES_LA": true,
		"ES_ES": true,
	}
	dto.Language = strings.ToUpper(strings.TrimSpace(dto.Language))
	if !allowedLanguages[dto.Language] {
		dto.Language = "EN_US"
	}

	// Limitar máximo 5 fotos para no saturar memoria ni tokens de visión
	if len(dto.PhotosBase64) > 5 {
		dto.PhotosBase64 = dto.PhotosBase64[:5]
	}

	// Validar magic bytes de cada foto para bloquear ejecutables o scripts
	for _, p := range dto.PhotosBase64 {
		if strings.HasPrefix(p, "data:image/") {
			if err := ValidateImageMagicBytes(p); err != nil {
				return errors.New("una de las fotos tiene una firma binaria no válida o insegura")
			}
		}
	}

	// Sanitizar lista de características clave (máximo 15 items)
	cleanedFeatures := make([]string, 0, len(dto.KeyFeatures))
	for _, feature := range dto.KeyFeatures {
		if len(cleanedFeatures) >= 15 {
			break
		}
		cleaned := sanitizePromptText(feature, 80)
		if cleaned != "" {
			cleanedFeatures = append(cleanedFeatures, cleaned)
		}
	}
	dto.KeyFeatures = cleanedFeatures

	// Cortafuegos estricto Fair Housing Act (FHA) contra términos excluyentes o discriminatorios
	prohibitedFHAKeywords := []string{
		"no kids", "no children", "adults only", "mature only", "retirees only", "empty nesters only",
		"sin niños", "solo adultos", "solo mayores", "solo retirados", "solo jubilados", "pareja sin hijos",
		"christian only", "jewish only", "muslim only", "catholic only", "near church", "near synagogue",
		"near mosque", "solo cristianos", "solo judios", "solo catolicos", "cerca a iglesia",
		"white only", "black only", "caucasian only", "hispanic only", "latino only", "asian only",
		"solo blancos", "solo negros", "solo hispanos", "solo latinos", "comunidad anglo",
		"bachelor pad", "female only", "male only", "solo hombres", "solo mujeres",
		"no disabled", "no handicap", "no wheelchairs", "able-bodied", "healthy only",
		"sin discapacitados", "sin sillas de ruedas", "solo personas sanas",
		"no section 8", "no vouchers", "no subsidized",
	}

	fullInputToCheck := strings.ToLower(dto.Neighborhood + " " + strings.Join(dto.KeyFeatures, " "))
	for _, kw := range prohibitedFHAKeywords {
		if strings.Contains(fullInputToCheck, kw) {
			return errors.New("Violación de la Ley de Vivienda Justa (Fair Housing Act): no se permiten términos excluyentes o discriminatorios en la descripción")
		}
	}

	return nil
}
