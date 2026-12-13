package http

import (
	"net/http"
	"os"
	"strings"

	"microapps/backend/internal/delivery/http/handler"
	"microapps/backend/internal/delivery/http/middleware"
)

// NewRouter configura y retorna el enrutador HTTP con CORS estricto, Rate Limiting y cabeceras OWASP
func NewRouter(listingHandler *handler.ListingHandler, accountHandler *handler.AccountHandler, photoHandler *handler.PhotoHandler) http.Handler {
	mux := http.NewServeMux()

	// Rate limiters: estricto para generación con IA (protege cuota OpenAI), estándar para el resto
	aiLimiter := middleware.NewRateLimiter(12, 5)
	standardLimiter := middleware.NewRateLimiter(45, 15)

	// Endpoints principales de la API v1
	mux.HandleFunc("/api/v1/listings/generate", aiLimiter.Limit(listingHandler.GenerateListing))
	mux.HandleFunc("/api/v1/photos/verify", aiLimiter.Limit(photoHandler.VerifyPhoto))
	mux.HandleFunc("/api/v1/user/quota", standardLimiter.Limit(listingHandler.GetQuota))
	mux.HandleFunc("/api/v1/user/subscribe", standardLimiter.Limit(listingHandler.SubscribePro))
	mux.HandleFunc("/api/v1/user/account", standardLimiter.Limit(accountHandler.DeleteAccount))

	// Health check
	mux.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte(`{"status":"healthy","service":"realtycopy-api"}`))
	})

	allowedOrigins := buildAllowedOrigins()

	// Middleware de CORS estricto y Cabeceras de Ciberseguridad (OWASP Top 10 API)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		if origin != "" && allowedOrigins[origin] {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Vary", "Origin")
		}
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With")

		// Cabeceras estrictas de protección contra XSS, Clickjacking, MIME-Sniffing y Downgrade
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("X-XSS-Protection", "1; mode=block")
		w.Header().Set("Referrer-Policy", "strict-origin-when-cross-origin")
		w.Header().Set("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
		w.Header().Set("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")

		if r.Method == http.MethodOptions {
			if origin != "" && !allowedOrigins[origin] {
				w.WriteHeader(http.StatusForbidden)
				return
			}
			w.WriteHeader(http.StatusNoContent)
			return
		}

		mux.ServeHTTP(w, r)
	})
}

func buildAllowedOrigins() map[string]bool {
	origins := map[string]bool{
		"https://localhost":      true, // Capacitor Android/iOS (androidScheme: https)
		"http://localhost":       true, // Capacitor local
		"capacitor://localhost":  true, // Capacitor iOS nativo
		"http://localhost:4200":  true, // Angular dev server
		"https://localhost:4200": true,
	}

	if extra := strings.TrimSpace(os.Getenv("ALLOWED_ORIGINS")); extra != "" {
		for _, o := range strings.Split(extra, ",") {
			trimmed := strings.TrimSpace(o)
			if trimmed != "" {
				origins[trimmed] = true
			}
		}
	}

	return origins
}
