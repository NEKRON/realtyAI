package main

import (
	"log"
	"net/http"
	"os"
	"time"

	deliveryHttp "microapps/backend/internal/delivery/http"
	"microapps/backend/internal/delivery/http/handler"
	"microapps/backend/internal/infrastructure"
	"microapps/backend/internal/usecase"
)

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8085"
	}

	// 1. Inicializar infraestructura
	openAIClient := infrastructure.NewOpenAIClient()
	quotaStore := infrastructure.NewQuotaStore()

	// 2. Inicializar casos de uso
	listingUseCase := usecase.NewListingUseCase(openAIClient, quotaStore)

	// 3. Inicializar handlers
	listingHandler := handler.NewListingHandler(listingUseCase)
	accountHandler := handler.NewAccountHandler(listingUseCase)
	photoHandler := handler.NewPhotoHandler(listingUseCase)

	// 4. Configurar router y servidor HTTP endurecido contra Slowloris / DoS
	router := deliveryHttp.NewRouter(listingHandler, accountHandler, photoHandler)

	srv := &http.Server{
		Addr:              ":" + port,
		Handler:           router,
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       25 * time.Second,
		WriteTimeout:      45 * time.Second,
		IdleTimeout:       60 * time.Second,
		MaxHeaderBytes:    1 << 20, // 1MB
	}

	log.Printf("🚀 Servidor RealtyCopy API iniciado en http://localhost:%s\n", port)
	if err := srv.ListenAndServe(); err != nil {
		log.Fatalf("Error al iniciar el servidor: %v", err)
	}
}
