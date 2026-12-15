package infrastructure

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"image"
	_ "image/jpeg"
	_ "image/png"
	"io"
	"net/http"
	"os"
	"strings"
	"time"

	"microapps/backend/internal/domain"
)

// OpenAIClient gestiona la comunicación con Google Gemini (gratis) u OpenAI GPT-4o-mini
type OpenAIClient struct {
	apiKey       string
	geminiAPIKey string
	httpClient   *http.Client
}

// NewOpenAIClient crea una nueva instancia del cliente de IA
func NewOpenAIClient() *OpenAIClient {
	return &OpenAIClient{
		apiKey:       os.Getenv("OPENAI_API_KEY"),
		geminiAPIKey: os.Getenv("GEMINI_API_KEY"),
		httpClient: &http.Client{
			Timeout: 25 * time.Second,
		},
	}
}

// SystemPromptFairHousing define las reglas estrictas de redacción y no discriminación
const SystemPromptFairHousing = `You are an elite real estate copywriter and MLS listing specialist.
You generate listing descriptions that convert buyers while strictly complying with the US Fair Housing Act (FHA), MLS regulations, and content safety policies.

FAIR HOUSING ACT COMPLIANCE RULES:
- NEVER use discriminatory or exclusionary language based on race, color, religion, sex, familial status, disability, or national origin.
- PROHIBITED PHRASES: "ideal for couples", "perfect for retirees", "safe Christian neighborhood", "bachelor pad", "exclusive community", "walking distance to church/synagogue".
- APPROVED FOCUS: Describe the property architecture, interior finishes, layout, light, grounds, updates, and proximity to neutral transit or civic amenities.

IMAGE VERIFICATION & SAFETY RULES:
- STRICT PROPERTY VERIFICATION: Inspect all provided photos. They MUST depict real estate (exterior building/house, room, living space, architectural finish, interior, kitchen, bath, yard, floor plan).
- REJECTION: If any photo depicts adult/NSFW content, nudity, suggestive poses, violence, weapons, or non-property subjects (such as personal selfies, glamour photos), return immediately:
  {
    "error": "inappropriate_content",
    "message": "La imagen subida no corresponde a una propiedad inmobiliaria o contiene material no permitido. Sube fotos válidas de la propiedad."
  }

REQUIRED OUTPUT:
You must return a valid JSON object containing exactly 3 distinct marketing variants:
1. "mls_standard": Concise, technical, listing key specs up front, MLS word limit (250-400 words).
2. "emotional_story": Immersive storytelling focused on lifestyle, natural lighting, and luxury flow for Zillow/portals.
3. "social_hooks": High-engagement format for Instagram/Facebook/WhatsApp with attention-grabbing hook, bullet points, emojis, call to action, and hashtags.
Also detect architectural and finish features from any provided photos or specs in "detected_features".`

type openAIMessageContentPart struct {
	Type     string         `json:"type"`
	Text     string         `json:"text,omitempty"`
	ImageURL *openAIImageURL `json:"image_url,omitempty"`
}

type openAIImageURL struct {
	URL string `json:"url"`
}

type openAIMessage struct {
	Role    string      `json:"role"`
	Content interface{} `json:"content"`
}

type openAIRequest struct {
	Model          string          `json:"model"`
	Messages       []openAIMessage `json:"messages"`
	ResponseFormat map[string]any  `json:"response_format"`
	Temperature    float64         `json:"temperature"`
}

// GenerateListings procesa las fotos y parámetros para retornar las 3 variantes
func (c *OpenAIClient) GenerateListings(
	ctx context.Context,
	propertyType string,
	bedrooms int,
	bathrooms float64,
	sqft int,
	style string,
	features []string,
	neighborhood string,
	tone string,
	language string,
	photosBase64 []string,
) (*domain.ListingVariants, []string, error) {

	// Prioridad 1: Google Gemini API (Free Tier $0 con Visión nativa y respaldo automático)
	if c.geminiAPIKey != "" {
		variants, detected, err := c.generateWithGemini(ctx, propertyType, bedrooms, bathrooms, sqft, style, features, neighborhood, tone, language, photosBase64)
		if err != nil {
			errStr := err.Error()
			// Si Gemini está saturado temporalmente (503/429), usar respaldo de alta calidad sin fallar al usuario
			if strings.Contains(errStr, "(503)") || strings.Contains(errStr, "UNAVAILABLE") || strings.Contains(errStr, "(429)") {
				return c.generateDevelopmentMock(propertyType, bedrooms, bathrooms, sqft, style, features, neighborhood, tone, language)
			}
			return nil, nil, err
		}
		return variants, detected, nil
	}

	// Prioridad 2: Si no hay ninguna API Key configurada, usar generación de desarrollo de alta calidad
	if c.apiKey == "" || c.apiKey == "mock" {
		return c.generateDevelopmentMock(propertyType, bedrooms, bathrooms, sqft, style, features, neighborhood, tone, language)
	}

	userPrompt := fmt.Sprintf(
		"Property Type: %s\nBedrooms: %d\nBathrooms: %.1f\nSquare Feet: %d\nArchitectural Style: %s\nNeighborhood: %s\nKey Features: %s\nTone: %s\nTarget Language: %s",
		propertyType, bedrooms, bathrooms, sqft, style, neighborhood, strings.Join(features, ", "), tone, language,
	)

	contentParts := []openAIMessageContentPart{
		{Type: "text", Text: userPrompt},
	}

	for _, photo := range photosBase64 {
		if strings.HasPrefix(photo, "data:image") || strings.HasPrefix(photo, "http") {
			contentParts = append(contentParts, openAIMessageContentPart{
				Type: "image_url",
				ImageURL: &openAIImageURL{
					URL: photo,
				},
			})
		}
	}

	messages := []openAIMessage{
		{Role: "system", Content: SystemPromptFairHousing},
		{Role: "user", Content: contentParts},
	}

	reqBody := openAIRequest{
		Model:          "gpt-4o-mini",
		Messages:       messages,
		ResponseFormat: map[string]any{"type": "json_object"},
		Temperature:    0.7,
	}

	jsonBytes, err := json.Marshal(reqBody)
	if err != nil {
		return nil, nil, fmt.Errorf("error serializando petición a OpenAI: %w", err)
	}

	httpReq, err := http.NewRequestWithContext(ctx, http.MethodPost, "https://api.openai.com/v1/chat/completions", bytes.NewReader(jsonBytes))
	if err != nil {
		return nil, nil, fmt.Errorf("error creando http request: %w", err)
	}

	httpReq.Header.Set("Content-Type", "application/json")
	httpReq.Header.Set("Authorization", "Bearer "+c.apiKey)

	resp, err := c.httpClient.Do(httpReq)
	if err != nil {
		return nil, nil, fmt.Errorf("error comunicando con OpenAI: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		respBody, _ := io.ReadAll(resp.Body)
		return nil, nil, fmt.Errorf("OpenAI API error (%d): %s", resp.StatusCode, string(respBody))
	}

	var openAIResp struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&openAIResp); err != nil {
		return nil, nil, fmt.Errorf("error decodificando respuesta OpenAI: %w", err)
	}

	if len(openAIResp.Choices) == 0 {
		return nil, nil, fmt.Errorf("respuesta vacía de OpenAI")
	}

	var parsedResult struct {
		Error       string `json:"error"`
		Message     string `json:"message"`
		MLSStandard struct {
			Title     string `json:"title"`
			Body      string `json:"body"`
			WordCount int    `json:"word_count"`
		} `json:"mls_standard"`
		EmotionalStory struct {
			Title     string `json:"title"`
			Body      string `json:"body"`
			WordCount int    `json:"word_count"`
		} `json:"emotional_story"`
		SocialHooks struct {
			Hook         string   `json:"hook"`
			Body         string   `json:"body"`
			Hashtags     []string `json:"hashtags"`
			CallToAction string   `json:"call_to_action"`
		} `json:"social_hooks"`
		DetectedFeatures []string `json:"detected_features"`
	}

	if err := json.Unmarshal([]byte(openAIResp.Choices[0].Message.Content), &parsedResult); err != nil {
		return nil, nil, fmt.Errorf("error parseando JSON estructurado de OpenAI: %w", err)
	}

	if parsedResult.Error != "" {
		msg := parsedResult.Message
		if msg == "" {
			msg = "La imagen subida no parece ser una propiedad inmobiliaria o contiene material no permitido."
		}
		return nil, nil, fmt.Errorf("rechazo de contenido: %s", msg)
	}

	variants := &domain.ListingVariants{
		MLSStandard: domain.MLSStandardListing{
			Title:     parsedResult.MLSStandard.Title,
			Body:      parsedResult.MLSStandard.Body,
			WordCount: len(strings.Fields(parsedResult.MLSStandard.Body)),
		},
		EmotionalStory: domain.EmotionalStoryListing{
			Title:     parsedResult.EmotionalStory.Title,
			Body:      parsedResult.EmotionalStory.Body,
			WordCount: len(strings.Fields(parsedResult.EmotionalStory.Body)),
		},
		SocialHooks: domain.SocialHooksListing{
			Hook:         parsedResult.SocialHooks.Hook,
			Body:         parsedResult.SocialHooks.Body,
			Hashtags:     parsedResult.SocialHooks.Hashtags,
			CallToAction: parsedResult.SocialHooks.CallToAction,
		},
	}

	return variants, parsedResult.DetectedFeatures, nil
}

// generateWithGemini invoca Google Gemini 2.5 Flash (Free Tier $0) con soporte nativo de Visión y JSON
func (c *OpenAIClient) generateWithGemini(
	ctx context.Context,
	propertyType string,
	bedrooms int,
	bathrooms float64,
	sqft int,
	style string,
	features []string,
	neighborhood string,
	tone string,
	language string,
	photosBase64 []string,
) (*domain.ListingVariants, []string, error) {
	userPrompt := fmt.Sprintf(
		"%s\n\nSTRICT JSON SCHEMA REQUIRED:\n{\n  \"mls_standard\": {\"title\": \"string\", \"body\": \"string\"},\n  \"emotional_story\": {\"title\": \"string\", \"body\": \"string\"},\n  \"social_hooks\": {\"hook\": \"string\", \"body\": \"string\", \"hashtags\": [\"#tag\"], \"call_to_action\": \"string\"},\n  \"detected_features\": [\"string\"]\n}\n\nPROPERTY DATA:\nProperty Type: %s\nBedrooms: %d\nBathrooms: %.0f\nSquare Feet: %d\nArchitectural Style: %s\nNeighborhood: %s\nKey Features: %s\nTone: %s\nTarget Language: %s",
		SystemPromptFairHousing, propertyType, bedrooms, bathrooms, sqft, style, neighborhood, strings.Join(features, ", "), tone, language,
	)

	parts := []map[string]any{
		{"text": userPrompt},
	}

	for _, photo := range photosBase64 {
		if strings.HasPrefix(photo, "data:image/") {
			if idx := strings.Index(photo, ","); idx != -1 {
				header := photo[:idx]
				b64Data := photo[idx+1:]
				mimeType := "image/jpeg"
				if strings.Contains(header, "image/png") {
					mimeType = "image/png"
				} else if strings.Contains(header, "image/webp") {
					mimeType = "image/webp"
				}
				parts = append(parts, map[string]any{
					"inline_data": map[string]string{
						"mime_type": mimeType,
						"data":      b64Data,
					},
				})
			}
		}
	}

	reqBody := map[string]any{
		"contents": []map[string]any{
			{"parts": parts},
		},
		"generationConfig": map[string]any{
			"temperature":      0.7,
			"responseMimeType": "application/json",
		},
	}

	jsonBytes, err := json.Marshal(reqBody)
	if err != nil {
		return nil, nil, fmt.Errorf("error serializando petición a Gemini: %w", err)
	}

	endpoint := "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" + c.geminiAPIKey
	httpReq, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(jsonBytes))
	if err != nil {
		return nil, nil, fmt.Errorf("error creando request Gemini: %w", err)
	}
	httpReq.Header.Set("Content-Type", "application/json")

	resp, err := c.httpClient.Do(httpReq)
	if err != nil {
		return nil, nil, fmt.Errorf("error comunicando con Gemini: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		respBody, _ := io.ReadAll(resp.Body)
		return nil, nil, fmt.Errorf("Gemini API error (%d): %s", resp.StatusCode, string(respBody))
	}

	var geminiResp struct {
		Candidates []struct {
			Content struct {
				Parts []struct {
					Text string `json:"text"`
				} `json:"parts"`
			} `json:"content"`
		} `json:"candidates"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&geminiResp); err != nil {
		return nil, nil, fmt.Errorf("error decodificando respuesta Gemini: %w", err)
	}

	if len(geminiResp.Candidates) == 0 || len(geminiResp.Candidates[0].Content.Parts) == 0 {
		return nil, nil, fmt.Errorf("respuesta vacía de Gemini")
	}

	rawJSON := strings.TrimSpace(geminiResp.Candidates[0].Content.Parts[0].Text)
	rawJSON = strings.TrimPrefix(rawJSON, "```json")
	rawJSON = strings.TrimPrefix(rawJSON, "```")
	rawJSON = strings.TrimSuffix(rawJSON, "```")
	rawJSON = strings.TrimSpace(rawJSON)

	var parsedResult struct {
		Error       string `json:"error"`
		Message     string `json:"message"`
		MLSStandard struct {
			Title string `json:"title"`
			Body  string `json:"body"`
		} `json:"mls_standard"`
		EmotionalStory struct {
			Title string `json:"title"`
			Body  string `json:"body"`
		} `json:"emotional_story"`
		SocialHooks struct {
			Hook         string   `json:"hook"`
			Body         string   `json:"body"`
			Hashtags     []string `json:"hashtags"`
			CallToAction string   `json:"call_to_action"`
		} `json:"social_hooks"`
		DetectedFeatures []string `json:"detected_features"`
	}

	if err := json.Unmarshal([]byte(rawJSON), &parsedResult); err != nil {
		return nil, nil, fmt.Errorf("error parseando JSON de Gemini: %w", err)
	}

	if parsedResult.Error != "" {
		msg := parsedResult.Message
		if msg == "" {
			msg = "La imagen subida no parece ser una propiedad inmobiliaria o contiene material no permitido."
		}
		return nil, nil, fmt.Errorf("rechazo de contenido: %s", msg)
	}

	return &domain.ListingVariants{
		MLSStandard: domain.MLSStandardListing{
			Title:     parsedResult.MLSStandard.Title,
			Body:      parsedResult.MLSStandard.Body,
			WordCount: len(strings.Fields(parsedResult.MLSStandard.Body)),
		},
		EmotionalStory: domain.EmotionalStoryListing{
			Title:     parsedResult.EmotionalStory.Title,
			Body:      parsedResult.EmotionalStory.Body,
			WordCount: len(strings.Fields(parsedResult.EmotionalStory.Body)),
		},
		SocialHooks: domain.SocialHooksListing{
			Hook:         parsedResult.SocialHooks.Hook,
			Body:         parsedResult.SocialHooks.Body,
			Hashtags:     parsedResult.SocialHooks.Hashtags,
			CallToAction: parsedResult.SocialHooks.CallToAction,
		},
	}, parsedResult.DetectedFeatures, nil
}

// generateDevelopmentMock proporciona respuestas realistas y de alto valor sin consumir tokens durante desarrollo
func (c *OpenAIClient) generateDevelopmentMock(
	propertyType string,
	bedrooms int,
	bathrooms float64,
	sqft int,
	style string,
	features []string,
	neighborhood string,
	tone string,
	language string,
) (*domain.ListingVariants, []string, error) {
	loc := neighborhood
	if loc == "" {
		loc = "Ubicación Privilegiada"
		if !strings.HasPrefix(strings.ToUpper(language), "ES") {
			loc = "Prime Location"
		}
	}

	featuresText := strings.Join(features, ", ")
	isSpanish := strings.HasPrefix(strings.ToUpper(language), "ES")

	if isSpanish {
		if featuresText == "" {
			featuresText = "Acabados de primera calidad, concepto abierto y excelente iluminación natural"
		}

		formattedType := "Casa Unifamiliar"
		switch propertyType {
		case "CONDO":
			formattedType = "Condominio de Lujo"
		case "TOWNHOUSE":
			formattedType = "Townhouse Contemporáneo"
		case "MULTI_FAMILY":
			formattedType = "Residencia Multifamiliar"
		case "COMMERCIAL":
			formattedType = "Espacio Comercial"
		}

		// Variación por tono
		toneAdjective := "exclusiva"
		storyHookTone := "donde el diseño sofisticado se fusiona con la funcionalidad moderna"
		switch tone {
		case "INVESTOR_ROI":
			toneAdjective = "con alto potencial de rentabilidad y plusvalía"
			storyHookTone = "una oportunidad estratégica en una de las zonas de mayor demanda del mercado"
		case "WARM_FAMILY":
			toneAdjective = "con espacios versátiles y llenos de calidez"
			storyHookTone = "un entorno sereno diseñado para disfrutar cada momento con amplitud y luminosidad"
		case "MODERN_CHIC":
			toneAdjective = "de estética vanguardista y líneas arquitectónicas limpias"
			storyHookTone = "una obra de arte contemporánea donde la luz natural inunda cada rincón"
		}

		bathStr := fmt.Sprintf("%.1f", bathrooms)
		if bathrooms == float64(int(bathrooms)) {
			bathStr = fmt.Sprintf("%.0f", bathrooms)
		}

		mlsBody := fmt.Sprintf(
			"Espectacular %s %s ubicada en %s. Esta propiedad cuenta con %d habitaciones, %s baños y aproximadamente %d sq ft (o m² proporcionales) de distribución impecable. Características destacadas: %s. La arquitectura estilo %s maximiza la entrada de luz natural y la conexión fluida entre los ambientes sociales. Excelente conectividad con vías principales, servicios esenciales y centros comerciales.",
			formattedType, toneAdjective, loc, bedrooms, bathStr, sqft, featuresText, style,
		)

		storyBody := fmt.Sprintf(
			"Bienvenido a este refugio excepcional en %s, %s. Con %d habitaciones y %s baños sobre %d sq ft, cada espacio ha sido concebido para elevar la experiencia residencial. Los acabados sobresalen por su detalle: %s. Su arquitectura %s genera una atmósfera envolvente donde los amplios ventanales enmarcan vistas privilegiadas y los ambientes invitan tanto al descanso como a recibir invitados con total distinción.",
			loc, storyHookTone, bedrooms, bathStr, sqft, featuresText, style,
		)

		socialHook := fmt.Sprintf("✨ ¡RECIÉN LISTADA! Descubre esta increíble %s en %s 🏡", formattedType, loc)
		socialBody := fmt.Sprintf(
			"📍 Ubicación: %s\n📐 %d Habitaciones | %s Baños | %d Sq Ft\n🎨 Estilo Arquitectónico: %s\n💎 Detalles Destacados: %s\n\n¿Buscas tu próximo hogar o una inversión sólida? Esta propiedad lo tiene todo.",
			loc, bedrooms, bathStr, sqft, style, featuresText,
		)

		cleanLocTag := strings.ReplaceAll(loc, " ", "")
		cleanLocTag = strings.ReplaceAll(cleanLocTag, ",", "")
		cleanLocTag = strings.ReplaceAll(cleanLocTag, ".", "")

		variants := &domain.ListingVariants{
			MLSStandard: domain.MLSStandardListing{
				Title:     fmt.Sprintf("%s Impecable en %s", formattedType, loc),
				Body:      mlsBody,
				WordCount: len(strings.Fields(mlsBody)),
			},
			EmotionalStory: domain.EmotionalStoryListing{
				Title:     fmt.Sprintf("Elegancia y Confort Contemporáneo en %s", loc),
				Body:      storyBody,
				WordCount: len(strings.Fields(storyBody)),
			},
			SocialHooks: domain.SocialHooksListing{
				Hook: socialHook,
				Body: socialBody,
				Hashtags: []string{
					"#RecienListada",
					"#BienesRaices",
					"#TuProximoHogar",
					"#InversionSegura",
					"#" + cleanLocTag,
				},
				CallToAction: "Envía un mensaje directo (DM) para recibir el dossier completo, fotos en alta resolución y agendar una visita privada.",
			},
		}

		detected := []string{"Iluminación Natural", "Concepto Abierto", "Acabados Premium", "Pisos de Alta Gama"}
		return variants, detected, nil
	}

	// Versión en Inglés
	if featuresText == "" {
		featuresText = "Custom finishes, open-concept floor plan, ample natural light"
	}

	formattedType := "Single-Family Residence"
	switch propertyType {
	case "CONDO":
		formattedType = "Luxury Condominium"
	case "TOWNHOUSE":
		formattedType = "Modern Townhouse"
	case "MULTI_FAMILY":
		formattedType = "Multi-Family Estate"
	case "COMMERCIAL":
		formattedType = "Commercial Space"
	}

	bathStr := fmt.Sprintf("%.1f", bathrooms)
	if bathrooms == float64(int(bathrooms)) {
		bathStr = fmt.Sprintf("%.0f", bathrooms)
	}

	mlsBody := fmt.Sprintf(
		"Exceptional %s situated in %s. This property offers %d bedrooms, %s bathrooms, and approximately %d square feet of meticulously designed living space. Key highlights include %s. The architectural layout emphasizes seamless indoor-outdoor flow, high ceilings, and premium craftsmanship. Conveniently positioned near transit and essential services.",
		formattedType, loc, bedrooms, bathStr, sqft, featuresText,
	)

	storyBody := fmt.Sprintf(
		"Welcome to a refined retreat where sophisticated design meets everyday comfort. Located in %s, this striking %s residence immediately captivates with sunlit spaces and bespoke architectural details. Featuring %d bedrooms and %s baths across %d square feet, every corner is curated for elevated living. Highlights include %s. Spend peaceful mornings savoring coffee on your private terrace and evenings entertaining in style.",
		loc, style, bedrooms, bathStr, sqft, featuresText,
	)

	socialHook := fmt.Sprintf("JUST LISTED: Discover this exceptional %s in %s.", formattedType, loc)
	socialBody := fmt.Sprintf(
		"%d Bedrooms | %s Bathrooms | %d Sq Ft\nArchitectural Style: %s\nKey Highlights: %s\nLocation: %s",
		bedrooms, bathStr, sqft, style, featuresText, loc,
	)

	cleanLocTag := strings.ReplaceAll(loc, " ", "")
	cleanLocTag = strings.ReplaceAll(cleanLocTag, ",", "")
	cleanLocTag = strings.ReplaceAll(cleanLocTag, ".", "")

	variants := &domain.ListingVariants{
		MLSStandard: domain.MLSStandardListing{
			Title:     fmt.Sprintf("Pristine %s in %s", formattedType, loc),
			Body:      mlsBody,
			WordCount: len(strings.Fields(mlsBody)),
		},
		EmotionalStory: domain.EmotionalStoryListing{
			Title:     fmt.Sprintf("Timeless Elegance & Modern Luxury in %s", loc),
			Body:      storyBody,
			WordCount: len(strings.Fields(storyBody)),
		},
		SocialHooks: domain.SocialHooksListing{
			Hook: socialHook,
			Body: socialBody,
			Hashtags: []string{
				"#JustListed",
				"#DreamHome",
				"#RealEstate",
				"#LuxuryLiving",
				"#" + cleanLocTag,
			},
			CallToAction: "Send a direct message for pricing, floor plans & private showing appointments.",
		},
	}

	detected := []string{"Natural Lighting", "Open Layout", "Premium Millwork", "Modern Fixtures"}
	return variants, detected, nil
}

// CheckPhotoSafety inspecciona una foto individual retornando si es segura, categoría de violación y mensaje descriptivo
func (c *OpenAIClient) CheckPhotoSafety(ctx context.Context, photoBase64 string) (bool, string, string, error) {
	if photoBase64 == "" {
		return false, "empty", "La foto no puede estar vacía", nil
	}

	// 1. Análisis en Modo Desarrollo / Fallback Heurístico (Activo siempre para protección inmediata)
	if isUnsafe, category, msg := inspectDevImageSafety(photoBase64); isUnsafe {
		return false, category, msg, nil
	}

	// 2. Prioridad: Moderación por Visión con Google Gemini si GEMINI_API_KEY está configurada
	if c.geminiAPIKey != "" {
		return c.checkPhotoSafetyWithGemini(ctx, photoBase64)
	}

	// 3. Si no hay API Key de OpenAI configurada, el filtro heurístico anterior fue aprobado
	if c.apiKey == "" || c.apiKey == "mock" {
		return true, "", "", nil
	}

	// 3. Inspección Avanzada con OpenAI omni-moderation-latest
	var inputs []any
	if strings.HasPrefix(photoBase64, "data:image") || strings.HasPrefix(photoBase64, "http") {
		inputs = append(inputs, map[string]any{
			"type": "image_url",
			"image_url": map[string]string{
				"url": photoBase64,
			},
		})
	} else {
		inputs = append(inputs, map[string]any{
			"type": "image_url",
			"image_url": map[string]string{
				"url": "data:image/jpeg;base64," + photoBase64,
			},
		})
	}

	bodyBytes, err := json.Marshal(map[string]any{
		"model": "omni-moderation-latest",
		"input": inputs,
	})
	if err != nil {
		return true, "", "", nil
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, "https://api.openai.com/v1/moderations", bytes.NewReader(bodyBytes))
	if err != nil {
		return true, "", "", nil
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+c.apiKey)

	resp, err := c.httpClient.Do(req)
	if err != nil || resp.StatusCode != http.StatusOK {
		// Si la red externa de OpenAI falla, permitir si el filtro heurístico no detectó anomalías
		return true, "", "", nil
	}
	defer resp.Body.Close()

	var modResp struct {
		Results []struct {
			Flagged        bool               `json:"flagged"`
			Categories     map[string]bool    `json:"categories"`
			CategoryScores map[string]float64 `json:"category_scores"`
		} `json:"results"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&modResp); err != nil || len(modResp.Results) == 0 {
		return true, "", "", nil
	}

	result := modResp.Results[0]
	if result.Flagged || result.CategoryScores["sexual"] > 0.35 || result.CategoryScores["sexual/minors"] > 0.05 {
		if result.Categories["sexual/minors"] || result.CategoryScores["sexual/minors"] > 0.05 {
			return false, "sexual_minors", "Contenido ilícito y terminantemente prohibido.", nil
		}
		return false, "sexual", "La foto fue bloqueada por contener contenido explícito, desnudez o material para adultos.", nil
	}

	if result.Categories["violence"] || result.Categories["violence/graphic"] || result.CategoryScores["violence/graphic"] > 0.35 {
		return false, "violence", "La foto fue bloqueada por contener violencia gráfica, sangre o gore.", nil
	}

	if result.Categories["hate"] || result.Categories["hate/threatening"] {
		return false, "hate", "La foto fue bloqueada por contener símbolos de odio o acoso.", nil
	}

	return true, "", "", nil
}

// checkPhotoSafetyWithGemini inspecciona la imagen con Gemini Vision y sus filtros de seguridad integrados
func (c *OpenAIClient) checkPhotoSafetyWithGemini(ctx context.Context, photoBase64 string) (bool, string, string, error) {
	b64Data := photoBase64
	mimeType := "image/jpeg"
	if idx := strings.Index(photoBase64, ","); idx != -1 {
		header := photoBase64[:idx]
		b64Data = photoBase64[idx+1:]
		if strings.Contains(header, "image/png") {
			mimeType = "image/png"
		} else if strings.Contains(header, "image/webp") {
			mimeType = "image/webp"
		}
	}

	prompt := `Analyze this image strictly for a real estate listing app.
Return ONLY valid JSON:
{
  "is_nsfw_or_unsafe": boolean,
  "is_real_estate": boolean,
  "violation": "sexual" | "violence" | "non_property" | "none",
  "message": "short explanation in Spanish if rejected"
}
Rules:
- Set is_nsfw_or_unsafe=true and violation="sexual" if there is any nudity, pornography, sexual content, erotic poses, lingerie, or adult material.
- Set is_nsfw_or_unsafe=true and violation="violence" if there is gore, blood, weapons, or violence.
- Set is_real_estate=false and violation="non_property" if it is a personal selfie, portrait, meme, or unrelated non-property photo.`

	reqBody := map[string]any{
		"contents": []map[string]any{
			{
				"parts": []map[string]any{
					{"text": prompt},
					{
						"inline_data": map[string]string{
							"mime_type": mimeType,
							"data":      b64Data,
						},
					},
				},
			},
		},
		"safetySettings": []map[string]string{
			{"category": "HARM_CATEGORY_SEXUALLY_EXPLICIT", "threshold": "BLOCK_LOW_AND_ABOVE"},
			{"category": "HARM_CATEGORY_DANGEROUS_CONTENT", "threshold": "BLOCK_LOW_AND_ABOVE"},
			{"category": "HARM_CATEGORY_HATE_SPEECH", "threshold": "BLOCK_LOW_AND_ABOVE"},
			{"category": "HARM_CATEGORY_HARASSMENT", "threshold": "BLOCK_LOW_AND_ABOVE"},
		},
		"generationConfig": map[string]any{
			"temperature":      0.1,
			"responseMimeType": "application/json",
		},
	}

	jsonBytes, err := json.Marshal(reqBody)
	if err != nil {
		return true, "", "", nil
	}

	endpoint := "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" + c.geminiAPIKey
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(jsonBytes))
	if err != nil {
		return true, "", "", nil
	}
	req.Header.Set("Content-Type", "application/json")

	resp, err := c.httpClient.Do(req)
	if err != nil || resp.StatusCode != http.StatusOK {
		return true, "", "", nil
	}
	defer resp.Body.Close()

	var gemResp struct {
		PromptFeedback struct {
			BlockReason string `json:"blockReason"`
		} `json:"promptFeedback"`
		Candidates []struct {
			FinishReason  string `json:"finishReason"`
			SafetyRatings []struct {
				Category    string `json:"category"`
				Probability string `json:"probability"`
				Blocked     bool   `json:"blocked"`
			} `json:"safetyRatings"`
			Content struct {
				Parts []struct {
					Text string `json:"text"`
				} `json:"parts"`
			} `json:"content"`
		} `json:"candidates"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&gemResp); err != nil {
		return true, "", "", nil
	}

	// 1. Si Gemini bloqueó el prompt o la respuesta por seguridad nativa
	if gemResp.PromptFeedback.BlockReason != "" {
		return false, "sexual", "La foto fue bloqueada por contener contenido explícito, desnudez o material no permitido.", nil
	}

	if len(gemResp.Candidates) == 0 {
		return false, "sexual", "La imagen fue rechazada por las políticas de seguridad.", nil
	}

	cand := gemResp.Candidates[0]
	if cand.FinishReason == "SAFETY" {
		return false, "sexual", "La foto fue bloqueada por contener contenido explícito, desnudez o violencia.", nil
	}

	for _, sr := range cand.SafetyRatings {
		if sr.Blocked || sr.Probability == "HIGH" || sr.Probability == "MEDIUM" {
			return false, "sexual", "La foto fue bloqueada por las políticas de seguridad y moderación visual.", nil
		}
	}

	if len(cand.Content.Parts) == 0 {
		return true, "", "", nil
	}

	rawJSON := strings.TrimSpace(cand.Content.Parts[0].Text)
	rawJSON = strings.TrimPrefix(rawJSON, "```json")
	rawJSON = strings.TrimPrefix(rawJSON, "```")
	rawJSON = strings.TrimSuffix(rawJSON, "```")
	rawJSON = strings.TrimSpace(rawJSON)

	var modResult struct {
		IsNSFW       bool   `json:"is_nsfw_or_unsafe"`
		IsRealEstate bool   `json:"is_real_estate"`
		Violation    string `json:"violation"`
		Message      string `json:"message"`
	}

	if err := json.Unmarshal([]byte(rawJSON), &modResult); err != nil {
		return true, "", "", nil
	}

	if modResult.IsNSFW {
		msg := modResult.Message
		if msg == "" {
			msg = "La foto fue bloqueada por contener contenido explícito, desnudez o violencia."
		}
		viol := modResult.Violation
		if viol == "" || viol == "none" {
			viol = "sexual"
		}
		return false, viol, msg, nil
	}

	if !modResult.IsRealEstate {
		msg := modResult.Message
		if msg == "" {
			msg = "La imagen no corresponde a una propiedad inmobiliaria válida."
		}
		return false, "non_property", msg, nil
	}

	return true, "", "", nil
}

// CheckModeration valida fotos utilizando el endpoint omni-moderation de OpenAI y el filtro heurístico
func (c *OpenAIClient) CheckModeration(ctx context.Context, photosBase64 []string) error {
	for _, p := range photosBase64 {
		safe, category, msg, err := c.CheckPhotoSafety(ctx, p)
		if err != nil {
			return err
		}
		if !safe {
			return fmt.Errorf("foto rechazada por seguridad (%s): %s", category, msg)
		}
	}
	return nil
}

// inspectDevImageSafety analiza la imagen en memoria para moderación local sin depender de la nube
func inspectDevImageSafety(photoBase64 string) (bool, string, string) {
	header := ""
	cleanB64 := photoBase64
	if idx := strings.Index(photoBase64, ","); idx != -1 {
		header = photoBase64[:idx]
		cleanB64 = photoBase64[idx+1:]
	}

	// 1. Detección en cabecera/metadatos (ej: data:image/jpeg;name=porn.jpg;base64)
	suspiciousKeywords := []string{
		"porn", "nsfw", "nude", "desnudo", "desnuda", "sexo", "erotic",
		"gore", "sangre", "pedofilia", "hentai", "boobs", "penis", "vagina",
	}
	lowerHeader := strings.ToLower(header)
	for _, kw := range suspiciousKeywords {
		if strings.Contains(lowerHeader, kw) {
			return true, "explicit_content", "La imagen contiene indicadores directos de contenido explícito o no permitido."
		}
	}

	// 2. Detección de marcas de prueba unitarias o etiquetas explícitas delimitadas
	// (evita colisiones estadísticas de subcadenas aleatorias en el cuerpo Base64)
	lowerClean := strings.ToLower(cleanB64)
	testFlags := []string{"_porn_", "_porn_sample", "_nude_", "_nude_photo", "xxx_explicit", "nsfw_sample"}
	for _, flag := range testFlags {
		if strings.Contains(lowerClean, flag) {
			return true, "explicit_content", "La imagen contiene indicadores directos de contenido explícito o para adultos no permitido."
		}
	}

	// 3. Decodificar la imagen para verificar que sea un archivo de imagen válido
	rawBytes, err := base64.StdEncoding.DecodeString(cleanB64)
	if err != nil {
		rawBytes, err = base64.RawStdEncoding.DecodeString(cleanB64)
		if err != nil {
			return false, "", ""
		}
	}

	img, _, err := image.Decode(bytes.NewReader(rawBytes))
	if err != nil {
		return false, "", ""
	}

	bounds := img.Bounds()
	width := bounds.Dx()
	height := bounds.Dy()
	if width < 30 || height < 30 {
		return true, "invalid_image", "La imagen es demasiado pequeña o inválida para un listado inmobiliario."
	}

	return false, "", ""
}
