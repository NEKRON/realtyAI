---
name: clean-feature-builder
description: Genera módulos y funcionalidades completas en Angular (Smart/Dumb, Facade, Signals, Enums, Interfaces, Mappers), integración móvil con Capacitor y endpoints en Go bajo estándares estrictos de arquitectura limpia, ciberseguridad y motor de IA inmobiliaria (Fair Housing Act + 3 variantes). Úsalo siempre que se solicite crear una nueva pantalla, componente, servicio, flujo de IA o endpoint.
---

# Skill: Constructor de Funcionalidades Limpias y Seguras (MicroApps Edition)

## Objetivo
Generar código de producción modular, altamente tipado, reactivo con Angular Signals, empaquetado para móvil con Capacitor y blindado en backend Go con control estricto de IA (OpenAI Vision + Fair Housing Act Compliant). Respetar siempre la regla de **un solo concepto por archivo**.

---

## Flujo de Ejecución Obligatorio (Paso a Paso)

Cuando se solicite crear una nueva pantalla, flujo o funcionalidad, ejecuta estrictamente este orden:

### Fase 1: Contratos y Dominio (Frontend)
1. **Crear Enums (`enums/<nombre>.enum.ts`):** 
   - Define opciones finitas sin "magic strings":
     - Tipos de propiedad (`PropertyTypeEnum`: `SINGLE_FAMILY`, `CONDO`, `TOWNHOUSE`, `MULTI_FAMILY`, `COMMERCIAL`).
     - Tonos de redacción (`ListingToneEnum`: `LUXURY`, `WARM_FAMILY`, `INVESTOR_ROI`, `MODERN_CHIC`).
     - Variantes de salida (`ListingVariantEnum`: `MLS_STANDARD`, `EMOTIONAL_STORY`, `SOCIAL_HOOKS`).
     - Estilos arquitectónicos (`ArchitecturalStyleEnum`: `MODERN`, `COLONIAL`, `CRAFTSMAN`, `MEDITERRANEAN`, `RANCH`).
2. **Crear Interfaces y DTOs (`interfaces/<nombre>.interface.ts` y `<nombre>.dto.ts`):**
   - El archivo `.dto.ts` define la estructura cruda que viaja por la red (Backend Go / OpenAI response) con propiedades `readonly`.
   - El archivo `.interface.ts` define el modelo limpio y transformado para los componentes de la vista.
3. **Crear Mappers (`mappers/<nombre>.mapper.ts`):**
   - Funciones puras con complejidad $O(1)$ o $O(n)$ que convierten DTOs a Interfaces, sanitizando textos, inyectando valores por defecto seguros y asegurando inmutabilidad con `Object.freeze()`.

---

### Fase 2: Infraestructura y Estado Reactivo (Frontend)
4. **Crear Servicio HTTP / Nativo (`services/<nombre>.api.service.ts`):**
   - Inyecta `HttpClient` mediante `inject(HttpClient)`.
   - Procesa peticiones tipadas retornando Observables transformados mediante `map(res => mapper(res))`.
   - Prohibido llamar directamente a OpenAI desde este servicio; debe comunicarse exclusivamente con el backend en Go.
5. **Crear Facade (`facades/<nombre>.facade.ts`):**
   - Manejo de estado interno con señales privadas:
     - `#state = signal<StateInterface>(initialState);`
     - `#isGenerating = signal<boolean>(false);`
     - `#remainingCredits = signal<number>(5);`
   - Exponer señales públicas de solo lectura: `readonly isGenerating = this.#isGenerating.asReadonly();`.
   - Calcular estado derivado con `computed()`.
   - Métodos de acción claros: `generateListing(payload)`, `copyVariantToClipboard(variantId)`, `refreshQuota()`.
   - Manejo de persistencia local offline mediante `@capacitor/preferences` para el historial de listados.

---

### Fase 3: Presentación Smart / Dumb (Angular Moderno)
6. **Crear Componentes Dumb (`components/<item>/<item>.component.ts`, `.html`, `.scss`):**
   - Configuración obligatoria: `ChangeDetectionStrategy.OnPush`.
   - Prohibido importar `CommonModule` o usar decoradores legados.
   - Entradas exclusivas: `readonly item = input.required<MiInterfaz>();`.
   - Salidas exclusivas: `readonly copyRequested = output<string>();`.
   - En la plantilla HTML: uso estricto de `@if`, `@for (item of list(); track item.id)`, `@empty`, `@switch`.
   - Bindings de clase y estilo nativos: `[class.active]="isActive()"`.
7. **Crear Componente Smart (`containers/<page>/<page>.component.ts`, `.html`, `.scss`):**
   - Inyecta exclusivamente el Facade y servicios de navegación (`inject(PropertyFacade)`).
   - Conecta las salidas de los componentes Dumb a los métodos del Facade.
   - Muestra estados de carga con `@if (facade.isGenerating())` y plantillas de carga (*skeletons*).

---

### Fase 4: Endpoint Blindado en Go (Backend Gateway)
8. **DTO y Sanitización (`internal/delivery/http/dto/`):**
   - Struct con tags `json` estrictos.
   - Método `.SanitizeAndValidate()`:
     - Recorta espacios (`strings.TrimSpace`).
     - Valida longitud máxima de caracteres y campos requeridos.
     - Valida que las fotos enviadas en Base64 o URLs no superen el límite de tamaño.
9. **Handler Seguro y Caso de Uso (`internal/delivery/http/handler/` y `internal/usecase/`):**
   - Limitar tamaño de petición: `http.MaxBytesReader(w, r.Body, 10<<20)` (10MB máx).
   - Decodificación estricta: `decoder := json.NewDecoder(r.Body); decoder.DisallowUnknownFields()`.
   - Verificación de cuota freemium: Validar que el dispositivo/usuario tenga créditos disponibles antes de consumir la API de OpenAI.
   - Contexto con timeout: `ctx, cancel := context.WithTimeout(r.Context(), 30*time.Second)`.
   - Integración con OpenAI (GPT-4o-mini con visión y `response_format: json_object`):
     - Inyectar el **System Prompt con Reglas del Fair Housing Act**.
     - Solicitar exactamente las 3 variantes: `mls_standard`, `emotional_story`, `social_hooks`.
   - Descontar crédito tras generación exitosa y devolver respuesta JSON limpia.

---

## Restricciones Críticas (Do Not)
- **NO** coloques la API Key de OpenAI en el código de Angular o Capacitor.
- **NO** uses `@Input()`, `@Output()`, `@ViewChild()` ni `@HostListener()`.
- **NO** uses `*ngIf`, `*ngFor` ni importes `CommonModule`.
- **NO** uses `any` en TypeScript ni `interface{}` sin validación en Go.
- **NO** permitas lenguaje discriminatorio o sesgado en los prompts de generación (violación de Fair Housing Act).
- **NO** dejes de incluir el endpoint de eliminación de cuenta para cumplir con Apple Review Guidelines.
