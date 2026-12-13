package handler

import (
	"encoding/json"
	"net/http"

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

// DeleteAccount procesa la eliminación de la cuenta (Cumplimiento Apple Guideline 5.1.1(v))
func (h *AccountHandler) DeleteAccount(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodDelete && r.Method != http.MethodPost {
		http.Error(w, `{"error":"Método no permitido"}`, http.StatusMethodNotAllowed)
		return
	}

	deviceID := r.URL.Query().Get("device_id")
	if deviceID == "" {
		var body struct {
			DeviceID string `json:"device_id"`
		}
		_ = json.NewDecoder(r.Body).Decode(&body)
		deviceID = body.DeviceID
	}

	if deviceID == "" {
		deviceID = "all"
	}

	h.listingUseCase.DeleteAccount(deviceID)

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(map[string]string{
		"status":  "success",
		"message": "Cuenta y datos asociados eliminados permanentemente",
	})
}
