# 🚨 Alerta Ciudadana Abancay

Plataforma de recepción, clasificación inteligente y derivación automática de incidencias urbanas en la ciudad de **Abancay, Apurímac (Perú)**. Permite a los ciudadanos reportar emergencias y problemas urbanos (seguridad, limpieza, vialidad y servicios públicos) desde **WhatsApp** o **Web**, visualizándolos en un radar georreferenciado en tiempo real con seguimiento de atención por entidad.

> **Proyecto Final — AIS86 Arquitectura de Software (UNAMBA · 2026-II)**  
> **Hackatón:** SLAY HACKS 2026

---

## ✨ Funcionalidades Principales

* **Radar Público Georreferenciado:** mapa interactivo con Leaflet, filtros por sector de Abancay, categoría, entidad derivada y estado (`PENDIENTE`, `DERIVADO`, `EN_REVISION`, `RESUELTO`), paginación, carrusel de múltiples evidencias fotográficas y visualización del comentario de atención de la entidad.
* **Reporte Ciudadano:** envío desde el portal web (con carga de múltiples imágenes) o por WhatsApp Cloud API (con fusión inteligente de mensajes/ubicación/evidencia recientes).
* **Clasificación y Derivación:** evaluación de veracidad, categoría, severidad y entidad destino (`SERENAZGO`, `PNP`, `LIMPIEZA_PUBLICA`, `MUNICIPALIDAD`, `SERVICIOS_PUBLICOS`) mediante **Google Gemini API** con respaldo determinista (`FALLBACK`) ante errores, timeouts o límite de cuota (`429`).
* **Consola Operativa y Control Central:** acceso institucional con menú lateral fijo, bandeja paginada, modal de atención con registro de comentario y transición de estados, además de vista de **Control Central** para `SUPER_ADMIN` con carga por entidad y auditoría de baja veracidad / descartados.

---

## 🏗️ Arquitectura General

El sistema sigue un estilo de **monolito modular en capas** en el backend, desacoplado de un cliente SPA en Angular y respaldado por servicios gestionados en la nube:

```text
[Ciudadano / WhatsApp] ──► Meta WhatsApp Cloud API (Webhook vía ngrok/AWS) ──┐
                                                                             ├──► [Backend Spring Boot] ──► [PostgreSQL / Supabase]
[Ciudadano / Operador] ──► [Frontend Angular + Leaflet] ─────────────────────┘           │
                                                                                         ├──► [Google Gemini API] (Clasificación multimodal)
                                                                                         ├──► [Fallback Determinista] (Resiliencia ante cuota/timeout)
                                                                                         └──► [AWS + CloudWatch] (Despliegue y observabilidad)

## 📁 Estructura del Repositorio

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

## ⚙️ Requisitos Previos
- Java JDK 21 (verificado con Java 21.0.10)

- Node.js 18+ y npm (para el frontend Angular)

- Git

- ngrok (opcional, solo si vas a recibir webhooks reales de Meta WhatsApp en tu PC local)

- Cuentas / credenciales de servicios externos:

- Supabase (obligatorio): proyecto con PostgreSQL y Storage (bucket de evidencias).

- AWS (requisito del curso): cuenta/entorno para desplegar al menos un componente propio y configurar métricas/alarmas en CloudWatch.

- Google AI Studio — Gemini API (recomendado): si no tienes clave o se agota el cupo gratuito (429), el sistema continúa operando con el clasificador FALLBACK.

- Meta for Developers — WhatsApp Cloud API: necesario para probar mensajes reales desde WhatsApp.

## 🔑 Cómo Obtener las Cuentas y Credenciales
1. Supabase (Base de datos PostgreSQL + Storage)
- Crea un proyecto en supabase.com.

- En Project Settings → Database, copia los datos de conexión JDBC (SPRING_DATASOURCE_URL, SPRING_DATASOURCE_USERNAME, SPRING_DATASOURCE_PASSWORD).

- En Storage, crea un bucket público (por ejemplo evidencias-alertas) y en Project Settings → API copia la URL (SUPABASE_URL) y la clave correspondiente (SUPABASE_SERVICE_ROLE_KEY).

2. Google AI Studio (API de Gemini)
- Entra a aistudio.google.com con tu cuenta de Google.

- Genera una API Key y guárdala en GEMINI_API_KEY.

- Define el modelo en GEMINI_MODEL (por ejemplo gemini-2.5-flash o gemini-3.8-flash). Si se alcanza el límite diario (429), el backend cae automáticamente al modo FALLBACK sin bloquear el registro del reporte.

3. Meta WhatsApp Cloud API (Mensajes reales desde WhatsApp)
- Entra a developers.facebook.com y crea o abre una app con el producto WhatsApp.

- En WhatsApp → API Setup, genera o copia tu Access Token (WHATSAPP_ACCESS_TOKEN) y el Phone Number ID (WHATSAPP_PHONE_NUMBER_ID).

- Define un WHATSAPP_VERIFY_TOKEN propio (por ejemplo alerta_abancay_2026).

## 🔐 Configuración de Variables de Entorno
Crea un archivo .env en la raíz del proyecto tomando como referencia .env.example. Nunca subas .env con secretos reales a GitHub.

SPRING_DATASOURCE_URL=jdbc:postgresql://<HOST>:5432/postgres?sslmode=require
SPRING_DATASOURCE_USERNAME=postgres
SPRING_DATASOURCE_PASSWORD=tu_password_aqui
GEMINI_API_KEY=tu_api_key_de_gemini
GEMINI_MODEL=gemini-3.8-flash
WHATSAPP_VERIFY_TOKEN=alerta_abancay_2026
WHATSAPP_ACCESS_TOKEN=tu_token_de_meta_whatsapp
WHATSAPP_PHONE_NUMBER_ID=tu_phone_number_id_de_meta
SUPABASE_URL=https://<TU_PROYECTO>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=tu_service_role_key
SUPABASE_STORAGE_BUCKET=evidencias-alertas

Nota para tu entorno / IDE: si al ejecutar spring-boot:run las variables del .env no se cargan automáticamente en tu shell, expórtalas en la terminal antes de arrancar o configúralas en las Environment Variables de tu configuración de ejecución en VS Code / IntelliJ.

## 🚀 Cómo Ejecutar el Proyecto en Local
1. Clonar el repositorio

git clone [https://github.com/](https://github.com/)<TU_USUARIO>/Alerta-Ciudadana-Abancay.git
cd Alerta-Ciudadana-Abancay

2. Levantar el Backend (Spring Boot)

cd backend
.\mvnw.cmd spring-boot:run

(En Linux/macOS usa ./mvnw spring-boot:run)

El servidor iniciará en http://localhost:8080.

3. Levantar el Frontend (Angular)
En otra terminal, desde la carpeta frontend/:

cd frontend
npm install
npm start

(O ng serve)

Abre en tu navegador: http://localhost:4200.

4. Exponer el Webhook con ngrok (Pruebas reales desde WhatsApp)

Con el backend corriendo en el puerto 8080, ejecuta en otra terminal:

ngrok http 8080

Copia la URL https://xxxx.ngrok-free.app que te entregue ngrok y configúrala en Meta for Developers (WhatsApp → Configuration → Webhook):

- Callback URL: https://xxxx.ngrok-free.app/api/webhook/whatsapp

- Verify Token: el mismo valor de WHATSAPP_VERIFY_TOKEN (ej. alerta_abancay_2026)

- Suscríbete al campo messages y guarda.

## 🧪 Pruebas Rápidas
Verificar estado del backend:

curl http://localhost:8080/actuator/health

Simular llegada de un reporte por Webhook de WhatsApp

curl -X POST http://localhost:8080/api/webhook/whatsapp \
  -H "Content-Type: application/json" \
  -d '{
    "telefono": "51987654321",
    "mensaje": "Fuga de agua potable en Av. Díaz Bárcenas",
    "ubicacion": "-13.6360,-72.8874"
  }'

Listar reportes públicos del radar

curl http://localhost:8080/api/reportes/publicos

## 🤝 Flujo de Trabajo y Entrega (Git)
1. Crea una rama por funcionalidad o módulo:

git checkout -b feat/mi-funcionalidad

2. Antes de hacer commit, verifica que .env, backend/target/, backend/uploads/ y frontend/node_modules/ estén ignorados en .gitignore.

3. Abre un Pull Request hacia main para revisión de un compañero.

4. Para el envío oficial a SLAY HACKS 2026, etiqueta la versión entregada:

git tag hackaton-envio && git push --tags