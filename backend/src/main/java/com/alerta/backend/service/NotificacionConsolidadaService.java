package com.alerta.backend.service;

import com.alerta.backend.repository.ReporteRepository;
import org.springframework.stereotype.Service;

@Service
public class NotificacionConsolidadaService {
    private final ReporteRepository repository;
    private final WhatsAppNotificacionService notificaciones;

    public NotificacionConsolidadaService(ReporteRepository repository, WhatsAppNotificacionService notificaciones) {
        this.repository = repository;
        this.notificaciones = notificaciones;
    }

    public void enviarUnaVez(Long id, String contacto) {
        // La reserva se confirma antes de llamar a Meta: asi no se reenvia si
        // llega otra parte del reporte o la aplicacion se reinicia.
        repository.findById(id).ifPresent(reporte -> {
            if (repository.reservarNotificacionWhatsApp(id) == 1) {
                boolean enviado = notificaciones.enviarRespuestaWhatsApp(contacto, reporte);
                if (!enviado) System.out.println("No se pudo confirmar el envio de orientacion para reporte #" + id);
            }
        });
    }
}
