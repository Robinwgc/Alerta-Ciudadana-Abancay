# ADR-0002: Persistencia y contingencia de datos

**Estado:** reconstruido del código; pendiente de aprobación y validación del entorno.  
**Autor:** [PENDIENTE EVIDENCIA REAL] Responsable de la decisión.  
**Fecha:** [PENDIENTE EVIDENCIA REAL] Fecha de decisión original.

## Contexto

`Reporte`, `Usuario` y `WhatsAppMensajeProcesado` usan JPA; la configuración selecciona el controlador PostgreSQL y `ddl-auto: update`. Los archivos multimedia nuevos se escriben en `uploads` del backend. El README cita Supabase como ejemplo de PostgreSQL; no se ha verificado una instancia en funcionamiento.

## Opciones consideradas

| Opción | Ventajas | Limitaciones |
|---|---|---|
| PostgreSQL y archivos locales persistentes | JPA y consultas relacionales; implementación presente. | Requiere volumen, respaldos y restauración; no se demuestra que existan. |
| PostgreSQL y almacenamiento de objetos privado | Facilita desacoplar archivos del proceso. | Requiere implementar acceso, migración y políticas de almacenamiento. |
| Solo memoria | Pruebas sencillas. | Pérdida de datos al reiniciar y sin trazabilidad durable. |

## Decisión

El código utiliza PostgreSQL vía Spring Data/JPA y almacena medios nuevos en disco local. No hay evidencia de migraciones versionadas ni una cola durable de notificaciones. La configuración de producción y la versión de base efectiva son **[PENDIENTE EVIDENCIA REAL]**.

## Consecuencias

Se necesita un volumen persistente y respaldos comprobados; sin ellos un reemplazo de servidor puede perder archivos. `imagenUrl` almacena varias referencias separadas por `|`. El planificador de avisos mantiene tareas en memoria; un reinicio puede perderlas y un envío fallido no se reintenta automáticamente. El respaldo determinista de IA no sustituye la disponibilidad de la base.

## Evidencia

`backend/src/main/resources/application.yaml`; entidades en `backend/src/main/java/com/alerta/backend/entity/`; `WhatsAppMediaService`, `AlmacenamientoEvidenciaService`, `PlanificadorNotificacionesWhatsApp`, `NotificacionConsolidadaService`. **[PENDIENTE EVIDENCIA REAL]** respaldos, procedimiento de restauración y prueba real de contingencia.
