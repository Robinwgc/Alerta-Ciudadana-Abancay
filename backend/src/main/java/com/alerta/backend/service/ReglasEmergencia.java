package com.alerta.backend.service;

import com.alerta.backend.dto.ClasificacionResultado;
import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

/** Reglas conservadoras: sugieren atencion, no notifican a ninguna entidad. */
final class ReglasEmergencia {
    private ReglasEmergencia() {}

    static ClasificacionResultado aplicar(ClasificacionResultado original, String descripcion) {
        String texto = Normalizer.normalize(descripcion == null ? "" : descripcion, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "").toLowerCase(Locale.ROOT);
        if (contiene(texto, "abuso infantil|maltrato infantil|violencia infantil|abuso de (?:un |una )?(?:nino|nina|menor)|maltratan (?:a |al |a la )?(?:un |una )?(?:nino|nina|menor)|(?:nino|nina|menor).{0,35}(?:abusad|maltratad|golpead|agredid)")
                || contiene(texto, "(?:golpea|pega|abusa|maltrata).{0,35}(?:hijo|hija|nino|nina|menor)"))
            return resultado(original, "PROTECCION_MENORES", "CEM_LINEA_100");
        if (contiene(texto, "violencia (?:familiar|domestica|de pareja|sexual)|abuso sexual|violacion|agresion sexual|mi (?:pareja|esposo|esposa|padre|madre).{0,25}(?:pega|golpea|agrede|amenaza)|(?:esposo|pareja).{0,25}(?:golpea|agrede|pega)"))
            return resultado(original, "VIOLENCIA_FAMILIAR", "CEM_LINEA_100");
        if (contiene(texto, "incendio|incendio forestal|se incendia|se esta quemando")
                && !contiene(texto, "(?:no hay|no existe|no hubo|sin|falso|simulacro de|simulacro|apagaron el) incendio"))
            return resultado(original, "INCENDIO", "BOMBEROS");
        if (contiene(texto, "accidente (?:automovilistico|de transito|vehicular|de carretera)|choque|atropellad|atropello|volcadura|vehiculo volcado"))
            return resultado(original, "ACCIDENTE_TRANSITO", "SAMU");
        if (contiene(texto, "herid[oa]s? (?:por|de) (?:bala|arma|disparo)|disparad[oa]|balead[oa]|arma de fuego|balacera|tiroteo"))
            return resultado(original, "SEGURIDAD", "PNP");
        if (contiene(texto, "herid[oa]s? graves?|emergencia medica|inconsciente|no respira|infarto|convulsion|dificultad para respirar|sangrado abundante"))
            return resultado(original, "EMERGENCIA_MEDICA", "SAMU");
        if (contiene(texto, "inundacion|desborde|deslizamiento|huayco|derrumbe|sismo|terremoto"))
            return resultado(original, "DESASTRE", "DEFENSA_CIVIL");
        // Evitar combinaciones contradictorias si la IA identifico el tipo de
        // emergencia en una imagen pero asigno otra entidad o prioridad.
        return switch (original.categoria()) {
            case "PROTECCION_MENORES", "VIOLENCIA_FAMILIAR" -> resultado(original, original.categoria(), "CEM_LINEA_100");
            case "INCENDIO" -> resultado(original, "INCENDIO", "BOMBEROS");
            case "EMERGENCIA_MEDICA", "ACCIDENTE_TRANSITO" -> resultado(original, original.categoria(), "SAMU");
            case "DESASTRE" -> resultado(original, "DESASTRE", "DEFENSA_CIVIL");
            default -> original;
        };
    }

    private static boolean contiene(String texto, String patron) {
        return Pattern.compile("\\b(?:" + patron + ")", Pattern.UNICODE_CHARACTER_CLASS).matcher(texto).find();
    }

    private static ClasificacionResultado resultado(ClasificacionResultado anterior, String categoria, String entidad) {
        return new ClasificacionResultado(categoria, "ALTA", entidad, anterior.ubicacion(),
                anterior.scoreVeracidad(), anterior.fuenteClasificacion());
    }

    static boolean esSensible(String categoria) {
        return "PROTECCION_MENORES".equals(categoria) || "VIOLENCIA_FAMILIAR".equals(categoria);
    }
}
