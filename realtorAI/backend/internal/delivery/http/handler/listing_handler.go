package handler

import (
	"context"
	"encoding/json"
	"log"
	"net/http"
	"strings"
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
			_ = json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
			return
		}
		if strings.Contains(err.Error(), "foto rechazada") || strings.Contains(err.Error(), "inappropriate_content") {
			w.WriteHeader(http.StatusUnprocessableEntity)
			_ = json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
			return
		}
		// Enmascarar errores internos/OpenAI para nunca filtrar detalles de infraestructura
		log.Printf("[GenerateListing] Error interno: %v", err)
		clientMsg := "No se pudo completar la generación en este momento. Intenta nuevamente."
		errStr := err.Error()
		if strings.Contains(errStr, "insufficient_quota") || strings.Contains(errStr, "OpenAI API error (429)") {
			clientMsg = "Saldo o cuota de OpenAI agotada. Verifica tu saldo de facturación en platform.openai.com."
		} else if strings.Contains(errStr, "OpenAI API error (401)") {
			clientMsg = "Clave de API de OpenAI inválida o expirada en el servidor."
		}
		w.WriteHeader(http.StatusInternalServerError)
		_ = json.NewEncoder(w).Encode(map[string]string{
			"error": clientMsg,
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

	deviceID, err := dto.ValidateDeviceID(r.URL.Query().Get("device_id"))
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusBadRequest)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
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

	r.Body = http.MaxBytesReader(w, r.Body, 4096)

	var payload struct {
		DeviceID string `json:"device_id"`
	}

	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&payload); err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusBadRequest)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": "Solicitud inválida"})
		return
	}

	deviceID, err := dto.ValidateDeviceID(payload.DeviceID)
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusBadRequest)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
		return
	}

	quota := h.listingUseCase.SubscribePro(deviceID)
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(quota)
}
