package com.alerta.backend.service;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class PrivacidadReporteTest {
    @Test
    void mantienePrivadosLosCasosSensiblesYLosMediosSinDescripcion() {
        assertFalse(PrivacidadReporte.publicoAlCrear("VIOLENCIA_FAMILIAR", "CEM_LINEA_100", "WEB", "Reporte"));
        assertFalse(PrivacidadReporte.publicoAlCrear("PROTECCION_MENORES", "PNP", "WEB", "Reporte"));
        assertFalse(PrivacidadReporte.publicoAlCrear("OTRO", "CEM_LINEA_100", "WEB", "Reporte"));
        assertFalse(PrivacidadReporte.publicoAlCrear("OTRO", "POR_REVISAR", "WHATSAPP", "Nota de audio enviada por WhatsApp"));
        assertTrue(PrivacidadReporte.publicoAlCrear("INCENDIO", "BOMBEROS", "WHATSAPP", "Incendio"));
    }
}
