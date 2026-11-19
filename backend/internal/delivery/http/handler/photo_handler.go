package handler

import (
	"context"
	"encoding/json"
	"net/http"
	"time"

	"microapps/backend/internal/delivery/http/dto"
	"microapps/backend/internal/usecase"
)

// PhotoHandler gestiona las verificaciones de seguridad de fotos
type PhotoHandler struct {
	listingUseCase *usecase.ListingUseCase
}

// NewPhotoHandler constructor del handler de fotos
func NewPhotoHandler(uc *usecase.ListingUseCase) *PhotoHandler {
	return &PhotoHandler{
		listingUseCase: uc,
	}
}

// VerifyPhoto analiza una foto para detectar pornografía, violencia, gore o contenido inapropiado
func (h *PhotoHandler) VerifyPhoto(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, `{"error":"Método no permitido"}`, http.StatusMethodNotAllowed)
		return
	}

	// 1. Limitar el tamaño de la solicitud (máximo 10MB)
	r.Body = http.MaxBytesReader(w, r.Body, 10<<20)

	// 2. Decodificar validando campos
	var reqDTO dto.VerifyPhotoRequestDTO
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&reqDTO); err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusBadRequest)
		_ = json.NewEncoder(w).Encode(map[string]string{
			"error": "Cuerpo de solicitud inválido o supera el límite permitido",
		})
		return
	}

	// 3. Sanitizar y validar
	if err := reqDTO.SanitizeAndValidate(); err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusUnprocessableEntity)
		_ = json.NewEncoder(w).Encode(map[string]string{
			"error": err.Error(),
		})
		return
	}

	// 4. Timeout de contexto de 15s para moderación
	ctx, cancel := context.WithTimeout(r.Context(), 15*time.Second)
	defer cancel()

	// 5. Ejecutar verificación de seguridad
	safe, violation, msg, err := h.listingUseCase.VerifyPhoto(ctx, reqDTO.PhotoBase64)
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusInternalServerError)
		_ = json.NewEncoder(w).Encode(dto.VerifyPhotoResponseDTO{
			Safe:    false,
			Message: "Error interno al verificar la foto. Intenta nuevamente.",
		})
		return
	}

	w.Header().Set("Content-Type", "application/json")
	if !safe {
		w.WriteHeader(http.StatusUnprocessableEntity)
		_ = json.NewEncoder(w).Encode(dto.VerifyPhotoResponseDTO{
			Safe:      false,
			Violation: violation,
			Message:   msg,
		})
		return
	}

	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(dto.VerifyPhotoResponseDTO{
		Safe:    true,
		Message: "Foto verificada y segura para listados inmobiliarios.",
	})
}
