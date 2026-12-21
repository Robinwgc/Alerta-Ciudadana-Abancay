# ADR-0003: Arquitectura de aplicación e infraestructura AWS

**Estado:** despliegue inicial y observabilidad implementados; pruebas adicionales pendientes.
**Autor:** [PENDIENTE EVIDENCIA REAL] Responsable de la decisión.  
**Fecha:** [PENDIENTE EVIDENCIA REAL] Fecha y aprobación original.

## Contexto

La arquitectura lógica define frontend Angular, backend Spring, PostgreSQL y servicios externos. El requisito del curso exige un componente propio en AWS y observabilidad en CloudWatch. La aplicación usa PostgreSQL alojado en Supabase y necesita almacenar archivos multimedia de forma persistente.

## Opciones consideradas

| Opción | Beneficio | Costo de migración / riesgo |
|---|---|---|
| EC2 o Lightsail | Puede alojar el backend actual con cambios limitados de empaquetado. | Administración de servidor, TLS, secretos, backups y volumen; esfuerzo/costo **[PENDIENTE EVIDENCIA REAL]**. |
| ECS | Despliegue basado en contenedores y posibilidad de escalar. | Imagen, registro, red, almacenamiento, salud y operación; esfuerzo/costo **[PENDIENTE EVIDENCIA REAL]**. |
| Lambda + API Gateway | Modelo basado en funciones. | Adaptar Spring, arranque, límites de ejecución, archivos y notificaciones; esfuerzo/costo **[PENDIENTE EVIDENCIA REAL]**. |

## Decisión

Se desplegaron frontend y backend como contenedores en una instancia Lightsail Ubuntu de 2 GB en `us-east-2a`. Caddy sirve el frontend y encamina `/api` y `/uploads` al backend mediante HTTPS; PostgreSQL permanece en Supabase. El volumen Docker `evidencias` conserva nuevas cargas al recrear los contenedores, siempre que no se elimine el volumen o la instancia. El nombre temporal de demostración es `3-148-209-253.sslip.io`.

## Consecuencias

El backend valida la firma de las notificaciones de Meta cuando se configura en el servidor; los archivos están en un volumen local de la instancia, que requiere copias de seguridad independientes. La dirección depende de la IP pública y del servicio DNS temporal. El plan de instancia seleccionado tiene un precio publicado de USD 12 al mes, sujeto a créditos y posibles consumos adicionales. CloudWatch recibe registros HTTP con campos de solicitud y cabeceras eliminados; los filtros generan peticiones, errores 5xx y duración. Existe una alarma de errores de servidor sin canal de notificación. **[PENDIENTE EVIDENCIA REAL]** Prueba de activación de la alarma, costos reales y respaldos. Control Central muestra datos de demostración, no métricas reales.

## Evidencia

`deploy/compose.yaml`; `deploy/Caddyfile`; `backend/src/main/resources/application.yaml`; [C4](../c4-contexto-contenedores.md); [capturas](../evidencias/README.md). El 20/12/2026 se comprobó HTTP 200 del frontend y de `/api/reportes/publicos`, HTTP 403 para un POST sin firma al webhook, el panel `AlertaAbancay-AIS86`, las tres métricas y la alarma `alerta-abancay-errores-5xx` en estado OK. El usuario confirmó la recepción de un reporte y su orientación por WhatsApp. **[PENDIENTE EVIDENCIA REAL]** Prueba de activación de la alarma, costos efectivos y autor.
