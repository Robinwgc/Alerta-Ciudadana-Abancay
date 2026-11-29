package com.alerta.backend.dto;

public record ClasificacionResultado(
        String categoria,
        String severidad,
        String entidadDestino,
        String ubicacion,
        Integer scoreVeracidad,
        String fuenteClasificacion // GEMINI o FALLBACK
) {}