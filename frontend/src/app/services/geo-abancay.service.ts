import { Injectable } from '@angular/core';
import {
  CoordenadaAbancay,
  EstadisticasRadar,
  ReportePublico,
  ResumenEntidad
} from '../models/alerta.models';

@Injectable({
  providedIn: 'root'
})
export class GeoAbancayService {
  readonly sectoresAbancay: readonly string[] = [
    'TODOS',
    'Centro / Díaz Bárcenas',
    'Tamburco',
    'Condebamba',
    'Patibamba',
    'Las Américas'
  ];

  private readonly coordsSectores: Record<string, CoordenadaAbancay> = {
    centro: { lat: -13.6339, lng: -72.8814 },
    diaz: { lat: -13.6345, lng: -72.8825 },
    seoane: { lat: -13.6358, lng: -72.8798 },
    micaela: { lat: -13.6312, lng: -72.8782 },
    tamburco: { lat: -13.6215, lng: -72.8685 },
    condebamba: { lat: -13.6395, lng: -72.8935 },
    patibamba: { lat: -13.6425, lng: -72.8735 },
    americas: { lat: -13.6295, lng: -72.8875 }
  };

  resolverCoordenada(reporte: ReportePublico, index: number): CoordenadaAbancay {
    const rawUbicacion = (reporte.ubicacion || '').trim();
    const matchCoords = rawUbicacion.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
    if (matchCoords) {
      const lat = Number(matchCoords[1]);
      const lng = Number(matchCoords[2]);
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        return { lat, lng };
      }
    }

    const texto = `${rawUbicacion} ${reporte.descripcion || ''}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    for (const [clave, base] of Object.entries(this.coordsSectores)) {
      if (texto.includes(clave)) {
        const angulo = (index * 1.1) % (Math.PI * 2);
        const radio = 0.0012 + (index % 3) * 0.0006;
        return {
          lat: base.lat + Math.sin(angulo) * radio,
          lng: base.lng + Math.cos(angulo) * radio
        };
      }
    }

    const angulo = (index * 0.85) % (Math.PI * 2);
    const radio = 0.0015 + (index % 5) * 0.0008;
    return {
      lat: -13.6339 + Math.sin(angulo) * radio,
      lng: -72.8814 + Math.cos(angulo) * radio
    };
  }

  calcularEstadisticas(lista: ReportePublico[]): EstadisticasRadar {
    const porEntidadMap = new Map<string, number>();
    let whatsappCount = 0;
    let webCount = 0;

    for (const r of lista) {
      const ent = r.entidadDestino || 'SIN_ASIGNAR';
      porEntidadMap.set(ent, (porEntidadMap.get(ent) || 0) + 1);
      if ((r.canal || '').toUpperCase() === 'WHATSAPP') {
        whatsappCount++;
      } else {
        webCount++;
      }
    }

    const porEntidad: ResumenEntidad[] = Array.from(porEntidadMap.entries())
      .map(([entidad, cantidad]) => ({
        entidad,
        cantidad,
        porcentaje: lista.length ? Math.round((cantidad / lista.length) * 100) : 0
      }))
      .sort((a, b) => b.cantidad - a.cantidad);

    return {
      total: lista.length,
      activas: lista.filter((r) => r.estado === 'PENDIENTE' || r.estado === 'EN_REVISION').length,
      resueltas: lista.filter((r) => r.estado === 'RESUELTO').length,
      criticas: lista.filter((r) => r.severidad === 'ALTA' && r.estado !== 'RESUELTO').length,
      whatsappCount,
      webCount,
      porEntidad
    };
  }
}