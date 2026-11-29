🚨 Alerta Ciudadana Abancay

Plataforma de recepción, clasificación inteligente y derivación automática de incidencias urbanas en la ciudad de Abancay, Apurímac (Perú). Permite a los ciudadanos reportar emergencias y problemas urbanos (seguridad, limpieza, vialidad y servicios públicos) desde WhatsApp o Web, visualizándolos en un radar georreferenciado en tiempo real.

Proyecto Final — AIS86 Arquitectura de Software (UNAMBA · 2026-II)

Hackatón: SLAY HACKS 2026

🏗️ Arquitectura General
El sistema sigue un estilo de monolito modular en capas en el backend, desacoplado de un cliente SPA en Angular y respaldado por servicios gestionados en la nube:

Plaintext
[Ciudadano / WhatsApp] ──► Meta WhatsApp Cloud API (Webhook vía ngrok/AWS) ──┐
                                                                             ├──► [Backend Spring Boot] ──► [PostgreSQL / Supabase]
[Ciudadano / Operador] ──► [Frontend Angular + Leaflet] ─────────────────────┘           │
                                                                                         ├──► [Google Gemini API] (Clasificación multimodal)
                                                                                         └──► [Fallback Determinista] (Resiliencia ante cuota/timeout)
Estructura del Repositorio
Plaintext
Alerta-Ciudadana-Abancay/
├── backend/                  # API REST en Java 21 + Spring Boot
│   └── src/main/java/com/alerta/backend/
│       ├── config/           # Propiedades, inicialización y recursos estáticos
│       ├── controller/       # Endpoints REST (Reportes, Auth, Webhook WhatsApp, Salud)
│       ├── dto/              # Contratos de entrada/salida (Records)
│       ├── entity/           # Entidades JPA (Reporte, Usuario)
│       ├── repository/       # Acceso a datos con Spring Data JPA
│       └── service/          # Lógica de negocio, fusión de mensajes, IA y derivación
├── frontend/                 # Aplicación web en Angular + mapa interactivo Leaflet
├── docs/                     # Documentación de arquitectura (DEVLOG, ADR, diagramas C4)
├── .env.example              # Plantilla de variables de entorno (NO subir .env real)
└── README.md
⚙️ Requisitos Previos
Java JDK 21 (verificado con Java 21.0.10)

Node.js 18+ y npm (para el frontend Angular)

Git

ngrok (opcional, solo si vas a recibir webhooks reales de Meta WhatsApp en tu PC local)

Cuentas / credenciales de servicios externos:

Supabase (obligatorio): proyecto con PostgreSQL y Storage (bucket de evidencias).

Google AI Studio — Gemini API (opcional para arrancar, recomendado para IA): si no tienes clave o se agota el cupo gratuito (429), el sistema sigue funcionando con el clasificador FALLBACK.

Meta for Developers — WhatsApp Cloud API (opcional para simular con curl, obligatorio para probar desde un celular real por WhatsApp).

🔑 Cómo Obtener las Cuentas y Credenciales
1. Supabase (Base de datos PostgreSQL + Storage)
Crea un proyecto en supabase.com.

En Project Settings → Database, copia los datos de conexión JDBC (SPRING_DATASOURCE_URL, SPRING_DATASOURCE_USERNAME, SPRING_DATASOURCE_PASSWORD).

En Storage, crea un bucket público (por ejemplo evidencias-alertas) y en Project Settings → API copia la URL (SUPABASE_URL) y la clave correspondiente (SUPABASE_SERVICE_ROLE_KEY o SUPABASE_ANON_KEY).

2. Google AI Studio (API de Gemini)
Entra a aistudio.google.com con tu cuenta de Google.

Genera una API Key y guárdala en GEMINI_API_KEY.

Define el modelo en GEMINI_MODEL y un timeout prudente en GEMINI_TIMEOUT_MS (por ejemplo 7000). Si el nivel gratuito alcanza su límite diario (429), el backend cae automáticamente al modo FALLBACK sin bloquear el guardado del reporte.

3. Meta WhatsApp Cloud API (Mensajes reales desde WhatsApp)
Entra a developers.facebook.com y crea o abre una app con el producto WhatsApp.

En WhatsApp → API Setup, genera o copia tu Temporary / Permanent Access Token (WHATSAPP_ACCESS_TOKEN) y registra un número de prueba.

Define un WHATSAPP_VERIFY_TOKEN propio (por ejemplo alerta_abancay_2026).

🔐 Configuración de Variables de Entorno
Crea un archivo .env en la raíz del proyecto tomando como referencia .env.example. Nunca subas .env con secretos reales a GitHub.

Fragmento de código
# Base de datos (Supabase PostgreSQL)
SPRING_DATASOURCE_URL=jdbc:postgresql://<HOST>:5432/postgres?sslmode=require
SPRING_DATASOURCE_USERNAME=postgres
SPRING_DATASOURCE_PASSWORD=tu_password_aqui

# Supabase Storage (Evidencias fotográficas)
SUPABASE_URL=https://<TU_PROYECTO>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=tu_service_role_key
SUPABASE_STORAGE_BUCKET=evidencias-alertas

# Inteligencia Artificial (Gemini)
GEMINI_API_KEY=tu_api_key_de_gemini
GEMINI_MODEL=gemini-2.5-flash
GEMINI_TIMEOUT_MS=7000

# WhatsApp Cloud API
WHATSAPP_VERIFY_TOKEN=alerta_abancay_2026
WHATSAPP_ACCESS_TOKEN=tu_token_de_meta_whatsapp

# URL pública del backend (usar URL de ngrok o dominio AWS cuando Meta envíe webhooks)
APP_PUBLIC_BASE_URL=http://localhost:8080
Nota para tu entorno / IA: si al ejecutar spring-boot:run las variables del .env no se cargan automáticamente en tu shell o IDE, expórtalas en la terminal antes de arrancar o configúralas en las Environment Variables de tu configuración de ejecución en VS Code / IntelliJ.

🚀 Cómo Ejecutar el Proyecto en Local
1. Clonar el repositorio
Bash
git clone https://github.com/<TU_USUARIO>/Alerta-Ciudadana-Abancay.git
cd Alerta-Ciudadana-Abancay
2. Levantar el Backend (Spring Boot)
Bash
cd backend
.\mvnw.cmd spring-boot:run
(En Linux/macOS usa ./mvnw spring-boot:run)

El servidor iniciará en http://localhost:8080.

3. Levantar el Frontend (Angular)
En otra terminal, desde la carpeta frontend/:

Bash
cd frontend
npm install
npm start
(O ng serve)

Abre en tu navegador: http://localhost:4200.

4. Exponer el Webhook con ngrok (Pruebas reales desde WhatsApp)
Meta WhatsApp Cloud API necesita una URL HTTPS pública para enviar mensajes a tu backend local:

Con el backend corriendo en el puerto 8080, ejecuta en otra terminal:

Bash
ngrok http 8080
Copia la URL [https://xxxx.ngrok-free.app](https://xxxx.ngrok-free.app) que te entregue ngrok.

En el panel de Meta for Developers → WhatsApp → Configuration → Webhook:

Callback URL: [https://xxxx.ngrok-free.app/api/webhook/whatsapp](https://xxxx.ngrok-free.app/api/webhook/whatsapp)

Verify Token: el mismo valor de WHATSAPP_VERIFY_TOKEN (ej. alerta_abancay_2026)

Suscríbete al campo messages y guarda.

Si quieres que las imágenes locales apunten a esa URL pública durante la prueba, actualiza APP_PUBLIC_BASE_URL=[https://xxxx.ngrok-free.app](https://xxxx.ngrok-free.app) y reinicia el backend.

🧪 Pruebas Rápidas (Sin Necesidad de Meta ni ngrok)
Verificar estado del backend
Bash
curl http://localhost:8080/actuator/health
Simular llegada de un reporte por Webhook de WhatsApp
Bash
curl -X POST http://localhost:8080/api/webhook/whatsapp \
  -H "Content-Type: application/json" \
  -d '{
    "telefono": "51987654321",
    "mensaje": "Fuga de agua potable en Av. Díaz Bárcenas",
    "ubicacion": "-13.6360,-72.8874"
  }'
Listar reportes públicos del radar
Bash
curl http://localhost:8080/api/reportes/publicos

🤝 Flujo de Trabajo en Equipo (Git)
Crea una rama por funcionalidad o módulo:

Bash
git checkout -b feat/nombre-modulo
Antes de hacer commit, verifica que .env, backend/target/, backend/uploads/ y frontend/node_modules/ estén ignorados en .gitignore.

Abre un Pull Request hacia main para revisión de un compañero.

Para el envío oficial a SLAY HACKS 2026, etiquetar la versión entregada:

Bash
git tag hackaton-envio && git push --tags