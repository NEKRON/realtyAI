package handler

import (
	"context"
	"encoding/json"
	"net/http"
	"time"

	"microapps/backend/internal/delivery/http/dto"
	"microapps/backend/internal/usecase"
)

// ListingHandler atiende las solicitudes HTTP de listados
type ListingHandler struct {
	listingUseCase *usecase.ListingUseCase
}

// NewListingHandler constructor del handler
func NewListingHandler(uc *usecase.ListingUseCase) *ListingHandler {
	return &ListingHandler{
		listingUseCase: uc,
	}
}

// GenerateListing procesa la generación de las 3 variantes
func (h *ListingHandler) GenerateListing(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, `{"error":"Método no permitido"}`, http.StatusMethodNotAllowed)
		return
	}

	// 1. Limitar el tamaño del cuerpo (máximo 12MB para fotos en base64)
	r.Body = http.MaxBytesReader(w, r.Body, 12<<20)

	// 2. Decodificar validando que no existan campos no reconocidos
	var reqDTO dto.GenerateListingRequestDTO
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

	// 4. Timeout de contexto de 30s
	ctx, cancel := context.WithTimeout(r.Context(), 30*time.Second)
	defer cancel()

	// 5. Ejecutar caso de uso
	resp, err := h.listingUseCase.GenerateListing(ctx, reqDTO)
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		if err == usecase.ErrInsufficientCredits {
			w.WriteHeader(http.StatusPaymentRequired)
		} else {
			w.WriteHeader(http.StatusInternalServerError)
		}
		_ = json.NewEncoder(w).Encode(map[string]string{
			"error": err.Error(),
		})
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(resp)
}

// GetQuota consulta los créditos restantes
func (h *ListingHandler) GetQuota(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, `{"error":"Método no permitido"}`, http.StatusMethodNotAllowed)
		return
	}

	deviceID := r.URL.Query().Get("device_id")
	if deviceID == "" {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusBadRequest)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": "device_id es requerido"})
		return
	}

	quota := h.listingUseCase.GetUserQuota(deviceID)
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(quota)
}

// SubscribePro activa el plan Pro ilimitado para el dispositivo
func (h *ListingHandler) SubscribePro(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, `{"error":"Método no permitido"}`, http.StatusMethodNotAllowed)
		return
	}

	var payload struct {
		DeviceID string `json:"device_id"`
	}

	_ = json.NewDecoder(r.Body).Decode(&payload)
	deviceID := payload.DeviceID
	if deviceID == "" {
		deviceID = r.URL.Query().Get("device_id")
	}

	if deviceID == "" {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusBadRequest)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": "device_id es requerido"})
		return
	}

	quota := h.listingUseCase.SubscribePro(deviceID)
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(quota)
}
