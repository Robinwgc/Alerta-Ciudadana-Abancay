package com.alerta.backend.mapper;

import com.alerta.backend.dto.ReporteDetalleResponse;
import com.alerta.backend.dto.ReportePublicoResponse;
import com.alerta.backend.entity.Reporte;

/** Convierte la entidad persistida en las distintas respuestas de la API. */
public final class ReporteMapper {
    private ReporteMapper() {}

    public static ReportePublicoResponse publico(Reporte r) {
        return publico(r, r.getImagenUrl());
    }

    public static ReportePublicoResponse publico(Reporte r, String evidencias) {
        return new ReportePublicoResponse(r.getId(), r.getCategoria(), r.getSeveridad(), r.getEntidadDestino(),
                r.getUbicacion(), r.getDescripcion(), evidencias, r.getCanal(), r.getScoreVeracidad(),
                r.getEstado(), Boolean.TRUE.equals(r.getPublico()), r.getCreadoEn());
    }

    public static ReporteDetalleResponse detalle(Reporte r, String evidencias) {
        return new ReporteDetalleResponse(r.getId(), r.getCategoria(), r.getSeveridad(), r.getEntidadDestino(),
                r.getUbicacion(), r.getDescripcion(), evidencias, r.getCanal(), r.getOrigenContacto(),
                r.getScoreVeracidad(), r.getEstado(), r.getNotaAtencion(), Boolean.TRUE.equals(r.getPublico()),
                r.getCreadoEn());
    }
}
