package com.alerta.backend.service;

import org.junit.jupiter.api.Test;
import java.util.List;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestTemplate;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class ProveedoresIaIntegracionTest {
    @Test
    void priorizaGroqYNoLlamaOtrosProveedores() {
        var proveedores = mock(ProveedoresIaService.class);
        var deepseek = mock(DeepSeekService.class);
        when(proveedores.groqDisponible()).thenReturn(true);
        when(proveedores.transcribir(anyList())).thenReturn("");
        when(proveedores.clasificarGroq(anyString(), anyList())).thenReturn("LIMPIEZA|MEDIA|LIMPIEZA_PUBLICA|Centro|0");
        var servicio = new ClasificacionService(new VeracidadService(), deepseek, proveedores, "", "modelo", 2000);
        var resultado = servicio.clasificar("Hay basura", "Centro", null);
        assertEquals("GROQ", resultado.fuenteClasificacion());
        assertEquals("LIMPIEZA_PUBLICA", resultado.entidadDestino());
        verify(proveedores, never()).clasificarOpenRouter(anyString());
        verifyNoInteractions(deepseek);
    }

    @Test
    void usaTranscripcionEnRespaldoSiGroqNoClasifica() {
        var proveedores = mock(ProveedoresIaService.class);
        when(proveedores.groqDisponible()).thenReturn(true);
        when(proveedores.transcribir(anyList())).thenReturn("Hay basura en la calle");
        when(proveedores.clasificarOpenRouter(contains("Hay basura en la calle")))
                .thenReturn("LIMPIEZA|MEDIA|LIMPIEZA_PUBLICA|Centro|0");
        var servicio = new ClasificacionService(new VeracidadService(), mock(DeepSeekService.class), proveedores, "", "modelo", 2000);
        assertEquals("OPENROUTER", servicio.clasificar("Nota de audio enviada por WhatsApp", "Centro", null).fuenteClasificacion());
    }

    @Test
    void noUsaModeloPagadoDeOpenRouter() {
        var proveedores = new ProveedoresIaService("", "modelo", "audio", "clave", "proveedor/modelo-pagado", 2000);
        assertNull(proveedores.clasificarOpenRouter("prueba"));
    }

    @Test
    void enviaAudioAGroqYExtraeLaTranscripcion() {
        var proveedor = new ProveedoresIaService("clave", "modelo", "whisper-large-v3-turbo", "", "openrouter/free", 2000);
        var servidor = MockRestServiceServer.createServer((RestTemplate) ReflectionTestUtils.getField(proveedor, "http"));
        servidor.expect(requestTo("https://api.groq.com/openai/v1/audio/transcriptions"))
                .andExpect(header("Authorization", "Bearer clave"))
                .andRespond(withSuccess("{\"text\":\"Hay basura\"}", MediaType.APPLICATION_JSON));
        assertEquals("Hay basura", proveedor.transcribir(List.of(new ClasificacionService.ImagenAdjunta("audio/ogg", "AQID"))));
        servidor.verify();
    }

    @Test
    void enviaTextoEImagenAGroq() {
        var proveedor = new ProveedoresIaService("clave", "modelo", "audio", "", "openrouter/free", 2000);
        var servidor = MockRestServiceServer.createServer((RestTemplate) ReflectionTestUtils.getField(proveedor, "http"));
        servidor.expect(requestTo("https://api.groq.com/openai/v1/chat/completions"))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("data:image/jpeg;base64,AQID")))
                .andRespond(withSuccess("{\"choices\":[{\"message\":{\"content\":\"OTRO|MEDIA|MUNICIPALIDAD|Centro|0\"}}]}", MediaType.APPLICATION_JSON));
        assertNotNull(proveedor.clasificarGroq("Clasifica", List.of(new ClasificacionService.ImagenAdjunta("image/jpeg", "AQID"))));
        servidor.verify();
    }

    @Test
    void noClasificaComoDescripcionUnAudioQueNoPudoTranscribirse() {
        var proveedores = mock(ProveedoresIaService.class);
        when(proveedores.groqDisponible()).thenReturn(true);
        when(proveedores.transcribir(anyList())).thenReturn("");
        var servicio = new ClasificacionService(new VeracidadService(), mock(DeepSeekService.class), proveedores, "", "modelo", 2000);
        servicio.clasificar("Nota de audio enviada por WhatsApp", null, null);
        verify(proveedores, never()).clasificarGroq(anyString(), anyList());
        verify(proveedores, never()).clasificarOpenRouter(anyString());
    }
}
