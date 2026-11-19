package main

import (
	"log"
	"net/http"
	"os"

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

	// 4. Configurar router
	router := deliveryHttp.NewRouter(listingHandler, accountHandler, photoHandler)

	log.Printf("🚀 Servidor RealtorCopy API iniciado en http://localhost:%s\n", port)
	if err := http.ListenAndServe(":"+port, router); err != nil {
		log.Fatalf("Error al iniciar el servidor: %v", err)
	}
}
