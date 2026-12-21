# 🚨 Alerta Ciudadana Abancay

Plataforma de recepción y clasificación de incidencias en **Abancay, Apurímac (Perú)**. Permite registrar reportes desde **WhatsApp** o **Web**, consultar los que sean públicos en un radar y gestionarlos desde un panel operativo.

**El sistema sugiere una entidad y puede enviar orientación al ciudadano, pero no envía una alerta ni confirma la atención por parte de las instituciones. Ante una emergencia, llama directamente a los servicios correspondientes.**

> **Proyecto Final — AIS86 Arquitectura de Software (UNAMBA · 2026-II)**  
> **Hackatón:** SLAY HACKS 2026

**Demo de prueba:** [Alerta Ciudadana Abancay](https://3-148-209-253.sslip.io/radar). La URL es temporal y depende de que la instancia esté en ejecución. [Video de presentación](https://www.youtube.com/watch?v=sx_OsUQphmM). El [panel de evidencias](docs/evidencias/README.md) reúne capturas y la evaluación exploratoria de IA.

---

## ✨ Funcionalidades principales

- **Radar público:** mapa con Leaflet y filtros de categoría, entidad sugerida y estado. Solo se muestran reportes públicos.
- **Reporte ciudadano:** envío desde la web o WhatsApp, con texto, ubicación y evidencias. WhatsApp agrupa mensajes recientes del mismo remitente; no puede distinguir sin ambigüedad todos los reportes consecutivos.
- **Ubicación en la web:** se puede escribir una referencia, usar la ubicación del dispositivo o elegir un punto en el mapa. Al seleccionar el mapa se reemplaza la ubicación escrita; luego se puede añadir una referencia.
- **Cierre de reportes por WhatsApp:** el botón de la web abre el chat con `nuevo reporte` preparado; la persona debe enviarlo antes de compartir los detalles. Envía exactamente `finalizar reporte` cuando termines o `nuevo reporte` antes de comenzar otro, incluso si lo iniciarás con audio o imagen. El sistema responde con una confirmación; la orientación del reporte se procesa por separado. Sin esos comandos, se conserva una ventana de agrupación de cinco minutos desde la creación del reporte y se aplican otras reglas para distinguir algunos casos; por ello, los comandos ayudan a evitar mezclas, pero no sustituyen el envío oportuno de los datos de una misma incidencia.
- **Revisión humana:** el administrador puede corregir categoría, severidad y entidad desde «Gestionar reporte». La corrección no envía una notificación a la institución ni reenvía automáticamente la orientación anterior.
- **Clasificación y orientación:** Groq, Gemini y OpenRouter se intentan según la configuración y el contenido disponible; si no responden se usan reglas locales. Se sugiere una categoría, severidad y entidad, pero las reglas y las IA pueden equivocarse. El puntaje es un indicador automático, no una verificación de veracidad.
- **Estados:** `PENDIENTE`, `CLASIFICADO`, `EN_REVISION`, `RESUELTO` y `DESCARTADO`; `DERIVADO` se conserva para registros anteriores, sin implicar que se haya contactado a una institución.
- **Consola Operativa:** acceso institucional, bandeja paginada y gestión de reportes. La vista **Control Central** utiliza datos de demostración y no representa métricas operativas reales.

---

## 🏗️ Arquitectura general

El sistema sigue un estilo de **monolito modular en capas** en el backend, desacoplado de un cliente SPA en Angular y respaldado por servicios gestionados en la nube.

En el backend, `controller` recibe y responde solicitudes HTTP; `service` organiza los casos de uso y las integraciones; `repository` accede a la base de datos; `entity` representa los datos persistidos; `dto` define los datos intercambiados por la API y `mapper` transforma entidades en respuestas. El almacenamiento de evidencias web se encuentra en `AlmacenamientoEvidenciaService`. Algunas clases de servicio aún reúnen varias responsabilidades y pueden separarse gradualmente con pruebas. En el frontend, los filtros del radar tienen un componente y una función de filtrado propios.

La agrupación temporal de avisos de WhatsApp se administra en `PlanificadorNotificacionesWhatsApp`; la reserva y el envío corresponden a `NotificacionConsolidadaService`. El planificador sigue siendo en memoria y no recupera tareas pendientes tras un reinicio.

Las reglas para combinar descripciones y evidencias y normalizar contactos están en `AgrupacionWhatsApp`; la creación y actualización transaccional del reporte permanece en `ReporteService`.

```text
[Ciudadano / WhatsApp] ──► Meta WhatsApp Cloud API (ngrok / AWS) ──┐
                                                                  │
                                                                  ├──► [Backend Spring Boot] ──► [PostgreSQL / Supabase]
                                                                  │              │
[Ciudadano / Operador] ──► [Frontend Angular + Leaflet] ──────────┘              │
                                                                                 ├──► [Groq / Gemini / OpenRouter] (IA)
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
- Node.js compatible con Angular 21: `^20.19.0`, `^22.12.0` o `>=24.0.0`, y npm.
- Git.
- ngrok (opcional, solo si vas a recibir webhooks reales de Meta WhatsApp en tu PC local).

### Cuentas y credenciales de servicios externos

- **PostgreSQL:** base de datos accesible, por ejemplo mediante Supabase.
- **AWS (requisito del curso):** cuenta o entorno para desplegar al menos un componente propio y configurar métricas y alarmas en CloudWatch.
- **Groq y OpenRouter:** opcionales; sus claves habilitan los proveedores configurados. Comprueba el plan gratuito y sus cuotas.
- **Google AI Studio — Gemini API:** respaldo opcional; los proveedores pueden fallar o alcanzar su cuota.
- **Meta for Developers — WhatsApp Cloud API:** necesario para probar mensajes reales desde WhatsApp.

El despliegue de demostración usa contenedores en AWS Lightsail, Supabase para PostgreSQL y CloudWatch para peticiones, errores 5xx y tiempos de respuesta. La alarma configurada no tiene canal de notificación. Los archivos multimedia se conservan en un volumen local de la instancia y necesitan respaldos externos. Consulta el [ADR de infraestructura](docs/adr/ADR-0003-arquitectura-infraestructura-aws.md).

---

## 🔑 Cómo obtener las cuentas y credenciales

### 1. Supabase (base de datos PostgreSQL)

1. Crea un proyecto en [Supabase](https://supabase.com/).
2. En **Project Settings → Database**, copia los datos de conexión JDBC:
   - `SPRING_DATASOURCE_URL`
   - `SPRING_DATASOURCE_USERNAME`
   - `SPRING_DATASOURCE_PASSWORD`
3. Las evidencias nuevas se guardan en `backend/uploads`; configura un volumen persistente para despliegues. Si ya usas un bucket público, sus archivos anteriores permanecen públicos hasta que se migren y se cambie su política.

### 2. Proveedores de IA

1. Crea claves en [Groq](https://console.groq.com/) y [OpenRouter](https://openrouter.ai/), y colócalas en `GROQ_API_KEY` y `OPENROUTER_API_KEY` del `.env` local.
2. Opcionalmente, crea una clave en [Google AI Studio](https://aistudio.google.com/) y configúrala en `GEMINI_API_KEY`. Comprueba que el modelo configurado esté disponible en tu cuenta.
3. Groq intenta transcribir los audios locales y clasificar texto e imágenes; luego pueden intentarse Gemini y OpenRouter para texto. Si un audio no se pudo analizar, el reporte puede quedar pendiente de revisión. El respaldo local clasifica el texto disponible, pero no transcribe audio por sí solo.
4. Las cuotas y modelos cambian; consulta las consolas de los proveedores. No actives DeepSeek si no quieres usar su API de pago.

### 3. Meta for Developers (mensajes reales desde WhatsApp)

1. Entra a [Meta for Developers](https://developers.facebook.com/) y crea o abre una aplicación con el producto WhatsApp.
2. En **WhatsApp → API Setup**, genera o copia:
   - `WHATSAPP_ACCESS_TOKEN`
   - `WHATSAPP_PHONE_NUMBER_ID`
3. Define un `WHATSAPP_VERIFY_TOKEN` propio. El token temporal de Meta puede caducar; uno de usuario del sistema requiere permisos efectivos sobre la cuenta y puede ser revocado. La configuración de larga duración debe probarse antes de depender de ella.

---

## 🔐 Configuración de variables de entorno

Crea un archivo `.env` en la raíz del proyecto tomando como referencia `.env.example`.
Los contactos de emergencia utilizados se revisaron en la [Municipalidad de Abancay](https://www.gob.pe/institucion/muniabancay/contacto-y-numeros-de-emergencias),
el [directorio regional de contingencias de Apurímac](https://cdn.www.gob.pe/uploads/document/file/6851169/5926285-plan-de-contingencias-2024-apurimac.pdf)
y la [red de servicios para violencia del MIMP](https://www.gob.pe/51970-red-de-servicios). Se deben volver a verificar periódicamente.
El sistema solo sugiere entidades; no les envía avisos automáticamente. Los reportes identificados como violencia se excluyen del radar. Las evidencias nuevas se sirven solo si pertenecen a un reporte público visible o mediante un enlace temporal para el operador autorizado. Los archivos anteriores en un bucket público de Supabase siguen siendo públicos hasta que se migren y se cambie la política del bucket. El almacenamiento local necesita un volumen persistente y copias de seguridad.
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

GROQ_API_KEY=tu_clave_groq
GROQ_MODEL=qwen/qwen3.8-27b
GROQ_AUDIO_MODEL=whisper-large-v3-turbo
OPENROUTER_API_KEY=tu_clave_openrouter
OPENROUTER_MODEL=openrouter/free
IA_TIMEOUT_MS=20000

GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.8-flash
GEMINI_TIMEOUT_MS=30000
DEEPSEEK_ENABLED=false
DEEPSEEK_API_KEY=
DEEPSEEK_MODEL=deepseek-flash
DEEPSEEK_TIMEOUT_MS=15000

ADMIN_INITIAL_EMAIL=
ADMIN_INITIAL_PASSWORD=
APP_PUBLIC_BASE_URL=http://localhost:8080

WHATSAPP_VERIFY_TOKEN=alerta_abancay_2026
WHATSAPP_ACCESS_TOKEN=tu_token_de_meta_whatsapp
WHATSAPP_PHONE_NUMBER_ID=tu_phone_number_id_de_meta

```

> **Nota para tu entorno / IDE:** Si al ejecutar `spring-boot:run` las variables del `.env` no se cargan automáticamente en tu shell, expórtalas en la terminal antes de arrancar o configúralas en las variables de entorno de tu IDE.

---

## 🚀 Cómo ejecutar el proyecto en local

### Acceso administrativo y respaldo de IA

- La pantalla de acceso ya no completa credenciales. Una cuenta existente conserva su contraseña hasta que la cambies en **Mi cuenta**; se solicita la contraseña actual y se cierran las sesiones al cambiarla. Si necesitas consultar la contraseña inicial de la versión anterior, revisa localmente el historial de Git del archivo `backend/src/main/java/com/alerta/backend/config/DataInitializerConfig.java`; evita compartir su contenido. Cambia también las contraseñas de las demás cuentas de demostración que existan en tu base de datos.
- Para una instalación nueva, define `ADMIN_INITIAL_EMAIL` y `ADMIN_INITIAL_PASSWORD` en el entorno del backend antes del arranque. La contraseña debe tener entre 12 y 128 caracteres. Solo crea la cuenta si ese correo aún no existe; estas variables no restablecen cuentas existentes. Retíralas del entorno cuando ya no las necesites.
- DeepSeek está desactivado por defecto. Solo se intenta si `DEEPSEEK_ENABLED=true` y existe una clave; puede generar cargos. Recibe texto y ubicación, incluidas transcripciones disponibles, pero no analiza directamente imágenes ni audio.

### 1. Clonar el repositorio

```bash
git clone https://github.com/<TU_USUARIO>/Alerta-Ciudadana-Abancay.git
cd Alerta-Ciudadana-Abancay
```

### 2. Levantar el backend (Spring Boot)

Desde la carpeta del proyecto:

En PowerShell, desde la raíz del proyecto, carga el `.env` en la sesión y arranca el backend:

```powershell
cd backend
Get-Content ..\.env | ForEach-Object {
    if ($_ -match '^\s*([^#][^=]+?)\s*=\s*(.*)\s*$') {
        [Environment]::SetEnvironmentVariable($matches[1].Trim(), $matches[2].Trim().Trim('"').Trim("'"), 'Process')
    }
}
.\mvnw.cmd spring-boot:run
```

En Linux/macOS, primero exporta las variables necesarias en la terminal y después ejecuta desde `backend/`:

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
