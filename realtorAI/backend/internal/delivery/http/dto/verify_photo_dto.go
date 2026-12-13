package dto

import (
	"encoding/base64"
	"errors"
	"strings"
)

// VerifyPhotoRequestDTO representa el payload para pre-verificar una foto antes de aceptarla
type VerifyPhotoRequestDTO struct {
	PhotoBase64 string `json:"photo_base64"`
}

// SanitizeAndValidate valida que la imagen esté presente, tenga un formato seguro y magic bytes válidos
func (dto *VerifyPhotoRequestDTO) SanitizeAndValidate() error {
	dto.PhotoBase64 = strings.TrimSpace(dto.PhotoBase64)
	if dto.PhotoBase64 == "" {
		return errors.New("la foto es obligatoria para la verificación")
	}

	// Debe ser un Data URI de imagen o URL válida
	if !strings.HasPrefix(dto.PhotoBase64, "data:image/") && !strings.HasPrefix(dto.PhotoBase64, "http") {
		return errors.New("formato de imagen no reconocido o inválido")
	}

	// Limitar tamaño máximo de string Base64 (aprox 7MB decodificado ~ 9.5MB string)
	if len(dto.PhotoBase64) > 10*1024*1024 {
		return errors.New("la imagen excede el tamaño máximo permitido de 7MB")
	}

	// Validación a nivel de Magic Bytes binarios si es Base64
	if strings.HasPrefix(dto.PhotoBase64, "data:image/") {
		if err := ValidateImageMagicBytes(dto.PhotoBase64); err != nil {
			return err
		}
	}

	return nil
}

// ValidateImageMagicBytes verifica los primeros bytes para asegurar que sea JPEG, PNG o WebP genuino
// Bloquea ejecutables (.exe, ELF), scripts inyectados y polyglots binarios
func ValidateImageMagicBytes(rawBase64 string) error {
	cleanB64 := rawBase64
	if idx := strings.Index(rawBase64, ","); idx != -1 {
		cleanB64 = rawBase64[idx+1:]
	}

	if len(cleanB64) < 32 {
		return errors.New("archivo de imagen incompleto o corrupto")
	}

	headerChunk := cleanB64
	if len(headerChunk) > 64 {
		headerChunk = headerChunk[:64]
	}

	decoded, err := base64.StdEncoding.DecodeString(headerChunk)
	if err != nil {
		decoded, err = base64.RawStdEncoding.DecodeString(headerChunk)
		if err != nil {
			// Si el chunk truncado tiene padding imperfecto, intentar con padding
			padded := headerChunk + strings.Repeat("=", (4-len(headerChunk)%4)%4)
			decoded, err = base64.StdEncoding.DecodeString(padded)
			if err != nil {
				return errors.New("codificación base64 de imagen inválida")
			}
		}
	}

	if len(decoded) < 3 {
		return errors.New("archivo binario de imagen demasiado corto")
	}

	// JPEG: FF D8 FF
	if len(decoded) >= 3 && decoded[0] == 0xFF && decoded[1] == 0xD8 && decoded[2] == 0xFF {
		return nil
	}

	// PNG: 89 50 4E 47 0D 0A 1A 0A
	if len(decoded) >= 4 && decoded[0] == 0x89 && decoded[1] == 0x50 && decoded[2] == 0x4E && decoded[3] == 0x47 {
		return nil
	}

	// WebP: RIFF .... WEBP
	if len(decoded) >= 12 && string(decoded[0:4]) == "RIFF" && string(decoded[8:12]) == "WEBP" {
		return nil
	}

	// Si no coincide con firmas gráficas seguras, rechazar por ciberseguridad
	return errors.New("firma binaria no segura. Solo se permiten imágenes JPEG, PNG o WebP válidas")
}

// VerifyPhotoResponseDTO resultado de la verificación de moderación de contenido
type VerifyPhotoResponseDTO struct {
	Safe      bool   `json:"safe"`
	Violation string `json:"violation,omitempty"`
	Message   string `json:"message"`
}
