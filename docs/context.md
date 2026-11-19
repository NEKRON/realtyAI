# Blueprint de Arquitectura y Contexto Maestro: RealtorCopy AI

## 1. Misión y Visión del Producto
* **Nombre del Producto:** **RealtorCopy AI** (Microapp Inmobiliaria para EE. UU., LATAM y Global).
* **Propuesta de Valor:** Permitir a agentes inmobiliarios (*Realtors*) y administradores de propiedades generar en menos de 30 segundos 3 descripciones de venta altamente persuasivas y profesionales a partir de 1 a 5 fotos y un formulario rápido de 4 pasos.
* **Cumplimiento Legal Diferenciador (EE. UU.):** 100% *Fair Housing Act (FHA) Compliant* (sin sesgos discriminatorios de raza, religión, familia, edad, estado civil o discapacidad).
* **Monetización:** Modelo Freemium (5 descripciones gratis por dispositivo) con pase a suscripción B2B ($19.99/mes o $149/año).

---

## 2. Las 3 Variantes de Copywriting Obligatorias
Cada petición al motor de IA debe retornar exactamente estas 3 variantes:

1. **MLS Standard Listing (Técnica y Concisa):**
   - Límite estricto de palabras (250 a 400 palabras) optimizado para sistemas MLS (Multiple Listing Service).
   - Datos clave al frente: Habitaciones, baños, superficie en sq ft / m², garajes y mejoras recientes (HVAC, techo, encimeras).
   - Tono profesional, directo y sin adornos innecesarios.

2. **Emotional & Luxury Storytelling (Portales y Zillow):**
   - Enfoque sensorial: iluminación natural, distribución de espacios, experiencia de vida, momentos en familia o desconexión.
   - Ideal para descripciones largas en Zillow, Redfin, Realtor.com o folletos de lujo.

3. **Social Media & Viral Hooks (Instagram, Facebook & WhatsApp):**
   - Gancho inicial (*Hook* llamativo en la primera línea).
   - Formato con viñetas y emojis temáticos.
   - Llamada a la acción clara (*Call to Action*): *"DM for private tour"*, *"Link in bio"*.
   - Hashtags optimizados por ciudad/nicho (#JustListed #DreamHome #RealEstate).

---

## 3. Matriz Tecnológica

| Componente | Tecnología | Responsabilidad |
| :--- | :--- | :--- |
| **Frontend** | Angular 22+ (Signals, Standalone, OnPush) | Interfaz móvil fluida, formulario rápido, compresión de fotos, visor de variantes. |
| **Mobile Core** | Capacitor | Cámara, portapapeles nativo con hápticos, compartir nativo y persistencia local del historial. |
| **Backend Gateway** | Go (Clean Architecture) | Gateway seguro, sanitización OWASP, control de cuotas (5 gratis), llamada a OpenAI GPT-4o-mini / Vision. |
| **Motor de IA** | OpenAI API (Vision + Structured Output) | Análisis de acabados en fotos y generación de las 3 variantes con validación de esquema JSON. |

---

## 4. Contratos de Datos (API Contract)

### Endpoint: `POST /api/v1/listings/generate`

#### Request Payload (DTO):
```json
{
  "property_type": "SINGLE_FAMILY",
  "bedrooms": 3,
  "bathrooms": 2.5,
  "square_feet": 2400,
  "architectural_style": "MODERN",
  "key_features": ["Quartz countertops", "Hardwood floors", "Swimming pool", "Solar panels"],
  "neighborhood": "Boca Raton, FL",
  "tone": "LUXURY",
  "language": "EN_US",
  "photos_base64": ["data:image/jpeg;base64,..."]
}
```

#### Response Payload (DTO):
```json
{
  "id": "list_8f7b2a",
  "created_at": "2026-10-20T02:45:00Z",
  "variants": {
    "mls_standard": {
      "title": "Turn-Key Modern Boca Raton Residence",
      "body": "Welcome to this meticulously maintained 3-bedroom, 2.5-bathroom...",
      "word_count": 285
    },
    "emotional_story": {
      "title": "Sun-Drenched Luxury Living Awaits",
      "body": "Step inside a sanctuary where morning light pours across wide-plank hardwood floors...",
      "word_count": 390
    },
    "social_hooks": {
      "hook": "🚨 JUST LISTED in Boca Raton! Your private pool oasis is here 🌴",
      "body": "✨ 3 Beds | 2.5 Baths | 2,400 Sq Ft\n🏊 Heated Pool & Patio\n...",
      "hashtags": ["#JustListed", "#BocaRatonRealEstate", "#FloridaHomes", "#LuxuryListing"],
      "call_to_action": "Send a DM for exclusive video tour & pricing!"
    }
  },
  "detected_amenities": ["Quartz Countertops", "Hardwood Floors", "In-Ground Pool"],
  "remaining_credits": 4
}
```

---

## 5. Blindaje Legal y App Store Readiness
* **Apple Guideline 5.1.1(v):** Botón `Eliminar Cuenta y Datos` en Ajustes -> llama a `DELETE /api/v1/user/account`.
* **Privacidad & TOS:** Enlaces web y vista embebida en la app con la política de tratamiento de datos.
* **COPPA (+18):** Marcado en el registro y en el manifiesto de la App Store / Google Play.
* **Licencias Open Source:** Vista `Ajustes > Acerca de > Licencias` que lista librerías utilizadas.
