package com.alerta.backend.service;

import com.alerta.backend.entity.Reporte;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class MensajeOrientacionTest {
    @Test
    void incluyeEntidadYExplicaQueNoSeAvisoALaInstitucion() {
        Reporte reporte = new Reporte();
        reporte.setId(42L);
        reporte.setCategoria("INCENDIO");
        reporte.setSeveridad("ALTA");
        reporte.setEntidadDestino("BOMBEROS");
        reporte.setPublico(true);
        String mensaje = MensajeOrientacion.construir(reporte);
        assertTrue(mensaje.contains("116"));
        assertTrue(mensaje.contains("no ha enviado un aviso"));
        assertTrue(mensaje.contains("Radar Público"));
    }

    @Test
    void mantieneDiscretaLaOrientacionDeUnReporteSensible() {
        Reporte reporte = new Reporte();
        reporte.setCategoria("VIOLENCIA_FAMILIAR");
        reporte.setDescripcion("Información personal de prueba");
        reporte.setEntidadDestino("CEM_LINEA_100");
        String mensaje = MensajeOrientacion.construir(reporte);
        assertTrue(mensaje.contains("Línea 100"));
        assertFalse(mensaje.contains("Información personal de prueba"));
        assertFalse(mensaje.contains("VIOLENCIA_FAMILIAR"));
    }
}
