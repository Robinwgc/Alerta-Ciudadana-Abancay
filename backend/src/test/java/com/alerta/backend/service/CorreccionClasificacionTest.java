package com.alerta.backend.service;

import com.alerta.backend.entity.Reporte;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class CorreccionClasificacionTest {
    @Test
    void admiteClasificacionesValidasYRechazaValoresDesconocidos() {
        assertDoesNotThrow(() -> CorreccionClasificacion.validar("INCENDIO", "ALTA", "BOMBEROS"));
        assertThrows(IllegalArgumentException.class, () -> CorreccionClasificacion.validar("INCENDIO", "ALTA", "DESCONOCIDO"));
        assertThrows(IllegalArgumentException.class, () -> CorreccionClasificacion.validar(null, "ALTA", "BOMBEROS"));
    }

    @Test
    void alCorregirComoViolenciaElReportePasaAPrivado() {
        Reporte reporte = new Reporte();
        reporte.setPublico(true);
        CorreccionClasificacion.aplicar(reporte, "VIOLENCIA_FAMILIAR", "ALTA", "CEM_LINEA_100");
        assertFalse(reporte.getPublico());
        assertEquals("VIOLENCIA_FAMILIAR", reporte.getCategoria());
        assertEquals("CEM_LINEA_100", reporte.getEntidadDestino());
    }
}
