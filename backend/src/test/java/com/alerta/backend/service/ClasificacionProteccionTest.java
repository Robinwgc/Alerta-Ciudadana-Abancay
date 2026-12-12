package com.alerta.backend.service;

import com.alerta.backend.dto.ClasificacionResultado;
import com.alerta.backend.dto.ReporteRequest;
import com.alerta.backend.entity.Reporte;
import com.alerta.backend.repository.ReporteRepository;
import org.junit.jupiter.api.Test;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class ClasificacionProteccionTest {
    private ClasificacionService sinIa() {
        return new ClasificacionService(new VeracidadService(), mock(DeepSeekService.class), "", "modelo", 2000);
    }

    @Test
    void respaldoReconoceSituacionesDistintas() {
        var clasificador = sinIa();
        for (String[] caso : List.of(
                new String[]{"maltrato infantil en una vivienda", "PROTECCION_MENORES", "CEM_LINEA_100"},
                new String[]{"violencia doméstica en mi casa", "VIOLENCIA_FAMILIAR", "CEM_LINEA_100"},
                new String[]{"herido por arma de fuego", "SEGURIDAD", "PNP"},
                new String[]{"accidente automovilístico con heridos", "ACCIDENTE_TRANSITO", "SAMU"},
                new String[]{"persona inconsciente no respira", "EMERGENCIA_MEDICA", "SAMU"},
                new String[]{"hua yco", "OTRO", "POR_REVISAR"},
                new String[]{"deslizamiento en la carretera", "DESASTRE", "DEFENSA_CIVIL"})) {
            var r = clasificador.clasificar(caso[0], null, null);
            assertEquals(caso[1], r.categoria(), caso[0]);
            assertEquals(caso[2], r.entidadDestino(), caso[0]);
        }
    }

    @Test
    void transcripcionProtegeMenorAunqueModeloDevuelvaLimpieza() {
        var p = mock(ProveedoresIaService.class);
        when(p.groqDisponible()).thenReturn(true);
        when(p.transcribir(anyList())).thenReturn("Hay maltrato infantil");
        when(p.clasificarGroq(anyString(), anyList())).thenReturn("LIMPIEZA|BAJA|LIMPIEZA_PUBLICA|Abancay|0");
        var clasificador = new ClasificacionService(new VeracidadService(), mock(DeepSeekService.class), p, "", "modelo", 2000);
        var r = clasificador.clasificar("Nota de audio enviada por WhatsApp", null, null);
        assertEquals("PROTECCION_MENORES", r.categoria());
        assertEquals("CEM_LINEA_100", r.entidadDestino());
    }

    @Test
    void reporteSensibleEsPrivadoYNoPuedePublicarse() {
        var repo = mock(ReporteRepository.class);
        when(repo.saveAndFlush(any(Reporte.class))).thenAnswer(i -> i.getArgument(0));
        var ia = mock(ClasificacionService.class);
        when(ia.clasificar(anyString(), any(), any())).thenReturn(
                new ClasificacionResultado("VIOLENCIA_FAMILIAR", "ALTA", "CEM_LINEA_100", "Abancay", 50, "TEST"));
        var servicio = new ReporteService(repo, ia, mock(DerivacionService.class), mock(WhatsAppNotificacionService.class),
                mock(NotificacionConsolidadaService.class), null);
        var nuevo = servicio.procesarCreacionReporte(new ReporteRequest("Violencia doméstica", null, null, "WEB", null), "WEB", null);
        assertFalse(nuevo.publico());
        var existente = new Reporte(); existente.setCategoria("VIOLENCIA_FAMILIAR"); existente.setEntidadDestino("CEM_LINEA_100");
        when(repo.findById(1L)).thenReturn(Optional.of(existente));
        assertThrows(IllegalArgumentException.class, () -> servicio.actualizarVisibilidad(1L, true));
    }

    @Test
    void orientacionViolenciaEsDiscretaYDaCanalesComplementarios() {
        var reporte = new Reporte(); reporte.setCategoria("PROTECCION_MENORES"); reporte.setEntidadDestino("CEM_LINEA_100");
        String mensaje = new WhatsAppNotificacionService(new com.alerta.backend.config.AppProperties()).construirMensajeOrientacion(reporte);
        assertTrue(mensaje.contains("100")); assertTrue(mensaje.contains("105")); assertTrue(mensaje.contains("106"));
        assertFalse(mensaje.contains("PROTECCION_MENORES"));
    }

    @Test
    void reparaUnaEntidadContradictoriaCuandoLaIaDetectaViolenciaEnImagen() {
        var r = ReglasEmergencia.aplicar(new ClasificacionResultado("VIOLENCIA_FAMILIAR", "BAJA",
                "MUNICIPALIDAD", "Abancay", 50, "GROQ"), "Evidencia fotografica enviada por WhatsApp");
        assertEquals("CEM_LINEA_100", r.entidadDestino());
        assertEquals("ALTA", r.severidad());
    }
}
