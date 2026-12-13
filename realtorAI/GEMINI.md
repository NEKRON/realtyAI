# Reglas de Desarrollo: Ecosistema MicroApps (AI Real Estate Copywriter)

## 1. Arquitectura Frontend (Angular Moderno + TypeScript + Capacitor)

### 1.1 Prohibición Absoluta de Sintaxis Legada (Modern Angular Only)
Queda terminantemente PROHIBIDO el uso de decoradores de propiedad/parámetro y directivas estructurales antiguas. Todo código debe usar las APIs basadas en Signals y el nuevo Control Flow:

- **Control Flow en Plantillas (HTML):**
  - Usa exclusivamente `@if`, `@else if`, `@else`, `@for`, `@empty` y `@switch`.
  - En cada `@for`, el uso de `track` por una propiedad única e inmutable (ej. `track item.id`) es OBLIGATORIO. Prohibido usar `track $index` en listas dinámicas.
  - Usa `@defer` para cargar de forma perezosa componentes pesados que no estén en la vista inicial.
  - **PROHIBIDO:** `*ngIf`, `*ngFor`, `*ngSwitch`, `[ngClass]`, `[ngStyle]` y la importación de `CommonModule`. Para clases y estilos usa bindings nativos (`[class.activo]="..."`, `[style.color]="..."`).

- **APIs Reactivas sin Decoradores (TypeScript):**
  - **Entradas:** Usa `input<T>()` y `input.required<T>()`. (**PROHIBIDO:** `@Input()`).
  - **Salidas:** Usa `output<T>()` de `@angular/core`. (**PROHIBIDO:** `@Output()` y `new EventEmitter()`).
  - **Two-Way Binding:** Usa `model<T>()` o `model.required<T>()`.
  - **Consultas al DOM:** Usa `viewChild()`, `viewChildren()`, `contentChild()`, `contentChildren()`. (**PROHIBIDO:** `@ViewChild()`, `@ContentChild()`).
  - **Eventos y Host:** Usa la propiedad `host: { ... }` dentro del metadato de `@Component` o `@Directive`. (**PROHIBIDO:** `@HostListener()` y `@HostBinding()`).
  - **Inyección de Dependencias:** Usa exclusivamente la función `inject()`. (**PROHIBIDO:** inyectar dependencias dentro del `constructor()` o usar el decorador `@Inject()`).
  - **Ciclo de Vida y Efectos:** Prioriza `computed()` para estado derivado. Usa `afterNextRender()` o `afterRender()` para lectura segura del DOM. Evita `ngOnChanges` (reemplázalo con `computed()` o `effect()` sobre los signal inputs).

### 1.2 Estructura Modular y Separación de Archivos (Un Concepto por Archivo)
Queda estrictamente prohibido declarar múltiples interfaces, enums o componentes en un mismo archivo. Cada funcionalidad (`feature`) debe seguir esta estructura de directorios:
- `components/` -> Exclusivamente componentes **Dumb (Presentacionales)**.
- `containers/` -> Exclusivamente componentes **Smart (Orquestadores de vista)**.
- `facades/` -> Clases `@Injectable()` que implementan el **Patrón Facade** (`*.facade.ts`).
- `services/` -> Servicios de infraestructura y peticiones HTTP (`*.api.service.ts`).
- `models/` -> Clases de lógica de dominio o tipos compuestos (`*.model.ts`).
- `interfaces/` -> Contratos de datos puros (`*.interface.ts`) y DTOs (`*.dto.ts`).
- `enums/` -> Enumeraciones o uniones constantes tipadas (`*.enum.ts`). Prohibido el uso de "magic strings".
- `mappers/` -> Funciones puras de transformación entre DTOs del backend e Interfaces del frontend (`*.mapper.ts`).

### 1.3 Patrón Smart / Dumb & Facade (Flujo Unidireccional Puro)
1. **Dumb Components (`components/`):**
   - Tienen PROHIBIDO llamar a `inject()` para servicios de datos, `Facade` o `Router`.
   - Toda comunicación entra por `input()` / `input.required()` y sale por `output()`.
   - Estado derivado visual debe calcularse con `computed()`.
   - Deben utilizar obligatoriamente `ChangeDetectionStrategy.OnPush`.
2. **Smart Components (`containers/`):**
   - Solo pueden usar `inject()` para traer **Facades** y servicios de navegación.
   - Tienen PROHIBIDO inyectar `HttpClient` o servicios `*.api.service.ts` directamente.
   - Consumen el estado reactivo expuesto por el Facade mediante **Angular Signals**.
3. **Facades (`facades/`):**
   - Son el único punto de contacto entre los componentes Smart y la capa de servicios.
   - Gestionan el estado usando `signal()` privados (`#state`) y exponiéndolos como `asReadonly()` o mediante `computed()`.
   - Para transformar flujos de `HttpClient` a Signals usa `rxResource` / `resource` o `toSignal()`, garantizando la limpieza automática de suscripciones.

### 1.4 Tipado Estricto y Diseño Algorítmico (TypeScript)
- **Cero `any`:** El uso de `any` está terminantemente prohibido. Usa `unknown` con *Type Guards* si el tipo es dinámico.
- **Complejidad Algorítmica:** Prioriza complejidad temporal $O(1)$ o $O(n)$. Evita bucles anidados ($O(n^2)$); utiliza estructuras `Map` o `Set` para búsquedas e indexaciones en memoria.
- **Inmutabilidad:** Todo estado debe tratarse como inmutable (`readonly`, `ReadonlyArray<T>`).

---

## 2. Arquitectura Backend (Go - Micro-Gateway Seguro)

### 2.1 Principios de Entrega Limpia y Ciberseguridad (OWASP Top 10 API)
Todo endpoint en Go debe residir en una arquitectura limpia desacoplada:
- `cmd/api/` -> Punto de entrada de la aplicación.
- `internal/delivery/http/dto/` -> Estructuras de entrada con validación estricta y sanitización (`.SanitizeAndValidate()`).
- `internal/delivery/http/handler/` -> Controladores HTTP blindados:
  - Limitar el tamaño del payload con `http.MaxBytesReader(w, r.Body, maxBytes)` (ej. máx 10MB para fotos comprimidas).
  - Decodificación con `json.NewDecoder(r.Body)` activando `DisallowUnknownFields()`.
  - Control de tiempo con `context.WithTimeout(r.Context(), 25*time.Second)` para llamadas a IA.
  - Respuestas estandarizadas sin filtrar trazas de error internas ni credenciales.
- `internal/usecase/` -> Lógica de negocio (orquestación de generación, verificación de cuota de créditos).
- `internal/infrastructure/` -> Clientes externos (OpenAI SDK, Base de Datos/Storage, Pasarela de Pagos).

### 2.2 Blindaje de Credenciales y Cuotas
- **PROHIBIDO:** Colocar API Keys de OpenAI, Stripe o servicios de terceros en el código frontend.
- El backend en Go es el único autorizado para invocar la API de OpenAI.
- Control estricto del plan freemium (5 generaciones gratuitas por identificador único de dispositivo/usuario) persistido en almacenamiento seguro antes de procesar el prompt.

---

## 3. Dominio Inmobiliario y Motor de IA (Real Estate AI Engine)

### 3.1 Cumplimiento Estricto del Fair Housing Act (FHA - EE. UU.)
Para el mercado de EE. UU., los listados generados por la IA deben cumplir obligatoriamente con la Ley de Vivienda Justa (*Fair Housing Act*):
- El *system prompt* debe prohibir terminantemente lenguaje discriminatorio explícito o implícito por: raza, color, religión, sexo, discapacidad, estado familiar u origen nacional.
- Prohibir frases de riesgo legal como: *"ideal for young couples"*, *"perfect for retirees"*, *"safe Christian neighborhood"*, *"bachelor pad"*, *"walking distance to church"*.
- Reemplazar por descripciones neutras basadas en la propiedad: *"close to transit"*, *"spacious layout"*, *"versatile living spaces"*, *"quiet residential street"*.

### 3.2 Las 3 Variantes de Copywriting Obligatorias
Cada generación debe devolver exactamente 3 variantes de texto optimizadas:
1. **MLS Standard Listing (Conciso y Técnico):**
   - Ajustado a los límites de caracteres del MLS (250-500 palabras).
   - Datos clave al frente: Habitaciones, baños, metros cuadrados, actualizaciones recientes (techo, HVAC, cocina).
2. **Emotional & Luxury Storytelling (Zillow / Portales):**
   - Redacción inmersiva y persuasiva, enfocada en el estilo de vida, iluminación natural y calidez del hogar.
3. **Social Media & Viral Hooks (Instagram / Facebook / WhatsApp):**
   - Formato con gancho inicial (hook), viñetas con emojis, llamada a la acción clara (*"Send a DM for private tour"*) y hashtags relevantes (#RealEstate #DreamHome #JustListed).

### 3.3 Procesamiento Visual de Imágenes (Vision AI)
- Detección automática en fotos: Pisos (madera, porcelanato), encimeras (cuarzo, granito), electrodomésticos (acero inoxidable), luz natural, espacios exteriores (patio, piscina).
- Las imágenes deben comprimirse en el cliente antes de ser enviadas al backend (formato WebP/JPEG, resolución máxima recomendada 1280px).

---

## 4. Integración Móvil Nativa (Capacitor)

- **Cámara & Galería:** Uso de `@capacitor/camera` con compresión en cliente para no saturar memoria ni ancho de banda.
- **Portapapeles & Haptics:** Copiar cualquier variante con un solo toque utilizando `@capacitor/clipboard` y confirmación táctil con `@capacitor/haptics`.
- **Compartir Nativo:** Uso de `@capacitor/share` para enviar textos directamente a WhatsApp, Correo, Mensajes o notas.
- **Historial Local:** Almacenamiento local mediante `@capacitor/preferences` o SQLite para consulta instantánea y sin consumo de red.

---

## 5. Blindaje Legal y Directrices de Tiendas (App Store & Google Play)

1. **Eliminación de Cuenta (Apple Guideline 5.1.1(v)):** Botón accesible y visible dentro de la app para eliminar la cuenta y los datos del servidor sin fricciones.
2. **Política de Privacidad y Términos:** Enlaces accesibles dentro de los Ajustes de la app y validados para el formulario de la App Store.
3. **Cumplimiento de Edad:** Restricción declarada para mayores de 18 años (COPPA compliant).
4. **Licencias de Terceros (Open Source):** Sección obligatoria en "Ajustes > Acerca de" listando licencias de dependencias.
