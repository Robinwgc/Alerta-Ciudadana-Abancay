package com.alerta.backend.service;

/** Reglas comunes de privacidad para la creación y revisión de reportes. */
final class PrivacidadReporte {
    private PrivacidadReporte() {}

    static boolean esSensible(String categoria, String entidad) {
        return ReglasEmergencia.esSensible(categoria) || "CEM_LINEA_100".equals(entidad);
    }

    static boolean publicoAlCrear(String categoria, String entidad, String canal, String descripcion) {
        return !esSensible(categoria, entidad)
                && !("WHATSAPP".equals(canal) && AgrupacionWhatsApp.esDescripcionGenerica(descripcion));
    }
}
