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

	// Validar magic bytes de cada foto para bloquear ejecutables o scripts
	for _, p := range dto.PhotosBase64 {
		if strings.HasPrefix(p, "data:image/") {
			if err := ValidateImageMagicBytes(p); err != nil {
				return errors.New("una de las fotos tiene una firma binaria no válida o insegura")
			}
		}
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

	// Cortafuegos estricto Fair Housing Act (FHA) contra términos excluyentes o discriminatorios
	prohibitedFHAKeywords := []string{
		// Familia / Estado civil / Edad
		"no kids", "no children", "adults only", "mature only", "retirees only", "empty nesters only",
		"sin niños", "solo adultos", "solo mayores", "solo retirados", "solo jubilados", "pareja sin hijos",
		// Religión
		"christian only", "jewish only", "muslim only", "catholic only", "near church", "near synagogue",
		"near mosque", "solo cristianos", "solo judios", "solo catolicos", "cerca a iglesia",
		// Raza / Origen nacional / Etnia
		"white only", "black only", "caucasian only", "hispanic only", "latino only", "asian only",
		"solo blancos", "solo negros", "solo hispanos", "solo latinos", "comunidad anglo",
		// Género / Sexo
		"bachelor pad", "female only", "male only", "solo hombres", "solo mujeres",
		// Discapacidad / Salud
		"no disabled", "no handicap", "no wheelchairs", "able-bodied", "healthy only",
		"sin discapacitados", "sin sillas de ruedas", "solo personas sanas",
		// Fuente de ingresos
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
