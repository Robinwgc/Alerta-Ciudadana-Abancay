package com.alerta.backend.service;

import com.alerta.backend.controller.WebhookController;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;

import java.util.Map;
import java.util.function.Supplier;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class WebhookMediaTest {
    @Test
    void comandosCierranReporteSinClasificarElTexto() {
        var reportes = mock(ReporteService.class);
        var media = mock(WhatsAppMediaService.class);
        var mapper = mock(WhatsAppPayloadMapper.class);
        var idempotencia = mock(WhatsAppIdempotenciaService.class);
        var whatsapp = mock(WhatsAppNotificacionService.class);
        var mensaje = new WhatsAppPayloadMapper.MensajeExtraido(
                "comando-1", "finalizar reporte", "51900000000", null, null, null, null, null);
        when(mapper.extraerTodos(anyMap())).thenReturn(java.util.List.of(mensaje));
        when(idempotencia.procesar(anyString(), anyString(), any())).thenAnswer(invocation -> {
            Supplier<ResponseEntity<?>> accion = invocation.getArgument(2);
            return accion.get();
        });
        when(reportes.cerrarReporteWhatsApp("51900000000")).thenReturn(true);
        var controller = new WebhookController(reportes, media, mapper, whatsapp, idempotencia, "verificacion");
        assertEquals(Map.of("status", "COMANDO"), controller.recibirMensaje(Map.of()).getBody());
        verify(reportes, never()).crearReporte(any());
        verify(whatsapp).enviarTextoWhatsApp(eq("51900000000"), contains("cerramos"));
    }

    @Test
    void unaDescargaFallidaGuardaElTextoYDejaPendienteElMensajeOriginal() {
        var reportes = mock(ReporteService.class);
        var media = mock(WhatsAppMediaService.class);
        var mapper = mock(WhatsAppPayloadMapper.class);
        var idempotencia = mock(WhatsAppIdempotenciaService.class);
        var mensaje = new WhatsAppPayloadMapper.MensajeExtraido(
                "mensaje-1", "Nota de audio enviada por WhatsApp", "51900000000",
                null, null, "media-1", null, "AUDIO");
        when(mapper.extraerTodos(anyMap())).thenReturn(java.util.List.of(mensaje));
        when(idempotencia.procesar(anyString(), anyString(), any())).thenAnswer(invocation -> {
            if (invocation.<String>getArgument(0).endsWith(":texto")) {
                return ResponseEntity.ok().build();
            }
            Supplier<ResponseEntity<?>> accion = invocation.getArgument(2);
            return accion.get();
        });
        var controller = new WebhookController(reportes, media, mapper,
                mock(WhatsAppNotificacionService.class), idempotencia, "verificacion");

        assertThrows(IllegalStateException.class, () -> controller.recibirMensaje(Map.of()));
        verify(idempotencia).procesar(eq("mensaje-1:texto"), eq("51900000000"), any());
    }
}
