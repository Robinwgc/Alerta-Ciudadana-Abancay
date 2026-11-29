package com.alerta.backend.dto;

public record LoginRequest(
        String email,
        String password
) {}