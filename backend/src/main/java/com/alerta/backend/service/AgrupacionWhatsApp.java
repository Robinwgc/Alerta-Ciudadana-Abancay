package com.alerta.backend.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Reglas de normalización y combinación de partes de un reporte de WhatsApp. */
final class AgrupacionWhatsApp {
    private AgrupacionWhatsApp() {}

    static boolean esDescripcionGenerica(String descripcion) {
        if (descripcion == null || descripcion.isBlank()) return true;
        String d = descripcion.trim();
        return d.startsWith("Ubicacion compartida por WhatsApp")
                || d.equalsIgnoreCase("Evidencia fotografica enviada por WhatsApp")
                || d.equalsIgnoreCase("Evidencia en video enviada por WhatsApp")
                || d.equalsIgnoreCase("Nota de audio enviada por WhatsApp");
    }

    static String combinarDescripciones(String anterior, String nueva) {
        String previa = anterior == null ? "" : anterior.trim();
        String recibida = nueva.trim();
        boolean previaGenerica = previa.startsWith("Ubicacion compartida por WhatsApp")
                || "Evidencia fotografica enviada por WhatsApp".equalsIgnoreCase(previa)
                || "Evidencia en video enviada por WhatsApp".equalsIgnoreCase(previa)
                || "Nota de audio enviada por WhatsApp".equalsIgnoreCase(previa);
        if (previaGenerica || previa.isBlank() || previa.equalsIgnoreCase(recibida)) return recibida;
        if (recibida.equalsIgnoreCase("Evidencia fotografica enviada por WhatsApp")
                || recibida.equalsIgnoreCase("Evidencia en video enviada por WhatsApp")
                || recibida.equalsIgnoreCase("Nota de audio enviada por WhatsApp")
                || previa.toLowerCase(Locale.ROOT).contains(recibida.toLowerCase(Locale.ROOT))) return previa;
        if (recibida.toLowerCase(Locale.ROOT).contains(previa.toLowerCase(Locale.ROOT))) return recibida;
        return previa + " | " + recibida;
    }

    static String combinarUrls(String actual, String nueva) {
        if (nueva == null || nueva.isBlank()) return (actual == null || actual.isBlank()) ? null : actual.trim();
        if (actual == null || actual.isBlank()) return nueva.trim();
        List<String> partes = new ArrayList<>(List.of(actual.split("\\|")));
        for (String p : nueva.split("\\|")) {
            String limpia = p.trim();
            if (!limpia.isBlank() && !partes.contains(limpia)) partes.add(limpia);
        }
        return String.join("|", partes);
    }

    static String normalizarContacto(String raw) {
        if (raw == null || raw.isBlank()) return null;
        String digitos = raw.replaceAll("\\D+", "");
        if (digitos.isBlank()) return raw.trim();
        if (digitos.length() == 9 && digitos.startsWith("9")) return "51" + digitos;
        return digitos;
    }
}
