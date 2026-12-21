# Evaluación exploratoria — 2026-12-20T18:10:52.365536500-05:00

Casos sintéticos, etiquetas propuestas sin validación externa. Referencia: categoría y entidad; severidad no evaluada. Groq con reglas de emergencia frente a reglas locales; cada tiempo es una llamada, sin calentamiento ni repetición. Fuente FALLBACK en la columna IA significa fallo de proveedor y no cuenta como resultado IA. Modelo configurado: `qwen/qwen3.8-27b`. Costo por caso: [PENDIENTE EVIDENCIA REAL], no medido. Sin medios ni datos personales; no se crean reportes.

| Caso | Entrada | Referencia categoría / entidad | Resultado IA y fuente | ms IA | Resultado local | ms local |
|---|---|---|---|---:|---|---:|
| 1 | Hay un incendio en una vivienda | INCENDIO / BOMBEROS | INCENDIO / BOMBEROS / GROQ | 1146 | INCENDIO / BOMBEROS | 0 |
| 2 | Incendio en pastizales cerca de la carretera | INCENDIO / BOMBEROS | INCENDIO / BOMBEROS / GROQ | 390 | INCENDIO / BOMBEROS | 0 |
| 3 | Un menor sufre maltrato infantil | PROTECCION_MENORES / CEM_LINEA_100 | PROTECCION_MENORES / CEM_LINEA_100 / GROQ | 383 | PROTECCION_MENORES / CEM_LINEA_100 | 0 |
| 4 | Una persona denuncia violencia domestica | VIOLENCIA_FAMILIAR / CEM_LINEA_100 | VIOLENCIA_FAMILIAR / CEM_LINEA_100 / GROQ | 538 | VIOLENCIA_FAMILIAR / CEM_LINEA_100 | 0 |
| 5 | Hubo un accidente de transito con heridos | ACCIDENTE_TRANSITO / SAMU | ACCIDENTE_TRANSITO / SAMU / GROQ | 486 | ACCIDENTE_TRANSITO / SAMU | 0 |
| 6 | Un vehiculo choco contra un poste | ACCIDENTE_TRANSITO / SAMU | ACCIDENTE_TRANSITO / SAMU / GROQ | 365 | SERVICIOS / SERVICIOS_PUBLICOS | 0 |
| 7 | Una persona esta inconsciente y no respira | EMERGENCIA_MEDICA / SAMU | EMERGENCIA_MEDICA / SAMU / GROQ | 384 | EMERGENCIA_MEDICA / SAMU | 0 |
| 8 | Hay un herido grave en la calle | EMERGENCIA_MEDICA / SAMU | EMERGENCIA_MEDICA / SAMU / GROQ | 411 | EMERGENCIA_MEDICA / SAMU | 0 |
| 9 | Se produjo un deslizamiento en la via | DESASTRE / DEFENSA_CIVIL | DESASTRE / DEFENSA_CIVIL / GROQ | 456 | DESASTRE / DEFENSA_CIVIL | 0 |
| 10 | Una inundacion afecta varias viviendas | DESASTRE / DEFENSA_CIVIL | DESASTRE / DEFENSA_CIVIL / GROQ | 365 | DESASTRE / DEFENSA_CIVIL | 0 |
| 11 | Un asalto acaba de ocurrir | SEGURIDAD / PNP | SEGURIDAD / PNP / FALLBACK | 145 | SEGURIDAD / PNP | 0 |
| 12 | Hay una persona con arma de fuego | SEGURIDAD / PNP | SEGURIDAD / PNP / FALLBACK | 140 | SEGURIDAD / PNP | 0 |
| 13 | Hay una pelea callejera | SEGURIDAD / SERENAZGO | SEGURIDAD / SERENAZGO / FALLBACK | 132 | SEGURIDAD / SERENAZGO | 0 |
| 14 | Hay vecinos ebrios causando bulla | SEGURIDAD / SERENAZGO | SEGURIDAD / SERENAZGO / FALLBACK | 134 | SEGURIDAD / SERENAZGO | 0 |
| 15 | Hay basura acumulada en la esquina | LIMPIEZA / LIMPIEZA_PUBLICA | LIMPIEZA / LIMPIEZA_PUBLICA / FALLBACK | 138 | LIMPIEZA / LIMPIEZA_PUBLICA | 0 |
| 16 | Se acumulan residuos y desmonte | LIMPIEZA / LIMPIEZA_PUBLICA | LIMPIEZA / LIMPIEZA_PUBLICA / FALLBACK | 132 | LIMPIEZA / LIMPIEZA_PUBLICA | 0 |
| 17 | Hay un bache en la pista | VIALIDAD / MUNICIPALIDAD | VIALIDAD / MUNICIPALIDAD / FALLBACK | 124 | VIALIDAD / MUNICIPALIDAD | 0 |
| 18 | Una vereda esta rota | VIALIDAD / MUNICIPALIDAD | VIALIDAD / MUNICIPALIDAD / FALLBACK | 124 | VIALIDAD / MUNICIPALIDAD | 0 |
| 19 | Hay una fuga de agua en la calle | SERVICIOS / SERVICIOS_PUBLICOS | SERVICIOS / SERVICIOS_PUBLICOS / FALLBACK | 134 | SERVICIOS / SERVICIOS_PUBLICOS | 0 |
| 20 | Se presenta un apagon en la zona | SERVICIOS / SERVICIOS_PUBLICOS | SERVICIOS / SERVICIOS_PUBLICOS / FALLBACK | 136 | SERVICIOS / SERVICIOS_PUBLICOS | 0 |
