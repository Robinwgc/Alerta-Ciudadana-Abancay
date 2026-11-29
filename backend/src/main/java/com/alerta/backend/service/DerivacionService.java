package com.alerta.backend.service;

import com.alerta.backend.entity.Reporte;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Map;

@Service
public class DerivacionService {

    private static final int MAX_NOTA_LENGTH = 500;

    private static final Map<String, String> CANALES_ENTIDAD = Map.of(
            "PNP", "CENTRAL_EMERGENCIAS_105_ABANCAY",
            "SERENAZGO", "CENTRAL_MONITOREO_SERENAZGO_ABANCAY",
            "LIMPIEZA_PUBLICA", "SUBGERENCIA_GESTION_AMBIENTAL_ABANCAY",
            "SERVICIOS_PUBLICOS", "EMUSAP_ELECTRO_SUR_ESTE_ABANCAY",
            "MUNICIPALIDAD", "MESA_PARTES_MUNICIPALIDAD_ABANCAY"
    );

    public void derivarReporte(Reporte reporte) {
        if (reporte == null) {
            return;
        }

        String entidad = (reporte.getEntidadDestino() == null || reporte.getEntidadDestino().isBlank())
                ? "MUNICIPALIDAD"
                : reporte.getEntidadDestino().trim().toUpperCase();

        String canalDestino = CANALES_ENTIDAD.getOrDefault(entidad, "MESA_PARTES_MUNICIPALIDAD_ABANCAY");
        String prioridad = "ALTA".equalsIgnoreCase(reporte.getSeveridad()) ? "URGENTE" : "NORMAL";
        String codigoDerivacion = "DER-" + entidad + "-" + (reporte.getId() != null ? reporte.getId() : "0");

        reporte.setEstado("DERIVADO");

        String traza = "[Derivado a " + entidad + " | Canal: " + canalDestino
                + " | Prioridad: " + prioridad
                + " | Ticket: " + codigoDerivacion
                + " | " + Instant.now() + "]";

        String notaActual = reporte.getNotaAtencion();
        String notaFinal;
        if (notaActual == null || notaActual.isBlank()) {
            notaFinal = traza;
        } else {
            notaFinal = notaActual.trim() + " | " + traza;
        }

        if (notaFinal.length() > MAX_NOTA_LENGTH) {
            notaFinal = notaFinal.substring(0, MAX_NOTA_LENGTH);
        }

        reporte.setNotaAtencion(notaFinal);

        System.out.println(">>> DESPACHO AUTOMATICO: " + traza + " (Reporte ID: " + reporte.getId() + ")");
    }
}