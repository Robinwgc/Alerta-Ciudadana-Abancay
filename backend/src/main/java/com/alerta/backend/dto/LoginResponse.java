package com.alerta.backend.dto;

public record LoginResponse(
        String token,
        Long id,
        String nombre,
        String email,
        String rol,
        String entidadAsignada
) {}