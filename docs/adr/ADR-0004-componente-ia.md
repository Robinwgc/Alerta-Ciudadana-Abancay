# ADR-0004: Clasificación y orientación asistidas por IA

**Estado:** reconstruido del código; validación experimental pendiente.  
**Autor:** [PENDIENTE EVIDENCIA REAL] Responsable de la decisión.  
**Fecha:** [PENDIENTE EVIDENCIA REAL] Fecha de decisión original.

## Contexto

Los reportes pueden incluir texto, ubicación, imágenes y audio. El sistema propone categoría, prioridad y entidad; no consta derivación institucional efectiva. El backend incorpora llamadas externas y reglas locales. Los identificadores configurados son valores por defecto y pueden variar; su disponibilidad y plan efectivo no se han verificado.

## Opciones consideradas

| Opción | Beneficio | Limitación |
|---|---|---|
| Proveedores de IA con reglas locales | Puede interpretar más expresiones y parte del contenido multimedia; admite respaldo. | Errores, latencia, disponibilidad, privacidad y costos variables. |
| Reglas deterministas exclusivamente | Funcionamiento local y trazabilidad de patrones. | Menor cobertura de expresiones, ambigüedad y multimedia. |
| Clasificación exclusivamente humana | Juicio contextual y supervisión directa. | Requiere personal y capacidad operativa no demostrada. |

## Decisión

La implementación intenta Groq, Gemini y respaldo OpenRouter/DeepSeek conforme a configuración, datos y control de flujo; también aplica reglas deterministas. La configuración declara por defecto `qwen/qwen3.8-27b`, `whisper-large-v3-turbo`, `gemini-3.8-flash`, `openrouter/free` y `deepseek-flash`; **no se comprobó** que sean modelos disponibles o usados en una ejecución concreta. DeepSeek está desactivado por defecto. El código no demuestra análisis de video. La IA no realiza llamadas ni envíos a instituciones; el usuario y operadores requieren orientación y revisión humanas.

## Consecuencias

El respaldo no garantiza exactitud. Los errores o datos insuficientes pueden generar `POR_REVISAR`. Se controla el formato y se aplican reglas de emergencia; datos y evidencias pueden enviarse a terceros, por lo que se requieren privacidad, minimización, autorización y pruebas. El puntaje no es verificación de veracidad. La fuente de clasificación aparece en logs, pero no se identificó persistencia histórica suficiente para una evaluación completa.

## Evidencia

`ClasificacionService.java`, `ProveedoresIaService.java`, `DeepSeekService.java`, `ReglasEmergencia.java`, `PrivacidadReporte.java`, `application.yaml`; pruebas en `backend/src/test/java/com/alerta/backend/service/`. **[PENDIENTE EVIDENCIA REAL]** versión efectiva de modelo, validación de costos, autorización de datos y ejecución comparativa.

### Matriz preparada para 20 casos

No se han ejecutado estos casos para este documento. Definir primero una etiqueta de referencia y aplicar el mismo conjunto a IA y reglas locales. Registrar tiempos con el mismo método, costo atribuible y errores; no contabilizar una respuesta inválida como acierto.

| Caso | Entrada y etiqueta de referencia | Resultado IA | Resultado sin IA | Acierto IA / sin IA | Latencia IA / sin IA | Costo y evidencia |
|---|---|---|---|---|---|---|
| 01 | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] |
| 02 | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] |
| 03 | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] |
| 04 | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] |
| 05 | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] |
| 06 | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] |
| 07 | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] |
| 08 | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] |
| 09 | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] |
| 10 | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] |
| 11 | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] |
| 12 | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] |
| 13 | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] |
| 14 | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] |
| 15 | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] |
| 16 | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] |
| 17 | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] |
| 18 | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] |
| 19 | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] |
| 20 | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] | [PENDIENTE EVIDENCIA REAL] |

La tabla contiene 20 filas pendientes; se requieren resultados individuales antes de presentar R4. Calcular aciertos, proporciones y comparación solo a partir de esos registros. Documentar configuración, fecha, corpus, condiciones, unidad y fallos. **[PENDIENTE EVIDENCIA REAL]** resultados, latencias, costos y soporte reproducible.
