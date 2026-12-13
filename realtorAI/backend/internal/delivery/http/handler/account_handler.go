package handler

import (
	"encoding/json"
	"net/http"

	"microapps/backend/internal/delivery/http/dto"
	"microapps/backend/internal/usecase"
)

// AccountHandler gestiona la eliminación de cuentas y datos del usuario
type AccountHandler struct {
	listingUseCase *usecase.ListingUseCase
}

// NewAccountHandler constructor
func NewAccountHandler(uc *usecase.ListingUseCase) *AccountHandler {
	return &AccountHandler{listingUseCase: uc}
}

// DeleteAccount procesa la eliminación de la cuenta y datos asociados al dispositivo
func (h *AccountHandler) DeleteAccount(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodDelete && r.Method != http.MethodPost {
		http.Error(w, `{"error":"Método no permitido"}`, http.StatusMethodNotAllowed)
		return
	}

	r.Body = http.MaxBytesReader(w, r.Body, 4096)

	rawDeviceID := r.URL.Query().Get("device_id")
	if rawDeviceID == "" && r.Body != nil {
		var body struct {
			DeviceID string `json:"device_id"`
		}
		decoder := json.NewDecoder(r.Body)
		decoder.DisallowUnknownFields()
		_ = decoder.Decode(&body)
		rawDeviceID = body.DeviceID
	}

	deviceID, err := dto.ValidateDeviceID(rawDeviceID)
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusBadRequest)
		_ = json.NewEncoder(w).Encode(map[string]string{
			"error": err.Error(),
		})
		return
	}

	h.listingUseCase.DeleteAccount(deviceID)

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(map[string]string{
		"status":  "success",
		"message": "Cuenta y datos asociados eliminados permanentemente",
	})
}
