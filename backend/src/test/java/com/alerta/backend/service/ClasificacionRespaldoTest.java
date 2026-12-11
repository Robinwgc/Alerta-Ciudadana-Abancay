package com.alerta.backend.service;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ClasificacionRespaldoTest {
    @Test
    void usaDeepSeekCuandoGeminiNoEstaConfigurado() {
        var deepseek = mock(DeepSeekService.class);
        when(deepseek.clasificarTexto("Hay basura", "Centro"))
                .thenReturn("LIMPIEZA|MEDIA|LIMPIEZA_PUBLICA|Centro|0");
        var servicio = new ClasificacionService(new VeracidadService(), deepseek, "", "modelo", 2000);
        var resultado = servicio.clasificar("Hay basura", "Centro", null);
        assertEquals("DEEPSEEK", resultado.fuenteClasificacion());
        assertEquals("LIMPIEZA_PUBLICA", resultado.entidadDestino());
    }

    @Test
    void usaReglasSiAmbosProveedoresFallan() {
        var deepseek = mock(DeepSeekService.class);
        var servicio = new ClasificacionService(new VeracidadService(), deepseek, "", "modelo", 2000);
        assertEquals("FALLBACK", servicio.clasificar("Hay basura", "Centro", null).fuenteClasificacion());
    }
}
