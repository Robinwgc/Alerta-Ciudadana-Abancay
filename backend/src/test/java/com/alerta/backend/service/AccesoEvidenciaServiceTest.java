package com.alerta.backend.service;

import com.alerta.backend.entity.Reporte;
import com.alerta.backend.repository.ReporteRepository;
import org.junit.jupiter.api.Test;
import java.net.URI;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AccesoEvidenciaServiceTest {
    private static final String NOMBRE = "wa_img_12345678-1234-1234-1234-123456789abc.jpg";

    @Test
    void adaptaEnlacesLocalesAntiguosAlServidorActual() {
        var servicio = new AccesoEvidenciaService(mock(ReporteRepository.class), "https://actual.example");
        assertEquals("https://actual.example/uploads/" + NOMBRE,
                servicio.normalizarParaPublico("http://localhost:8080/uploads/" + NOMBRE));
        assertEquals("https://otro.example/imagen.jpg", servicio.normalizarParaPublico("https://otro.example/imagen.jpg"));
    }

    @Test
    void soloReportePublicoOEnlaceTemporalPermiteAbrirArchivo() {
        var repo = mock(ReporteRepository.class);
        var reporte = new Reporte(); reporte.setId(7L); reporte.setPublico(false);
        reporte.setEstado("CLASIFICADO"); reporte.setScoreVeracidad(70);
        reporte.setImagenUrl("http://localhost:8080/uploads/" + NOMBRE);
        when(repo.buscarPorEvidencia(NOMBRE)).thenReturn(List.of(reporte));
        when(repo.findById(7L)).thenReturn(Optional.of(reporte));
        var servicio = new AccesoEvidenciaService(repo, "http://localhost:8080");
        assertFalse(servicio.puedeVer(NOMBRE, null, null, null));
        String url = servicio.firmarParaOperador(reporte);
        Map<String, String> params = Arrays.stream(URI.create(url).getQuery().split("&"))
                .map(s -> s.split("=", 2)).collect(Collectors.toMap(a -> a[0], a -> a[1]));
        assertTrue(servicio.puedeVer(NOMBRE, 7L, Long.valueOf(params.get("vence")), params.get("firma")));
        assertFalse(servicio.puedeVer(NOMBRE, 7L, Long.valueOf(params.get("vence")), "firma-falsa"));
        assertFalse(servicio.puedeVer(NOMBRE, 7L, 1L, params.get("firma")));
        reporte.setPublico(true);
        assertTrue(servicio.puedeVer(NOMBRE, null, null, null));
        reporte.setEstado("DESCARTADO");
        assertFalse(servicio.puedeVer(NOMBRE, null, null, null));
    }

    @Test
    void rechazaRutasArbitrariasYReutilizacionDeEvidencia() {
        var repo = mock(ReporteRepository.class);
        var reporte = new Reporte(); reporte.setImagenUrl("http://localhost:8080/uploads/" + NOMBRE);
        when(repo.buscarPorEvidencia(NOMBRE)).thenReturn(List.of(reporte));
        var servicio = new AccesoEvidenciaService(repo, "http://localhost:8080");
        assertTrue(servicio.yaAsignada(reporte.getImagenUrl()));
        assertFalse(servicio.puedeVer("../secreto", null, null, null));
        assertNull(AccesoEvidenciaService.nombreLocal("http://localhost:8080/uploads/../../secreto"));
    }
}
