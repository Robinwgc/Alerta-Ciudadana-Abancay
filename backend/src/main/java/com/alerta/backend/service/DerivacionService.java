package com.alerta.backend.service;

import com.alerta.backend.entity.Reporte;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Service
public class DerivacionService {

    public void derivarReporte(Reporte reporte) {
        if (reporte == null) {
            return;
        }

        String entidad = (reporte.getEntidadDestino() == null || reporte.getEntidadDestino().isBlank())
                ? "MUNICIPALIDAD"
                : reporte.getEntidadDestino().trim().toUpperCase();

        reporte.setEstado("POR_REVISAR".equals(entidad) ? "PENDIENTE" : "CLASIFICADO");
        System.out.println(">>> CLASIFICACION: entidad sugerida " + entidad
                + " | no se envio aviso a la entidad | " + Instant.now()
                + " | reporte #" + reporte.getId());
    }
}
