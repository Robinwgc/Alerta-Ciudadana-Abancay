package com.alerta.backend.service;

import com.alerta.backend.config.AppProperties;
import com.alerta.backend.entity.Reporte;
import com.alerta.backend.repository.ReporteRepository;
import org.junit.jupiter.api.Test;
import java.util.concurrent.TimeUnit;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class IncidenciasEmergenciaTest {
    @Test
    void audioTranscritoDeIncendioCorrigeUnaClasificacionIaEquivocada() {
        var proveedores = mock(ProveedoresIaService.class);
        when(proveedores.groqDisponible()).thenReturn(true);
        when(proveedores.transcribir(anyList())).thenReturn("Incendio en la chacra");
        when(proveedores.clasificarGroq(anyString(), anyList())).thenReturn("LIMPIEZA|BAJA|LIMPIEZA_PUBLICA|Abancay|0");
        var servicio = new ClasificacionService(new VeracidadService(), mock(DeepSeekService.class), proveedores, "", "modelo", 2000);
        var resultado = servicio.clasificar("Nota de audio enviada por WhatsApp", null, null);
        assertEquals("INCENDIO", resultado.categoria());
        assertEquals("ALTA", resultado.severidad());
        assertEquals("BOMBEROS", resultado.entidadDestino());
    }

    @Test
    void respaldoDetectaIncendioYNoInventaEntidadCuandoFaltaInformacion() {
        var servicio = new ClasificacionService(new VeracidadService(), mock(DeepSeekService.class), "", "modelo", 2000);
        var incendio = servicio.clasificar("Incendio en la chacra", null, null);
        assertEquals("BOMBEROS", incendio.entidadDestino());
        assertEquals("ALTA", incendio.severidad());
        var incierto = servicio.clasificar("Nota de audio enviada por WhatsApp", null, null);
        assertEquals("POR_REVISAR", incierto.entidadDestino());
        assertEquals("POR_REVISAR", servicio.clasificar("No hay incendio", null, null).entidadDestino());
    }

    @Test
    void mensajeDeBomberosAclaraQueNoSeEnvioAviso() {
        var reporte = new Reporte(); reporte.setId(1L); reporte.setEntidadDestino("BOMBEROS");
        reporte.setCategoria("INCENDIO"); reporte.setSeveridad("ALTA");
        String mensaje = new WhatsAppNotificacionService(new AppProperties()).construirMensajeOrientacion(reporte);
        assertTrue(mensaje.contains("116"));
        assertTrue(mensaje.contains("no ha enviado un aviso"));
    }

    @Test
    void mensajeDeReportePrivadoNoAfirmaQueEstaEnRadar() {
        var reporte = new Reporte(); reporte.setId(1L); reporte.setEntidadDestino("BOMBEROS");
        reporte.setCategoria("INCENDIO"); reporte.setSeveridad("ALTA"); reporte.setPublico(false);
        String mensaje = new WhatsAppNotificacionService(new AppProperties()).construirMensajeOrientacion(reporte);
        assertTrue(mensaje.contains("no está publicado en el Radar Público"));
        assertFalse(mensaje.contains("Puedes consultar el Radar Público"));
    }

    @Test
    void siElAudioFallaUnaImagenNoSePresentaComoAnalisisCompleto() {
        var proveedores = mock(ProveedoresIaService.class);
        when(proveedores.groqDisponible()).thenReturn(true);
        when(proveedores.transcribir(anyList())).thenReturn("");
        when(proveedores.clasificarGroq(anyString(), anyList())).thenReturn("LIMPIEZA|BAJA|LIMPIEZA_PUBLICA|Abancay|0");
        var servicio = new ClasificacionService(new VeracidadService(), mock(DeepSeekService.class), proveedores, "", "modelo", 2000);
        var resultado = servicio.clasificar("Nota de audio enviada por WhatsApp", null,
                "data:image/jpeg;base64,AQID|http://localhost/uploads/wa_audio_12345678-1234-1234-1234-123456789abc.webm");
        assertEquals("POR_REVISAR", resultado.entidadDestino());
    }

    @Test
    void clasificacionNoAfirmaQueSeAvisoALaEntidad() {
        var reporte = new Reporte(); reporte.setId(3L); reporte.setEntidadDestino("BOMBEROS");
        reporte.setSeveridad("ALTA");
        new DerivacionService().derivarReporte(reporte);
        assertEquals("CLASIFICADO", reporte.getEstado());
    }

    @Test
    void noEnviaOrientacionMientrasSeProcesaOtroMensaje() throws Exception {
        var estado = new EstadoRecepcionWhatsApp();
        var notificaciones = mock(NotificacionConsolidadaService.class);
        var planificador = new PlanificadorNotificacionesWhatsApp(notificaciones, estado, 35);
        try {
            estado.iniciar();
            planificador.programar(1L, "contacto");
            TimeUnit.MILLISECONDS.sleep(140);
            verify(notificaciones, never()).enviarUnaVez(anyLong(), anyString());
            estado.finalizar();
            verify(notificaciones, timeout(1000).times(1)).enviarUnaVez(1L, "contacto");
        } finally {
            planificador.detener();
        }
    }

    @Test
    void agrupaProgramacionesDelMismoReporteEnUnaNotificacion() {
        var notificaciones = mock(NotificacionConsolidadaService.class);
        var planificador = new PlanificadorNotificacionesWhatsApp(notificaciones, new EstadoRecepcionWhatsApp(), 100);
        try {
            planificador.programar(5L, "contacto");
            planificador.programar(5L, "contacto");
            verify(notificaciones, timeout(1000).times(1)).enviarUnaVez(5L, "contacto");
            verifyNoMoreInteractions(notificaciones);
        } finally {
            planificador.detener();
        }
    }
}
