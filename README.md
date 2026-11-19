# RealtorCopy AI 🏡✨

> **Microapp Inmobiliaria para Agentes de Bienes Raíces (Realtors) y Property Managers en EE. UU., LATAM y Global.**
> Genera descripciones de listados de venta altamente persuasivas, con análisis de visión para fotos y 100% compliant con la ley **Fair Housing Act (FHA)** en menos de 30 segundos.

---

## 🏛️ Arquitectura del Ecosistema

Este proyecto sigue estrictamente los principios de **Arquitectura Limpia**, **Modern Angular (Signals Only)** y **Capacitor Mobile Native**:

```text
microApps/
├── docs/
│   └── context.md                  # Blueprint maestro de contexto y dominio
├── backend/                        # Micro-Gateway Seguro en Go (Golang 1.27+)
│   ├── cmd/api/main.go             # Entrada del servidor HTTP (Puerto 8085)
│   └── internal/
│       ├── delivery/http/          # Handlers blindados, DTOs con sanitización OWASP, Router CORS
│       ├── domain/                 # Modelos inmutables y variantes (MLS, Emotional, Social)
│       ├── infrastructure/         # OpenAI Client (FHA Compliant) & Quota Store (5 gratis)
│       └── usecase/                # Orquestación de IA y deducción de créditos
├── frontend/                       # Aplicación Móvil en Angular 22+ y Capacitor
│   ├── src/app/
│   │   ├── core/                   # Servicios core (Device ID persistente, Capacitor Preferences)
│   │   └── features/generator/
│   │       ├── components/         # Dumb Components OnPush (PhotoUploader, PropertyForm, VariantViewer, QuotaHeader, HistoryDrawer)
│   │       ├── containers/         # Smart Container (GeneratorPageComponent)
│   │       ├── facades/            # GeneratorFacade (Signals reactivos, Clipboard, Haptics, Share)
│   │       ├── mappers/            # Mappers puros DTO -> Interface inmutable
│   │       ├── enums/              # PropertyType, ListingTone, ArchitecturalStyle, Variant
│   │       └── services/           # GeneratorApiService (HttpClient)
│   └── capacitor.config.ts         # Configuración móvil nativa para iOS y Android
├── GEMINI.md                       # Reglas de desarrollo y restricciones críticas
└── .agents/skills/clean-feature-builder/SKILL.md # Skill autónoma para nuevas features
```

---

## 🚀 Puesta en Marcha Rápida

### 1. Iniciar el Backend en Go
```bash
cd backend
go run cmd/api/main.go
# El servidor iniciará en http://localhost:8085
```
*Opcional: Si deseas usar la API real de OpenAI en lugar del simulador de desarrollo, define:*
```bash
$env:OPENAI_API_KEY="sk-..."
```

### 2. Iniciar el Frontend en Angular
```bash
cd frontend
npm start
# La app iniciará en http://localhost:4200
```

### 3. Ejecutar en Dispositivo Móvil (iOS / Android)
```bash
cd frontend
npm run build
npx cap sync
npx cap open android # o npx cap open ios
```

---

## ⚖️ Escudo Legal y Cumplimiento de Tiendas (App Store & Google Play)

1. **Fair Housing Act (FHA):** Prompt filtrado contra frases sesgadas o discriminatorias prohibidas en listados de EE. UU.
2. **Apple Guideline 5.1.1(v):** Endpoint `DELETE /api/v1/user/account` y botón en app para eliminación irrevocable de datos.
3. **Privacidad y Seguridad:** Cero API Keys en el cliente frontend. Todas las fotos se procesan de forma efímera en memoria.
4. **COPPA:** Restringido para profesionales mayores de 18 años.
