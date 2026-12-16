package com.alerta.backend.service;

import com.alerta.backend.entity.Reporte;
import com.alerta.backend.mapper.ReporteMapper;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class ReporteMapperTest {
    @Test
    void conservaLosDatosYUtilizaLaEvidenciaAutorizadaEnElDetalle() {
        Reporte reporte = new Reporte();
        reporte.setId(42L);
        reporte.setCategoria("INCENDIO");
        reporte.setOrigenContacto("51900000000");
        reporte.setImagenUrl("archivo-original");
        reporte.setPublico(false);

        var publico = ReporteMapper.publico(reporte);
        var detalle = ReporteMapper.detalle(reporte, "archivo-firmado");
        assertEquals(42L, publico.id());
        assertEquals("archivo-original", publico.imagenUrl());
        assertFalse(publico.publico());
        assertEquals("archivo-firmado", detalle.imagenUrl());
        assertEquals("51900000000", detalle.origenContacto());
    }
}
