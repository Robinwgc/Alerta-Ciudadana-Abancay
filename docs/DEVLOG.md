# DEVLOG — Alerta Ciudadana Abancay

Documento reconstruido a partir de la rama `main`, commit base `89d0a7e96dcb249c21e7f7e3d765740f094758ba`. Las decisiones se documentan retrospectivamente: el historial no demuestra por sí solo qué alternativas se discutieron, quién decidió cada una ni qué errores ocurrieron. Las fechas de Git son fechas de commit, no necesariamente las de trabajo o entrega.

## A. Ficha

**Problema y usuarios.** Se plantea facilitar a ciudadanos de Abancay, Apurímac el registro de incidencias y la consulta de orientación sobre posibles entidades competentes. El sistema ofrece reportes web y por WhatsApp, radar público y panel operativo. No se aporta en el repositorio una medición independiente de necesidad o impacto. El sistema **sugiere** una entidad: no consta envío ni recepción institucional.

**Integrantes y aportes**, según lo informado por Robin: Robin W. Guevara Contreras realizó el desarrollo y la integración principales; Teresa Chipa Cardenas participó en la idea inicial y preparó la presentación académica; Escalante Benites Jean Sharry intentó mejorar el frontend, que Robin rehízo posteriormente, y preparó el [video de presentación](https://www.youtube.com/watch?v=sx_OsUQphmM). La [presentación académica](https://docs.google.com/presentation/d/1zc54eRzoLSem4qN6LxomCgxys9WHk2ZnwhmknyyvQkw/edit?usp=sharing) es material de apoyo; no se ha verificado su historial de ediciones.

**Hackatón y alcance del curso.** El README identifica SLAY HACKS 2026 como contexto. La selección del evento por el equipo y el envío efectivo no se demuestran con el código: **[PENDIENTE EVIDENCIA REAL]** motivo confirmado por el equipo y enlace al envío. Los criterios y ponderaciones de la consigna se tratan como requisitos proporcionados, no como una verificación independiente de Devpost.

| Criterio indicado | Aporte que se puede mostrar | Evidencia que falta |
|---|---|---|
| Innovación y creatividad (30) | Canal web/WhatsApp y orientación multicanal. | **[PENDIENTE EVIDENCIA REAL]** comparación con alternativas y validación con usuarios. |
| Ejecución técnica y complejidad (30) | Spring, Angular, persistencia, IA y respaldo; ver C4 y código. | **[PENDIENTE EVIDENCIA REAL]** pruebas integrales, despliegue y mediciones. |
| Diseño y UX (20) | Radar, formulario con mapa y panel; código en `frontend/src/app/components/`. | **[PENDIENTE EVIDENCIA REAL]** capturas reales y evaluación con usuarios. |
| Presentación e impacto (20) | Problema, arquitectura y uso previsto documentados; video publicado. | **[PENDIENTE EVIDENCIA REAL]** envío e impacto medido. |
| Uso responsable de IA | Reglas locales y tratamiento privado de categorías sensibles en `PrivacidadReporte` y `ReglasEmergencia`. | **[PENDIENTE EVIDENCIA REAL]** evaluación de errores, privacidad y supervisión. |

**Escenarios de calidad propuestos; no son resultados ni objetivos ya acordados:**

1. *Concurrencia:* con 10 solicitudes simultáneas de prueba, comprobar que cada ID de mensaje se procese como máximo una vez; registrar duplicados y transacciones. **[PENDIENTE EVIDENCIA REAL]** resultados y entorno.
2. *Latencia:* para 20 escenarios sintéticos, medir desde recepción hasta clasificación, separando servicios externos; informar p50, p95 y errores. **[PENDIENTE EVIDENCIA REAL]** tiempos reales y umbrales aprobados.
3. *Disponibilidad:* medir durante un intervalo definido la proporción de verificaciones exitosas del endpoint de salud. **[PENDIENTE EVIDENCIA REAL]** intervalo, resultados y objetivo acordado.

## B. Bitácora

Entradas reconstruidas agrupando commits por semana. «Qué salió mal» se señala como desconocido si Git no lo documenta; las decisiones enlazadas representan el estado actual reconstruido, no actas contemporáneas.

### Semana 23–29 de noviembre de 2026

- **Fecha/autores:** 28–29 de noviembre; Robinwgc, según metadatos Git.
- **¿Qué intentamos?** Iniciar el proyecto y registrar estructura backend/frontend y primeras mejoras de radar y panel.
- **¿Qué salió mal?** **[PENDIENTE EVIDENCIA REAL]** incidencias o bloqueos no constatables mediante los mensajes de commit.
- **¿Qué decidimos?** La arquitectura actual se describe retrospectivamente en [ADR-0001](adr/ADR-0001-estilo-arquitectonico.md).
- **Evidencia:** commits `7a5fad0`, `8e44c71`, `788a86d`, `d9ab3bd`; existen mensajes repetidos y no se presume trabajo independiente por cada uno.

### Semana 30 de noviembre–6 de diciembre de 2026

- **Fecha/autores:** 30 de noviembre y 2–5 de diciembre; Robinwgc, según Git.
- **¿Qué intentamos?** Orientación por WhatsApp, GPS, multimedia y evidencias, según los mensajes de commit.
- **¿Qué salió mal?** **[PENDIENTE EVIDENCIA REAL]** registrar problemas efectivamente documentados y su fuente.
- **¿Qué decidimos?** Persistencia y contingencias actuales: [ADR-0002](adr/ADR-0002-estrategia-datos.md).
- **Evidencia:** `80c1bca`, `8ab772e`, `7606656`, `1aa6cae`, `ecf4240`.

### Semana 7–13 de diciembre de 2026

- **Fecha/autores:** 7 de diciembre, Jean Sharry; 11–12 de diciembre, Robinwgc, según Git.
- **¿Qué intentamos?** Actualización de frontend y después idempotencia de WhatsApp, orquestación de IA, reglas de emergencia y acceso a evidencias.
- **¿Qué salió mal?** **[PENDIENTE EVIDENCIA REAL]** fallo concreto y fecha comprobables; los mensajes describen mejoras, no su causa.
- **¿Qué decidimos?** La integración de IA y sus límites actuales se describen en [ADR-0004](adr/ADR-0004-componente-ia.md).
- **Evidencia:** `0b7a694`, `7af378e`, `fdc202d`, `4f02b14`.

### Semana 14–20 de diciembre de 2026

- **Fecha/autor:** 16 de diciembre; Robinwgc, según Git.
- **¿Qué intentamos?** Consolidar cambios, ajustar estilos y fusionar trabajo en `main`.
- **¿Qué salió mal?** **[PENDIENTE EVIDENCIA REAL]** documentar el incidente de fusión con registro o testimonio verificable; el commit de fusión por sí solo no acredita sus detalles.
- **¿Qué decidimos?** El estado de arquitectura e infraestructura se recoge en [ADR-0003](adr/ADR-0003-arquitectura-infraestructura-aws.md).
- **Evidencia:** `0030a09`, `4fbb95d`, `e97e9c2`, `89d0a7e`.

## C. Cierre

- **C4 del despliegue de prueba:** [Contexto y contenedores](c4-contexto-contenedores.md). Las [capturas](evidencias/README.md) muestran la instancia y el panel de CloudWatch; el usuario confirmó un reporte de prueba por WhatsApp con respuesta de orientación.
- **Cambios respecto al plan inicial:** **[PENDIENTE EVIDENCIA REAL]** adjuntar plan inicial y comparación; los commits muestran evolución, no el plan completo.
- **Créditos y costos AWS/IA:** **[PENDIENTE EVIDENCIA REAL]** consumo, periodo, moneda, fuente y capturas; no se ha realizado medición.
- **Qué haríamos distinto — propuesta retrospectiva:** fijar criterios medibles, esquema de migración, seguridad del webhook y pruebas controladas desde el inicio. Es una recomendación, no un hecho histórico.
- **Uso real de IA durante el desarrollo:** **[PENDIENTE EVIDENCIA REAL]** que el equipo identifique herramientas, tareas, revisión humana y evidencias concretas; el uso de IA en la aplicación no demuestra cómo se desarrolló.
- **Entrega:** la [URL de prueba](https://3-148-209-253.sslip.io/radar), las capturas de AWS y CloudWatch y el [video](https://www.youtube.com/watch?v=sx_OsUQphmM) están disponibles. **[PENDIENTE EVIDENCIA REAL]** enlace Devpost. El tag local `hackaton-envio` no se encontró al revisar; comprobar también el repositorio remoto.
