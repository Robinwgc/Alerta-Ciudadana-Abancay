package com.alerta.backend.service;

import com.alerta.backend.entity.Reporte;
import com.alerta.backend.repository.ReporteRepository;
import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.mockito.Mockito.*;

class NotificacionConsolidadaServiceTest {
    @Test
    void soloEnvíaUnaVezAunqueSeProgrameDeNuevo() {
        var repo = mock(ReporteRepository.class);
        var meta = mock(WhatsAppNotificacionService.class);
        var reporte = new Reporte();
        reporte.setId(42L);
        when(repo.findById(42L)).thenReturn(Optional.of(reporte));
        when(repo.reservarNotificacionWhatsApp(42L)).thenReturn(1, 0, 0);
        when(meta.enviarRespuestaWhatsApp("contacto", reporte)).thenReturn(true);
        var servicio = new NotificacionConsolidadaService(repo, meta);

        servicio.enviarUnaVez(42L, "contacto");
        servicio.enviarUnaVez(42L, "contacto");
        servicio.enviarUnaVez(42L, "contacto");

        verify(meta, times(1)).enviarRespuestaWhatsApp("contacto", reporte);
    }

    @Test
    void unFalloDeEnvioNoVuelveAIntentarseAutomaticamente() {
        var repo = mock(ReporteRepository.class);
        var meta = mock(WhatsAppNotificacionService.class);
        var reporte = new Reporte();
        when(repo.findById(42L)).thenReturn(Optional.of(reporte));
        when(repo.reservarNotificacionWhatsApp(42L)).thenReturn(1, 0);
        var servicio = new NotificacionConsolidadaService(repo, meta);

        servicio.enviarUnaVez(42L, "contacto");
        servicio.enviarUnaVez(42L, "contacto");

        verify(meta, times(1)).enviarRespuestaWhatsApp("contacto", reporte);
    }
}
