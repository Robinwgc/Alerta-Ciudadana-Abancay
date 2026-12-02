package com.alerta.backend.dto;

import java.time.Instant;

public record ReportePublicoResponse(
        Long id,
        String categoria,
        String severidad,
        String entidadDestino,
        String ubicacion,
        String descripcion,
        String imagenUrl,
        String canal,
        Integer scoreVeracidad,
        String estado,
        Boolean publico,
        Instant creadoEn
) {}