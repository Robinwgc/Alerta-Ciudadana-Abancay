# 🚨 Alerta Ciudadana Abancay

Plataforma de recepción, clasificación inteligente y derivación automática de incidencias urbanas en la ciudad de **Abancay, Apurímac (Perú)**. Permite a los ciudadanos reportar emergencias y problemas urbanos (seguridad, limpieza, vialidad y servicios públicos) desde **WhatsApp** o **Web**, visualizándolos en un radar georreferenciado en tiempo real con seguimiento de atención por entidad.

> **Proyecto Final — AIS86 Arquitectura de Software (UNAMBA · 2026-II)**  
> **Hackatón:** SLAY HACKS 2026

---

## ✨ Funcionalidades principales

- **Radar Público Georreferenciado:** mapa interactivo con Leaflet, filtros por sector de Abancay, categoría, entidad derivada y estado (`PENDIENTE`, `DERIVADO`, `EN_REVISION`, `RESUELTO`), paginación, carrusel de múltiples evidencias fotográficas y visualización del comentario de atención de la entidad.
- **Reporte Ciudadano:** envío desde el portal web (con carga de múltiples imágenes) o por WhatsApp Cloud API (con fusión inteligente de mensajes, ubicación y evidencia recientes).
- **Clasificación y Derivación:** evaluación de veracidad, categoría, severidad y entidad destino (`SERENAZGO`, `PNP`, `LIMPIEZA_PUBLICA`, `MUNICIPALIDAD`, `SERVICIOS_PUBLICOS`) mediante **Google Gemini API**, con respaldo determinista (`FALLBACK`) ante errores, timeouts o límite de cuota (`429`).
- **Consola Operativa y Control Central:** acceso institucional con menú lateral fijo, bandeja paginada, modal de atención con registro de comentario y transición de estados, además de vista de **Control Central** para `SUPER_ADMIN`, con carga por entidad y auditoría de baja veracidad y reportes descartados.

---

## 🏗️ Arquitectura general

El sistema sigue un estilo de **monolito modular en capas** en el backend, desacoplado de un cliente SPA en Angular y respaldado por servicios gestionados en la nube.

```text
[Ciudadano / WhatsApp] ──► Meta WhatsApp Cloud API (ngrok / AWS) ──┐
                                                                  │
                                                                  ├──► [Backend Spring Boot] ──► [PostgreSQL / Supabase]
                                                                  │              │
[Ciudadano / Operador] ──► [Frontend Angular + Leaflet] ──────────┘              │
                                                                                 ├──► [Google Gemini API] (IA)
                                                                                 ├──► [Fallback Determinista] (Respaldo)
                                                                                 └──► [AWS + CloudWatch] (Despliegue)
```

---

## 📁 Estructura del repositorio

```text
Alerta-Ciudadana-Abancay/
├── backend/                  # API REST (Java 21 + Spring Boot)
│   └── src/main/java/com/alerta/backend/
│       ├── config/           # Propiedades y configuración
│       ├── controller/       # Endpoints REST y Webhook WhatsApp
│       ├── dto/              # Records de entrada/salida
│       ├── entity/           # Entidades JPA
│       ├── repository/       # Repositorios JPA
│       └── service/          # Fusión, IA, derivación y reportes
├── frontend/                 # SPA en Angular + Leaflet
├── docs/                     # DEVLOG, ADR y diagramas C4
├── .env.example              # Plantilla de variables de entorno
└── README.md
```

---

## ⚙️ Requisitos previos

- Java JDK 21 (verificado con Java 21.0.10).
- Node.js 18+ y npm (para el frontend Angular).
- Git.
- ngrok (opcional, solo si vas a recibir webhooks reales de Meta WhatsApp en tu PC local).

### Cuentas y credenciales de servicios externos

- **Supabase (obligatorio):** proyecto con PostgreSQL y Storage (bucket de evidencias).
- **AWS (requisito del curso):** cuenta o entorno para desplegar al menos un componente propio y configurar métricas y alarmas en CloudWatch.
- **Google AI Studio — Gemini API (recomendado):** si no tienes clave o se agota el cupo gratuito (`429`), el sistema continúa operando con el clasificador `FALLBACK`.
- **Meta for Developers — WhatsApp Cloud API:** necesario para probar mensajes reales desde WhatsApp.

---

## 🔑 Cómo obtener las cuentas y credenciales

### 1. Supabase (base de datos PostgreSQL + Storage)

1. Crea un proyecto en [Supabase](https://supabase.com/).
2. En **Project Settings → Database**, copia los datos de conexión JDBC:
   - `SPRING_DATASOURCE_URL`
   - `SPRING_DATASOURCE_USERNAME`
   - `SPRING_DATASOURCE_PASSWORD`
3. En **Storage**, crea un bucket público (por ejemplo, `evidencias-alertas`).
4. En **Project Settings → API**, copia:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`

### 2. Google AI Studio (API de Gemini)

1. Entra a [Google AI Studio](https://aistudio.google.com/) con tu cuenta de Google.
2. Genera una API Key y guárdala en `GEMINI_API_KEY`.
3. Define el modelo en `GEMINI_MODEL` (por ejemplo, `gemini-3.8-flash`).
4. Si se alcanza el límite diario (`429`), el backend cae automáticamente al modo `FALLBACK` sin bloquear el registro del reporte.

### 3. Meta for Developers (mensajes reales desde WhatsApp)

1. Entra a [Meta for Developers](https://developers.facebook.com/) y crea o abre una aplicación con el producto WhatsApp.
2. En **WhatsApp → API Setup**, genera o copia:
   - `WHATSAPP_ACCESS_TOKEN`
   - `WHATSAPP_PHONE_NUMBER_ID`
3. Define un `WHATSAPP_VERIFY_TOKEN` propio (por ejemplo, `alerta_abancay_2026`).

---

## 🔐 Configuración de variables de entorno

Crea un archivo `.env` en la raíz del proyecto tomando como referencia `.env.example`.
Para activar los proveedores adicionales, añade `GROQ_API_KEY` y `OPENROUTER_API_KEY`.
Groq intenta clasificar texto y fotos y transcribir audio; luego se prueban Gemini y
OpenRouter (texto) si corresponde. Se procesan hasta cinco fotos en grupos y cinco audios
locales, dentro de los limites configurados. El video se conserva como evidencia, pero
estas integraciones no analizan sus fotogramas ni su audio. Si todos fallan se usan las
reglas existentes. `DEEPSEEK_ENABLED=false` evita llamadas a DeepSeek por defecto.
OpenRouter solo acepta aqui `openrouter/free` o modelos terminados en `:free`. Las
cuotas y modelos disponibles dependen de las cuentas y pueden cambiar; utiliza el plan
gratuito de Groq para evitar cargos. No pegues claves en el chat ni las subas al repositorio.

**Importante:** Nunca subas tu archivo `.env` con secretos reales a GitHub.

### Variables de entorno

```env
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
```

> **Nota para tu entorno / IDE:** Si al ejecutar `spring-boot:run` las variables del `.env` no se cargan automáticamente en tu shell, expórtalas en la terminal antes de arrancar o configúralas en las variables de entorno de tu IDE.

---

## 🚀 Cómo ejecutar el proyecto en local

### Acceso administrativo y respaldo de IA

- La pantalla de acceso ya no completa credenciales. Una cuenta existente conserva su contraseña hasta que la cambies en **Mi cuenta**; se solicita la contraseña actual y se cierran las sesiones al cambiarla. Si necesitas consultar la contraseña inicial de la versión anterior, revisa localmente el historial de Git del archivo `backend/src/main/java/com/alerta/backend/config/DataInitializerConfig.java`; evita compartir su contenido. Cambia también las contraseñas de las demás cuentas de demostración que existan en tu base de datos.
- Para una instalación nueva, define `ADMIN_INITIAL_EMAIL` y `ADMIN_INITIAL_PASSWORD` en el entorno del backend antes del arranque. La contraseña debe tener entre 12 y 128 caracteres. Solo crea la cuenta si ese correo aún no existe; estas variables no restablecen cuentas existentes. Retíralas del entorno cuando ya no las necesites.
- DeepSeek es opcional. Configura `DEEPSEEK_API_KEY` y, opcionalmente, `DEEPSEEK_MODEL` en el entorno del backend para intentar DeepSeek después de un fallo de Gemini y antes de las reglas deterministas. El uso de DeepSeek puede generar cargos según tu cuenta. Sin clave no se invoca.
- DeepSeek recibe solamente la descripción y la ubicación; no analiza los audios o imágenes en esta integración. Si solo hay audio y Gemini falla, DeepSeek no puede clasificar lo que dice. Las llamadas dependen de las cuotas y de la disponibilidad de cada proveedor.

### 1. Clonar el repositorio

```bash
git clone https://github.com/<TU_USUARIO>/Alerta-Ciudadana-Abancay.git
cd Alerta-Ciudadana-Abancay
```

### 2. Levantar el backend (Spring Boot)

Desde la carpeta del proyecto:

```bash
cd backend
.\mvnw.cmd spring-boot:run
```

En Linux/macOS:

```bash
./mvnw spring-boot:run
```

El servidor iniciará en:

```text
http://localhost:8080
```

### 3. Levantar el frontend (Angular)

En otra terminal, desde la carpeta `frontend/`:

```bash
cd frontend
npm install
npm start
```

Abre en tu navegador:

```text
http://localhost:4200
```

### 4. Exponer el webhook con ngrok (pruebas reales desde WhatsApp)

Con el backend corriendo en el puerto `8080`, ejecuta en otra terminal:

```bash
ngrok http 8080
```

Copia la URL HTTPS que te entregue ngrok, por ejemplo:

```text
https://xxxx.ngrok-free.app
```

Configúrala en **Meta for Developers → WhatsApp → Configuration → Webhook**:

- **Callback URL:** `https://xxxx.ngrok-free.app/api/webhook/whatsapp`
- **Verify Token:** el mismo valor de `WHATSAPP_VERIFY_TOKEN` (ej. `alerta_abancay_2026`).

Finalmente, suscríbete al campo `messages` y guarda los cambios.

---

## 🧪 Pruebas rápidas

### Verificar el estado del backend

```bash
curl http://localhost:8080/actuator/health
```

### Simular la llegada de un reporte por webhook de WhatsApp

```bash
curl -X POST http://localhost:8080/api/webhook/whatsapp \
  -H "Content-Type: application/json" \
  -d '{
    "telefono": "51987654321",
    "mensaje": "Persona en estado de ebriedad alterando el orden y haciendo bulla",
    "ubicacion": "Tamburco, Abancay"
  }'
```

### Listar reportes públicos del radar

```bash
curl http://localhost:8080/api/reportes/publicos
```

---

## 🤝 Flujo de trabajo y entrega (Git)

### Crear una rama por funcionalidad o módulo

```bash
git checkout -b feat/mi-funcionalidad
```

### Antes de hacer commit

Verifica que los siguientes archivos y carpetas estén incluidos en `.gitignore`:

```gitignore
.env
backend/target/
backend/uploads/
frontend/node_modules/
```

### Enviar cambios

```bash
git add .
git commit -m "feat: descripción de la funcionalidad"
git push origin feat/mi-funcionalidad
```

Abre un **Pull Request** hacia `main` para revisión de un compañero.

### Etiquetar la versión de entrega para SLAY HACKS 2026

```bash
git tag hackaton-envio
git push --tags
```

---

## 👨‍💻 Proyecto académico

**Alerta Ciudadana Abancay**  
Proyecto Final — AIS86 Arquitectura de Software  
Universidad Nacional Micaela Bastidas de Apurímac (UNAMBA)  
Hackatón SLAY HACKS 2026

---
