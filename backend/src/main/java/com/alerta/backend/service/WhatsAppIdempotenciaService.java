package com.alerta.backend.service;

import com.alerta.backend.repository.WhatsAppMensajeProcesadoRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.function.Supplier;

@Service
public class WhatsAppIdempotenciaService {

    private final WhatsAppMensajeProcesadoRepository repository;
    private final JdbcTemplate jdbcTemplate;

    public WhatsAppIdempotenciaService(WhatsAppMensajeProcesadoRepository repository, JdbcTemplate jdbcTemplate) {
        this.repository = repository;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional
    public ResponseEntity<?> procesar(String mensajeId, String contacto, Supplier<ResponseEntity<?>> procesamiento) {
        // El bloqueo dura hasta el commit e impide que mensajes simultaneos del mismo
        // remitente consulten el reporte antes de que el anterior haya sido guardado.
        if (contacto != null && !contacto.isBlank()) {
            jdbcTemplate.queryForObject(
                    "SELECT 1 FROM (SELECT pg_advisory_xact_lock(hashtextextended(?, 0))) AS bloqueo",
                    Integer.class, contacto.trim());
        }
        // Los payloads de prueba sin ID mantienen su comportamiento anterior.
        if (mensajeId != null && !mensajeId.isBlank()
                && repository.registrarSiNuevo(mensajeId) == 0) {
            return ResponseEntity.ok(Map.of("status", "DUPLICADO"));
        }
        return procesamiento.get();
    }
}
