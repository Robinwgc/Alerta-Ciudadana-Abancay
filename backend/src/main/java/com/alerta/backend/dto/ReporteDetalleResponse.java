package com.alerta.backend.dto;

import java.time.Instant;

public record ReporteDetalleResponse(
        Long id,
        String categoria,
        String severidad,
        String entidadDestino,
        String ubicacion,
        String descripcion,
        String imagenUrl,
        String canal,
        String origenContacto,
        Integer scoreVeracidad,
        String estado,
        String notaAtencion,
        Boolean publico,
        Instant creadoEn
) {}