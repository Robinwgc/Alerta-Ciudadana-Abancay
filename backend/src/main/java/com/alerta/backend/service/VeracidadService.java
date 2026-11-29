package com.alerta.backend.service;

import org.springframework.stereotype.Service;

import java.util.Locale;

@Service
public class VeracidadService {

    public int calcularScoreBase(String descripcion, String ubicacion, String imagenUrl) {
        int score = 50;
        String texto = descripcion == null ? "" : descripcion.trim();
        String lower = texto.toLowerCase(Locale.ROOT);

        if (texto.length() >= 25) {
            score += 10;
        } else if (texto.length() < 10) {
            score -= 20;
        }

        if (ubicacion != null && !ubicacion.isBlank()) {
            score += 15;
        }

        if (imagenUrl != null && !imagenUrl.isBlank()) {
            score += 15;
        }

        if (lower.contains("prueba") || lower.contains("falso") || lower.contains("jaja") || lower.contains("test")) {
            score -= 25;
        }

        return Math.max(0, Math.min(100, score));
    }
}