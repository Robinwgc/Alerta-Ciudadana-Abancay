# C4: contexto y contenedores de Alerta Ciudadana Abancay

Estado actualizado con el despliegue de prueba en AWS Lightsail. La aplicación responde en [la URL temporal](https://3-148-209-253.sslip.io/radar); el usuario confirmó una prueba de reporte y orientación por WhatsApp. **[PENDIENTE EVIDENCIA REAL]** capturas y validación independiente de disponibilidad. Las instituciones se representan como destinatarias de contacto humano, no como sistemas integrados.

## Nivel 1: contexto

```mermaid
flowchart LR
    C[Ciudadano] -->|Reporta por web y consulta radar| S[Alerta Ciudadana Abancay]
    C -->|Envía mensajes| W[WhatsApp / Meta]
    W -->|Eventos webhook| S
    S -->|Intenta enviar orientación| W
    A[Administrador u operador autorizado] -->|Consulta y gestiona| S
    S -->|Clasificación o transcripción si están configurados| IA[Groq / Gemini / OpenRouter / DeepSeek]
    S -->|Teselas y consultas geográficas desde el navegador| G[OpenStreetMap / Nominatim]
    C -.->|Contacto directo fuera del sistema| I[Entidades competentes]
```

## Nivel 2: contenedores

```mermaid
flowchart LR
    C[Ciudadano] --> F[Frontend SPA: Angular / Leaflet]
    O[Operador] --> F
    F -->|HTTP API: reportes y autenticación| B[Backend: Java / Spring Boot]
    M[Meta WhatsApp Cloud API] -->|Webhook HTTP| B
    B -->|Mensajes y descarga de medios| M
    B -->|JPA / JDBC| D[(PostgreSQL)]
    B -->|Lee y escribe| U[(Archivos locales: uploads)]
    B -->|HTTP según configuración| IA[Proveedores de IA]
    F -->|Teselas y geocodificación| GEO[OpenStreetMap / Nominatim]
    subgraph AWS[Instancia AWS Lightsail: contenedores]
      P[Caddy: HTTPS y proxy]
      F
      B
      U
      A[Agente CloudWatch]
    end
    C -->|HTTPS| P
    P --> F
    P -->|API y evidencias| B
    P -->|Registros técnicos| A
    A --> CW[Amazon CloudWatch: métricas y alarma]
```

`uploads` reside en un volumen local de Docker en la instancia; no equivale a un respaldo externo y no sobrevive a la eliminación de la instancia. PostgreSQL está alojado en Supabase, fuera de Lightsail. La interfaz de Control Central contiene datos de demostración identificados como tales. La alarma no tiene canal de notificación configurado y su activación no se ha probado. Las capturas y una evaluación de disponibilidad sostenida permanecen **[PENDIENTE EVIDENCIA REAL]**.

**Evidencia:** `backend/src/main/java/com/alerta/backend/controller/`, `service/`, `repository/`, `entity/`; `frontend/src/app/`; `backend/src/main/resources/application.yaml`; `README.md`. Véanse [ADR-0001](adr/ADR-0001-estilo-arquitectonico.md), [ADR-0002](adr/ADR-0002-estrategia-datos.md), [ADR-0003](adr/ADR-0003-arquitectura-infraestructura-aws.md) y [ADR-0004](adr/ADR-0004-componente-ia.md).
