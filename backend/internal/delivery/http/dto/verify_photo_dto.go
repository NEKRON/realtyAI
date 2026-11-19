package dto

import (
	"errors"
	"strings"
)

// VerifyPhotoRequestDTO representa el payload para pre-verificar una foto antes de aceptarla
type VerifyPhotoRequestDTO struct {
	PhotoBase64 string `json:"photo_base64"`
}

// SanitizeAndValidate valida que la imagen esté presente y tenga un formato seguro
func (dto *VerifyPhotoRequestDTO) SanitizeAndValidate() error {
	dto.PhotoBase64 = strings.TrimSpace(dto.PhotoBase64)
	if dto.PhotoBase64 == "" {
		return errors.New("la foto es obligatoria para la verificación")
	}

	// Debe ser un Data URI de imagen o Base64 válido
	if !strings.HasPrefix(dto.PhotoBase64, "data:image/") && !strings.HasPrefix(dto.PhotoBase64, "http") {
		return errors.New("formato de imagen no reconocido o inválido")
	}

	// Limitar tamaño máximo de string Base64 (aprox 7MB decodificado ~ 9.5MB string)
	if len(dto.PhotoBase64) > 10*1024*1024 {
		return errors.New("la imagen excede el tamaño máximo permitido de 7MB")
	}

	return nil
}

// VerifyPhotoResponseDTO resultado de la verificación de moderación de contenido
type VerifyPhotoResponseDTO struct {
	Safe      bool   `json:"safe"`
	Violation string `json:"violation,omitempty"`
	Message   string `json:"message"`
}
