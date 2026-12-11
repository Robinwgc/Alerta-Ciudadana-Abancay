package com.alerta.backend.service;

import com.alerta.backend.repository.WhatsAppMensajeProcesadoRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class WhatsAppIdempotenciaServiceTest {

    @Test
    void reentregaDelMismoMensajeNoRepiteElProcesamiento() {
        var repository = mock(WhatsAppMensajeProcesadoRepository.class);
        when(repository.registrarSiNuevo("mensaje-1")).thenReturn(1, 0);
        var servicio = new WhatsAppIdempotenciaService(repository, mock(JdbcTemplate.class));
        var ejecuciones = new AtomicInteger();

        var primera = servicio.procesar("mensaje-1", "usuario", () -> {
            ejecuciones.incrementAndGet();
            return ResponseEntity.status(HttpStatus.CREATED).build();
        });
        var repetida = servicio.procesar("mensaje-1", "usuario", () -> {
            ejecuciones.incrementAndGet();
            return ResponseEntity.status(HttpStatus.CREATED).build();
        });

        assertEquals(HttpStatus.CREATED, primera.getStatusCode());
        assertEquals(HttpStatus.OK, repetida.getStatusCode());
        assertEquals(Map.of("status", "DUPLICADO"), repetida.getBody());
        assertEquals(1, ejecuciones.get());
    }

    @Test
    void mensajesDistintosYSimulacionesSinIdSeProcesan() {
        var repository = mock(WhatsAppMensajeProcesadoRepository.class);
        when(repository.registrarSiNuevo(anyString())).thenReturn(1);
        var servicio = new WhatsAppIdempotenciaService(repository, mock(JdbcTemplate.class));
        var ejecuciones = new AtomicInteger();
        for (String id : new String[]{"texto-1", "foto-1", "ubicacion-1", null}) {
            servicio.procesar(id, "usuario", () -> {
                ejecuciones.incrementAndGet();
                return ResponseEntity.ok().build();
            });
        }
        assertEquals(4, ejecuciones.get());
        verify(repository, times(3)).registrarSiNuevo(anyString());
    }

    @Test
    void extraeIdDelMensajeYNoConfundeElIdDeLaImagen() {
        var payload = Map.<String, Object>of("entry", List.of(Map.of("changes", List.of(
                Map.of("value", Map.of("messages", List.of(Map.of(
                        "id", "mensaje-1", "from", "usuario", "image", Map.of("id", "media-1")
                ))))))));
        var mensaje = new WhatsAppPayloadMapper().extraer(payload);
        assertEquals("mensaje-1", mensaje.mensajeId());
        assertEquals("media-1", mensaje.mediaId());
    }

    @Test
    void extraeTodosLosMensajesDeUnMismoWebhook() {
        var mensajes = List.of(
                Map.of("id", "1", "from", "usuario", "text", Map.of("body", "incidencia")),
                Map.of("id", "2", "from", "usuario", "image", Map.of("id", "imagen")),
                Map.of("id", "3", "from", "usuario", "audio", Map.of("id", "audio")),
                Map.of("id", "4", "from", "usuario", "video", Map.of("id", "video")),
                Map.of("id", "5", "from", "usuario", "location", Map.of("latitude", -13.6, "longitude", -72.8))
        );
        var payload = Map.<String, Object>of("entry", List.of(Map.of("changes", List.of(
                Map.of("value", Map.of("messages", mensajes))))));
        var extraidos = new WhatsAppPayloadMapper().extraerTodos(payload);
        assertEquals(List.of("1", "2", "3", "4", "5"), extraidos.stream().map(WhatsAppPayloadMapper.MensajeExtraido::mensajeId).toList());
        assertEquals("AUDIO", extraidos.get(2).mediaTipo());
        assertEquals("VIDEO", extraidos.get(3).mediaTipo());
        assertNotNull(extraidos.get(4).ubicacion());
    }
}
