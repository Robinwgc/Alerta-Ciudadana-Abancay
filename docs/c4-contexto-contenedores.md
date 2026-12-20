# C4: contexto y contenedores de Alerta Ciudadana Abancay

Estado lógico reconstruido de `main` en el commit `89d0a7e`. Los diagramas describen componentes presentes o integraciones invocadas en código; las conexiones reales, URL públicas y despliegue son **[PENDIENTE EVIDENCIA REAL]**. Las instituciones se representan como destinatarias de orientación humana, no como sistemas integrados.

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
    AWS[AWS y CloudWatch: destino propuesto] -.->|Ubicación y métricas pendientes de evidencia| B
```

`uploads` es almacenamiento local, no un servicio AWS demostrado. La rama contiene interfaz alternativa con datos de demostración en `frontend/src/app/features/`; el inicio real se determina en `frontend/src/app/app.ts` y la integración por `frontend/src/app/services/alerta.service.ts`. La configuración de producción, base real, disponibilidad y enlace público requieren pruebas.

**Evidencia:** `backend/src/main/java/com/alerta/backend/controller/`, `service/`, `repository/`, `entity/`; `frontend/src/app/`; `backend/src/main/resources/application.yaml`; `README.md`. Véanse [ADR-0001](adr/ADR-0001-estilo-arquitectonico.md), [ADR-0002](adr/ADR-0002-estrategia-datos.md), [ADR-0003](adr/ADR-0003-arquitectura-infraestructura-aws.md) y [ADR-0004](adr/ADR-0004-componente-ia.md).
