# ADR-0001: Estilo arquitectónico del sistema

**Estado:** reconstruido del código actual; pendiente de ratificación académica.  
**Autor:** [PENDIENTE EVIDENCIA REAL] Responsable de la decisión; los autores de commits no prueban autoría de este ADR.  
**Fecha:** [PENDIENTE EVIDENCIA REAL] Fecha original de decisión; documento basado en el commit `89d0a7e`.

## Contexto

Se requieren recepción multicanal, clasificación y consulta. En el repositorio existe un backend Spring Boot organizado por controladores, servicios, repositorios y entidades, y una SPA Angular separada. La integración con Meta y proveedores de IA utiliza servicios externos.

## Opciones consideradas

Las opciones son reconstrucción analítica; no se evidencia que el equipo las evaluara históricamente.

| Opción | Beneficio | Costo o limitación |
|---|---|---|
| Monolito modular con SPA separada | Desarrollo y despliegue backend sencillos; transacciones próximas. | Acoplamiento y escala compartida; servicios extensos. |
| Servicios separados | Despliegue y escala independientes. | Mayor operación, red, consistencia y observabilidad. |
| Serverless por función | Escala y pago según uso potencial. | Adaptación del ciclo de vida, persistencia y coordinación; costos por medir. |

## Decisión

El código auditado implementa un **monolito modular en capas** para backend y una SPA separada. No se afirma que sea una decisión original documentada ni un sistema de microservicios.

## Consecuencias

Menos componentes propios para operar, pero el procesamiento de IA, webhook y gestión comparten proceso y recursos. `ReporteService` y `ClasificacionService` concentran responsabilidades; su escalabilidad y disponibilidad no se han medido. La incorporación posterior de colas o servicios exige revisar transacciones y contratos.

## Evidencia

`backend/src/main/java/com/alerta/backend/{controller,service,repository,entity,dto,mapper}`; `frontend/src/app/`; `backend/pom.xml`; commits `788a86d` y `89d0a7e`; [C4](../c4-contexto-contenedores.md). **[PENDIENTE EVIDENCIA REAL]** responsable y aprobación del ADR.
