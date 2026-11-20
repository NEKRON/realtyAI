package http

import (
	"net/http"

	"microapps/backend/internal/delivery/http/handler"
)

// NewRouter configura y retorna el enrutador HTTP con CORS
func NewRouter(listingHandler *handler.ListingHandler, accountHandler *handler.AccountHandler, photoHandler *handler.PhotoHandler) http.Handler {
	mux := http.NewServeMux()

	// Endpoints principales de la API v1
	mux.HandleFunc("/api/v1/listings/generate", listingHandler.GenerateListing)
	mux.HandleFunc("/api/v1/photos/verify", photoHandler.VerifyPhoto)
	mux.HandleFunc("/api/v1/user/quota", listingHandler.GetQuota)
	mux.HandleFunc("/api/v1/user/subscribe", listingHandler.SubscribePro)
	mux.HandleFunc("/api/v1/user/account", accountHandler.DeleteAccount)

	// Health check
	mux.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte(`{"status":"healthy","service":"realtorcopy-api"}`))
	})

	// Middleware de CORS y Cabeceras de Ciberseguridad (OWASP Top 10 API)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With")

		// Cabeceras estrictas de protección contra XSS, Clickjacking y MIME-Sniffing
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("X-XSS-Protection", "1; mode=block")
		w.Header().Set("Referrer-Policy", "strict-origin-when-cross-origin")

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		mux.ServeHTTP(w, r)
	})
}
