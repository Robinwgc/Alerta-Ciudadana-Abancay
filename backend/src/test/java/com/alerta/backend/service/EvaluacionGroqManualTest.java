package com.alerta.backend.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

/** Evaluación manual optativa: usa casos sintéticos y no guarda reportes en la BD. */
@EnabledIfEnvironmentVariable(named = "EJECUTAR_EVALUACION_IA", matches = "true")
class EvaluacionGroqManualTest {
    record Caso(String texto, String categoria, String entidad) {}
    @Test void comparar() throws Exception {
        String key = System.getenv("GROQ_API_KEY");
        if (key == null || key.isBlank()) throw new IllegalStateException("Falta GROQ_API_KEY");
        String model = System.getenv().getOrDefault("GROQ_MODEL", "qwen/qwen3.8-27b");
        var deep = new DeepSeekService("", "", 2000, false);
        var ia = new ClasificacionService(new VeracidadService(), deep,
                new ProveedoresIaService(key, model, "whisper-large-v3-turbo", "", "", 12000), "", "", 2000);
        var local = new ClasificacionService(new VeracidadService(), deep,
                new ProveedoresIaService("", model, "", "", "", 2000), "", "", 2000);
        var casos = List.of(
            new Caso("Hay un incendio en una vivienda", "INCENDIO", "BOMBEROS"),
            new Caso("Incendio en pastizales cerca de la carretera", "INCENDIO", "BOMBEROS"),
            new Caso("Un menor sufre maltrato infantil", "PROTECCION_MENORES", "CEM_LINEA_100"),
            new Caso("Una persona denuncia violencia domestica", "VIOLENCIA_FAMILIAR", "CEM_LINEA_100"),
            new Caso("Hubo un accidente de transito con heridos", "ACCIDENTE_TRANSITO", "SAMU"),
            new Caso("Un vehiculo choco contra un poste", "ACCIDENTE_TRANSITO", "SAMU"),
            new Caso("Una persona esta inconsciente y no respira", "EMERGENCIA_MEDICA", "SAMU"),
            new Caso("Hay un herido grave en la calle", "EMERGENCIA_MEDICA", "SAMU"),
            new Caso("Se produjo un deslizamiento en la via", "DESASTRE", "DEFENSA_CIVIL"),
            new Caso("Una inundacion afecta varias viviendas", "DESASTRE", "DEFENSA_CIVIL"),
            new Caso("Un asalto acaba de ocurrir", "SEGURIDAD", "PNP"),
            new Caso("Hay una persona con arma de fuego", "SEGURIDAD", "PNP"),
            new Caso("Hay una pelea callejera", "SEGURIDAD", "SERENAZGO"),
            new Caso("Hay vecinos ebrios causando bulla", "SEGURIDAD", "SERENAZGO"),
            new Caso("Hay basura acumulada en la esquina", "LIMPIEZA", "LIMPIEZA_PUBLICA"),
            new Caso("Se acumulan residuos y desmonte", "LIMPIEZA", "LIMPIEZA_PUBLICA"),
            new Caso("Hay un bache en la pista", "VIALIDAD", "MUNICIPALIDAD"),
            new Caso("Una vereda esta rota", "VIALIDAD", "MUNICIPALIDAD"),
            new Caso("Hay una fuga de agua en la calle", "SERVICIOS", "SERVICIOS_PUBLICOS"),
            new Caso("Se presenta un apagon en la zona", "SERVICIOS", "SERVICIOS_PUBLICOS")
        );
        var lineas = new ArrayList<String>();
        lineas.add("# Evaluación exploratoria — " + OffsetDateTime.now());
        lineas.add("");
        lineas.add("Casos sintéticos, etiquetas propuestas sin validación externa. Referencia: categoría y entidad; severidad no evaluada. Groq con reglas de emergencia frente a reglas locales; cada tiempo es una llamada, sin calentamiento ni repetición; espera de siete segundos entre casos. Fuente FALLBACK en la columna IA significa fallo de proveedor y no cuenta como resultado IA. Modelo configurado: `" + model + "`. Costo por caso: [PENDIENTE EVIDENCIA REAL], no medido. Sin medios ni datos personales; no se crean reportes.");
        lineas.add("");
        lineas.add("| Caso | Entrada | Referencia categoría / entidad | Resultado IA y fuente | ms IA | Resultado local | ms local |");
        lineas.add("|---|---|---|---|---:|---|---:|");
        int n = 0;
        for (var c : casos) {
            long t = System.nanoTime(); var a = ia.clasificar(c.texto, "Abancay", null); long ta = (System.nanoTime()-t)/1_000_000;
            t = System.nanoTime(); var b = local.clasificar(c.texto, "Abancay", null); long tb = (System.nanoTime()-t)/1_000_000;
            lineas.add("| " + (++n) + " | " + c.texto + " | " + c.categoria + " / " + c.entidad + " | " + a.categoria() + " / " + a.entidadDestino() + " / " + a.fuenteClasificacion() + " | " + ta + " | " + b.categoria() + " / " + b.entidadDestino() + " | " + tb + " |");
            Files.createDirectories(Path.of("../docs/evidencias"));
            Files.write(Path.of("../docs/evidencias/evaluacion-ia-espaciada.md"), lineas, StandardCharsets.UTF_8);
            if (n < casos.size()) Thread.sleep(7000);
        }
    }
}
