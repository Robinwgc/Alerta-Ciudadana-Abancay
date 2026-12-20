# ADR-0003: Arquitectura de aplicación e infraestructura AWS

**Estado:** arquitectura actual identificada; despliegue AWS pendiente de evidencia.  
**Autor:** [PENDIENTE EVIDENCIA REAL] Responsable de la decisión.  
**Fecha:** [PENDIENTE EVIDENCIA REAL] Fecha y aprobación original.

## Contexto

La arquitectura lógica define frontend Angular, backend Spring, PostgreSQL y servicios externos. El requisito del curso exige un componente propio en AWS y observabilidad en CloudWatch. El README presenta AWS como objetivo, pero no se ha encontrado en lo revisado una URL, infraestructura verificable ni captura que demuestre despliegue efectivo.

## Opciones consideradas

| Opción | Beneficio | Costo de migración / riesgo |
|---|---|---|
| EC2 o Lightsail | Puede alojar el backend actual con cambios limitados de empaquetado. | Administración de servidor, TLS, secretos, backups y volumen; esfuerzo/costo **[PENDIENTE EVIDENCIA REAL]**. |
| ECS | Despliegue basado en contenedores y posibilidad de escalar. | Imagen, registro, red, almacenamiento, salud y operación; esfuerzo/costo **[PENDIENTE EVIDENCIA REAL]**. |
| Lambda + API Gateway | Modelo basado en funciones. | Adaptar Spring, arranque, límites de ejecución, archivos y notificaciones; esfuerzo/costo **[PENDIENTE EVIDENCIA REAL]**. |

## Decisión

La única decisión demostrable es la separación lógica de SPA, backend y PostgreSQL; la ubicación física efectiva de cada componente es **[PENDIENTE EVIDENCIA REAL]**. Elegir un servicio AWS, desplegarlo y verificar CloudWatch son tareas pendientes; no se atribuye una selección histórica sin fuente.

## Consecuencias

Para cualquier despliegue se requieren endpoint HTTPS, configuración del webhook, gestión de secretos, base accesible, archivos persistentes y observabilidad. El cliente tiene una dirección local configurada en `frontend/src/app/services/alerta.service.ts`; debe adaptarse para un acceso remoto. Antes de exponer el webhook debe validarse su firma y restringirse la descarga de medios. No hay evidencia de alarma, SLO ni costos.

## Evidencia

`README.md`; `backend/src/main/resources/application.yaml`; `frontend/src/app/services/alerta.service.ts`; [C4](../c4-contexto-contenedores.md). **[PENDIENTE EVIDENCIA REAL]** URL, servicio y región AWS, capturas de peticiones/errores/latencia, configuración y prueba de alarma, costos y autor.
