package com.alerta.backend.service;

import com.alerta.backend.dto.ClasificacionResultado;
import com.alerta.backend.dto.ReporteRequest;
import com.alerta.backend.entity.Reporte;
import com.alerta.backend.repository.ReporteRepository;
import org.junit.jupiter.api.Test;
import java.time.Instant;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class AgrupacionWhatsAppTest {
    private final ReporteRepository repo = mock(ReporteRepository.class);
    private final ClasificacionService ia = mock(ClasificacionService.class);
    private final ReporteService service = new ReporteService(repo, ia, mock(DerivacionService.class),
            mock(WhatsAppNotificacionService.class), mock(NotificacionConsolidadaService.class), null);

    private Reporte reporteExistente(boolean notificado) {
        var r = new Reporte();
        r.setId(74L); r.setCanal("WHATSAPP"); r.setOrigenContacto("51900000000");
        r.setDescripcion("Heridos por accidente"); r.setImagenUrl("foto-accidente.jpg");
        r.setEstado("DERIVADO"); r.setCreadoEn(Instant.now());
        r.setWhatsappNotificacionIntentada(notificado);
        when(repo.findTopByCanalOrderByIdDesc("WHATSAPP")).thenReturn(Optional.of(r));
        when(repo.saveAndFlush(any(Reporte.class))).thenAnswer(i -> i.getArgument(0));
        when(ia.clasificar(anyString(), nullable(String.class), nullable(String.class)))
                .thenReturn(new ClasificacionResultado("OTRO", "MEDIA", "MUNICIPALIDAD", "Abancay", 75, "TEST"));
        return r;
    }

    @Test
    void descripcionNuevaTrasOrientacionCreaOtroReporte() {
        var anterior = reporteExistente(true);
        service.procesarCreacionReporte(new ReporteRequest("Incendio en mi casa", null, "foto-incendio.jpg", "WHATSAPP", "51900000000"),
                "WHATSAPP", "51900000000");
        assertEquals("Heridos por accidente", anterior.getDescripcion());
        assertEquals("foto-accidente.jpg", anterior.getImagenUrl());
        verify(repo, atLeastOnce()).saveAndFlush(argThat(r -> r != anterior && "Incendio en mi casa".equals(r.getDescripcion())));
    }

    @Test
    void mensajesMultimediaAntesDeOrientacionSeAgrupan() {
        var anterior = reporteExistente(false);
        service.procesarCreacionReporte(new ReporteRequest("Evidencia fotografica enviada por WhatsApp", null, "otra-foto.jpg", "WHATSAPP", "51900000000"),
                "WHATSAPP", "51900000000");
        assertEquals("foto-accidente.jpg|otra-foto.jpg", anterior.getImagenUrl());
        assertEquals("Heridos por accidente", anterior.getDescripcion());
    }

    @Test
    void ubicacionPosteriorPuedeCompletarReporte() {
        var anterior = reporteExistente(true);
        service.procesarCreacionReporte(new ReporteRequest("Ubicacion compartida por WhatsApp (-13,-72)", "-13,-72", null, "WHATSAPP", "51900000000"),
                "WHATSAPP", "51900000000");
        assertEquals("-13,-72", anterior.getUbicacion());
        assertEquals("foto-accidente.jpg", anterior.getImagenUrl());
    }

    @Test
    void noAgrupaRemitentesDesconocidos() {
        var anterior = reporteExistente(false);
        service.procesarCreacionReporte(new ReporteRequest("Otro caso", null, null, "WHATSAPP", null), "WHATSAPP", null);
        assertEquals("Heridos por accidente", anterior.getDescripcion());
        verify(repo, never()).findTopByCanalOrderByIdDesc("WHATSAPP");
    }

    @Test
    void finalizarPermiteIniciarOtroReporteConAudioSinTexto() {
        var anterior = reporteExistente(false);
        assertTrue(service.cerrarReporteWhatsApp("51900000000"));
        assertTrue(anterior.getWhatsappCerrado());
        service.procesarCreacionReporte(new ReporteRequest("Nota de audio enviada por WhatsApp", null, "audio-nuevo.ogg", "WHATSAPP", "51900000000"),
                "WHATSAPP", "51900000000");
        assertEquals("foto-accidente.jpg", anterior.getImagenUrl());
        verify(repo, atLeastOnce()).saveAndFlush(argThat(r -> r != anterior && "audio-nuevo.ogg".equals(r.getImagenUrl())));
    }
}
