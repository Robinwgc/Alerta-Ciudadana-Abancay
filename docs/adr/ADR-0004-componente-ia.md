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

### Medición exploratoria del 20 de diciembre de 2026

Se ejecutó una comparación de 20 textos sintéticos, sin crear reportes en la base de datos: [resultados y metodología](../evidencias/evaluacion-ia.md). Groq respondió en los primeros 10 casos; luego devolvió límite de solicitudes y el sistema usó respaldo local. En esos diez casos el resultado de Groq **junto con las reglas de emergencia** coincidió con las etiquetas propuestas de categoría y entidad. No se puede atribuir ese resultado exclusivamente al modelo: las reglas también modifican su salida. Las reglas locales coincidieron en 19 de 20 casos; el texto «Un vehiculo choco contra un poste» se clasificó como servicios públicos en vez de accidente. Las etiquetas son propuestas, no están validadas por especialistas, y el conjunto es pequeño y deliberadamente simple.

En una [segunda ejecución espaciada](../evidencias/evaluacion-ia-espaciada.md), Groq respondió en los 20 casos y la combinación Groq más reglas coincidió en categoría y entidad con las 20 etiquetas propuestas; las reglas locales coincidieron en 19. Esto describe solo estos ejemplos y no demuestra un porcentaje de precisión general. Los tiempos individuales están en las tablas; los `0 ms` locales significan menos de 1 ms con la resolución mostrada, no tiempo cero. No se midieron severidad, audio, imágenes ni costos. **[PENDIENTE EVIDENCIA REAL]** medir costos, validar etiquetas con personas competentes y revisar el caso de choque.

### Plantilla original para 20 casos

Esta plantilla se conservó del diseño inicial. Los resultados observados se encuentran en los enlaces de la sección anterior. Para una evaluación ampliada, definir una etiqueta de referencia y aplicar el mismo conjunto a IA y reglas locales; registrar tiempos con el mismo método, costo atribuible y errores.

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

La plantilla no contiene los resultados de la ejecución: consultar las tablas enlazadas. Para R4 sigue pendiente documentar el costo, validar las etiquetas y ampliar la cobertura de escenarios.
