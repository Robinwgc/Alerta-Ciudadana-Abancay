package com.alerta.backend.service;

import com.alerta.backend.entity.Reporte;
import java.util.Set;

/** Validación y aplicación de la clasificación elegida por administración. */
final class CorreccionClasificacion {
    private static final Set<String> CATEGORIAS = Set.of("INCENDIO", "PROTECCION_MENORES", "VIOLENCIA_FAMILIAR",
            "EMERGENCIA_MEDICA", "ACCIDENTE_TRANSITO", "DESASTRE", "SEGURIDAD", "LIMPIEZA", "VIALIDAD", "SERVICIOS", "OTRO");
    private static final Set<String> ENTIDADES = Set.of("BOMBEROS", "CEM_LINEA_100", "SAMU", "DEFENSA_CIVIL",
            "SERENAZGO", "PNP", "LIMPIEZA_PUBLICA", "MUNICIPALIDAD", "SERVICIOS_PUBLICOS", "POR_REVISAR");
    private static final Set<String> SEVERIDADES = Set.of("ALTA", "MEDIA", "BAJA");

    private CorreccionClasificacion() {}

    static void validar(String categoria, String severidad, String entidad) {
        if (categoria == null || severidad == null || entidad == null
                || !CATEGORIAS.contains(categoria) || !SEVERIDADES.contains(severidad) || !ENTIDADES.contains(entidad)) {
            throw new IllegalArgumentException("Selecciona una categoria, severidad y entidad validas");
        }
    }

    static void aplicar(Reporte reporte, String categoria, String severidad, String entidad) {
        reporte.setCategoria(categoria);
        reporte.setSeveridad(severidad);
        reporte.setEntidadDestino(entidad);
        if (PrivacidadReporte.esSensible(categoria, entidad)) reporte.setPublico(false);
    }
}
