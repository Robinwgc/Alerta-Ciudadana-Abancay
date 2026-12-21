# Preparación de la entrega — SLAY HACKS 2026

Este documento es un borrador, no acredita inscripción ni envío. Verificar las [reglas oficiales](https://slayy-hacks.devpost.com/rules) y la [página del evento](https://slayy-hacks.devpost.com/) antes de presentar el proyecto. La página exige mayoría de edad en el país de residencia. El calendario visible indica el 25 de diciembre de 2026 a las 17:00 EST, mientras partes del texto indican el 7 de diciembre: confirmar con la organización y el docente antes de asumir una fecha.

## Texto en inglés para Devpost

**Project name:** Alerta Ciudadana Abancay

**Short description:** A citizen reporting prototype for Abancay, Peru, combining a web portal and WhatsApp with AI-assisted incident classification and public-map visualization.

**The problem:** People who witness an incident may need a simple way to describe it, share its location and find guidance on which organization could be relevant. A fragmented reporting experience can make that process harder. The need and impact have not yet been independently measured.

**Our solution:** Alerta Ciudadana Abancay lets people submit reports through a web form or WhatsApp. Reports can contain descriptions, locations and media, subject to the capabilities and limits of each channel. A public radar displays reports that are eligible for publication, and an administrator can review and update them. The application suggests a category, severity and relevant organization, and can send guidance through WhatsApp.

**AI implementation:** The backend integrates configurable AI services including Groq, Google Gemini and OpenRouter. Depending on configuration and availability, they can support text classification, image processing and audio transcription; deterministic rules provide a fallback. Providers, model availability and free-tier limits may vary. AI results can be wrong and should be reviewed by a person.

**Responsible use and limitations:** The application suggests organizations; it does not confirm that an institution received or acted on a report. It is a prototype and is not a substitute for contacting emergency services. Some categories are kept private by the application's rules. User content may be processed by external AI providers. Classification quality and costs require measured evaluation.

**Technology:** Angular and Leaflet; Java and Spring Boot; PostgreSQL hosted on Supabase; Meta WhatsApp Cloud API; AWS Lightsail and CloudWatch.

**Live demo:** https://3-148-209-253.sslip.io/radar — temporary address; availability depends on the running instance.

**Repository:** https://github.com/Robinwgc/Alerta-Ciudadana-Abancay — [PENDIENTE EVIDENCIA REAL] verificar acceso público y publicar los cambios necesarios antes de entregar.

**Team and contributions** (as described by the team):

- **Robin W. Guevara Contreras:** main development and integration of the backend, frontend, database and cloud deployment. Codex and other AI tools supported development and review.
- **Teresa Chipa Cardenas:** participation in the initial project idea and preparation of the academic presentation.
- **Escalante Benites Jean Sharry:** an initial frontend contribution, later reworked by Robin, and the demonstration video.

**Academic presentation:** [Google Slides](https://docs.google.com/presentation/d/1zc54eRzoLSem4qN6LxomCgxys9WHk2ZnwhmknyyvQkw/edit?usp=sharing). Its revision history and individual contributions have not been independently verified.

**Video:** [Alerta Ciudadana Abancay on YouTube](https://www.youtube.com/watch?v=sx_OsUQphmM). The link was accessible without signing in during its premiere; check the complete recording and its duration after the premiere.

**Evidence:** The developer confirmed that a WhatsApp test report appeared on the deployed website and that guidance arrived through WhatsApp. [Capturas de la interfaz, Lightsail y CloudWatch](evidencias/README.md). [PENDIENTE EVIDENCIA REAL] captura de esa conversación y enlace al envío oficial. Revisar autorización para compartir los datos visibles en las capturas.

## Guion para video de 2 a 4 minutos

Grabar con voz en inglés o subtítulos en inglés. Usar datos ficticios y mostrar solo lo que funcione durante la grabación.

1. **Problema y público (20–30 s):** “People in Abancay need accessible ways to report local incidents and find relevant guidance.”
2. **Formulario web (40–50 s):** crear un reporte de prueba, seleccionar ubicación en el mapa y mostrar su aparición si corresponde.
3. **WhatsApp (40–50 s):** mostrar `nuevo reporte`, una descripción y ubicación ficticias, `finalizar reporte` y la orientación recibida. Ocultar números y datos personales.
4. **Radar y revisión (30–40 s):** mostrar un reporte público y, si se puede ingresar de forma segura, su revisión administrativa. Evitar mostrar información sensible.
5. **IA y arquitectura (30–40 s):** explicar proveedores configurables, respaldo local, AWS y Supabase. Mostrar la fuente de clasificación solo si está comprobada en los registros; no afirmar que la IA respondió cuando se usó fallback.
6. **Límites y cierre (15–20 s):** “This prototype suggests guidance; it does not automatically notify emergency services. Human review remains important.”

## Lista de entrega

- [ ] Confirmar elegibilidad, inscripción y fecha con la organización; no se ha verificado que el equipo cumpla los requisitos.
- [ ] Verificar los derechos de los materiales incluidos y que todos los integrantes estén correctamente identificados en Devpost.
- [ ] Revisar que el repositorio público incluya la versión desplegada, licencia, instrucciones y ninguna credencial o archivo privado.
- [x] Capturar sistema, AWS Lightsail, panel CloudWatch y alarma. Revisar el contenido antes de publicar.
- [ ] Revisar el video completo, su duración y accesibilidad tras el estreno.
- [ ] Medir 20 casos de IA y una alternativa con las mismas entradas; registrar aciertos, latencias, costos y fallos en [ADR-0004](adr/ADR-0004-componente-ia.md).
- [ ] Completar nombres y evidencias del equipo, ADR, bitácora y C4; el curso solicita contribuciones, PR revisados y CODEOWNERS para equipos.
- [ ] Preparar y enviar el formulario de Devpost solo después de revisar su contenido y elegibilidad; conservar su enlace y etiquetar el commit realmente enviado como `hackaton-envio`.

El sitio oficial presenta discrepancias internas de fechas. Los criterios del curso y los publicados por el evento también difieren; confirmar ambos con sus respectivas fuentes.
