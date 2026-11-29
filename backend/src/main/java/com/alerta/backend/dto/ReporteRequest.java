package com.alerta.backend.dto;

public record ReporteRequest(
        String descripcion,
        String ubicacion,
        String imagenUrl,
        String canal,
        String origenContacto
) {}