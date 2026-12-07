import { Injectable } from '@angular/core';
import {
  CoordenadaAbancay,
  EstadisticasRadar,
  ReportePublico,
  ResumenEntidad,
} from '../models/alerta.models';

@Injectable({
  providedIn: 'root',
})
export class GeoAbancayService {
  readonly sectoresAbancay: readonly string[] = [
    'TODOS',
    'Centro / Díaz Bárcenas',
    'Tamburco',
    'Condebamba',
    'Patibamba',
    'Las Américas',
  ];

  /** Límites aproximados del área urbana de Abancay. */
  readonly limitesAbancay = {
    sur: -13.67,
    norte: -13.6,
    oeste: -72.92,
    este: -72.84,
  } as const;

  // Viewbox aproximado de Abancay: lon_min,lat_min,lon_max,lat_max
  private readonly viewboxAbancay = '-72.92,-13.67,-72.84,-13.60';

  private readonly coordsSectores: Record<string, CoordenadaAbancay> = {
    centro: { lat: -13.6339, lng: -72.8814 },
    peru: { lat: -13.6348, lng: -72.8809 },
    diaz: { lat: -13.6345, lng: -72.8825 },
    barcenas: { lat: -13.6345, lng: -72.8825 },
    seoane: { lat: -13.6358, lng: -72.8798 },
    micaela: { lat: -13.6312, lng: -72.8782 },
    tamburco: { lat: -13.6215, lng: -72.8685 },
    condebamba: { lat: -13.6395, lng: -72.8935 },
    patibamba: { lat: -13.6425, lng: -72.8735 },
    americas: { lat: -13.6295, lng: -72.8875 },
  };

  private readonly cacheGeocoding = new Map<string, CoordenadaAbancay>();

  async resolverCoordenadaAsync(
    reporte: ReportePublico,
    index: number,
  ): Promise<CoordenadaAbancay> {
    const rawUbicacion = (reporte.ubicacion || '').trim();

    // 1. Si ya viene como coordenadas numéricas (ej. ubicación en tiempo real de WhatsApp)
    const matchCoords = rawUbicacion.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
    if (matchCoords) {
      const lat = Number(matchCoords[1]);
      const lng = Number(matchCoords[2]);
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        return { lat, lng };
      }
    }

    // 2. Geocodificación en texto con Nominatim acotada a Abancay
    if (rawUbicacion.length >= 3) {
      const claveCache = rawUbicacion.toLowerCase();
      if (this.cacheGeocoding.has(claveCache)) {
        return this.cacheGeocoding.get(claveCache)!;
      }

      const sinNumero = rawUbicacion
        .replace(/\b\d+[a-zA-Z0-9-]*\b/g, '')
        .replace(/\s{2,}/g, ' ')
        .trim();
      const consultas = [rawUbicacion];
      if (sinNumero && sinNumero.toLowerCase() !== rawUbicacion.toLowerCase()) {
        consultas.push(sinNumero);
      }

      for (const qBase of consultas) {
        const coord = await this.consultarNominatim(qBase);
        if (coord) {
          this.cacheGeocoding.set(claveCache, coord);
          return coord;
        }
      }
    }

    // 3. Fallback determinista por diccionario de Abancay
    return this.resolverCoordenada(reporte, index);
  }

  private async consultarNominatim(textoDireccion: string): Promise<CoordenadaAbancay | null> {
    try {
      const q = encodeURIComponent(`${textoDireccion}, Abancay, Apurimac, Peru`);
      const url =
        `https://nominatim.openstreetmap.org/search?format=json&q=${q}` +
        `&viewbox=${this.viewboxAbancay}&bounded=1&limit=1`;

      const resp = await fetch(url, {
        headers: { 'Accept-Language': 'es' },
      });
      if (!resp.ok) return null;

      const data = await resp.json();
      if (!Array.isArray(data) || data.length === 0) return null;

      const lat = Number(data[0].lat);
      const lng = Number(data[0].lon);
      if (Number.isNaN(lat) || Number.isNaN(lng)) return null;

      return { lat, lng };
    } catch {
      return null;
    }
  }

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
        const radio = 0.0005 + (index % 3) * 0.0002;
        return {
          lat: base.lat + Math.sin(angulo) * radio,
          lng: base.lng + Math.cos(angulo) * radio,
        };
      }
    }

    const angulo = (index * 0.85) % (Math.PI * 2);
    const radio = 0.0008 + (index % 4) * 0.0003;
    return {
      lat: -13.6339 + Math.sin(angulo) * radio,
      lng: -72.8814 + Math.cos(angulo) * radio,
    };
  }

  /** Comprueba si una coordenada cae dentro del área urbana aproximada de Abancay. */
  estaDentroDeAbancay(lat: number, lng: number): boolean {
    return (
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      lat >= this.limitesAbancay.sur &&
      lat <= this.limitesAbancay.norte &&
      lng >= this.limitesAbancay.oeste &&
      lng <= this.limitesAbancay.este
    );
  }

  /** Devuelve el sector más cercano al pin, o null si está fuera del área urbana. */
  detectarSector(lat: number, lng: number): string | null {
    if (!this.estaDentroDeAbancay(lat, lng)) return null;

    const sectores: ReadonlyArray<{ nombre: string; coordenada: CoordenadaAbancay }> = [
      { nombre: 'Centro / Díaz Bárcenas', coordenada: this.coordsSectores['centro'] },
      { nombre: 'Tamburco', coordenada: this.coordsSectores['tamburco'] },
      { nombre: 'Condebamba', coordenada: this.coordsSectores['condebamba'] },
      { nombre: 'Patibamba', coordenada: this.coordsSectores['patibamba'] },
      { nombre: 'Las Américas', coordenada: this.coordsSectores['americas'] },
    ];

    let mejor: { nombre: string; distancia: number } | null = null;

    for (const sector of sectores) {
      const distancia = Math.hypot(lat - sector.coordenada.lat, lng - sector.coordenada.lng);
      if (!mejor || distancia < mejor.distancia) {
        mejor = { nombre: sector.nombre, distancia };
      }
    }

    return mejor && mejor.distancia <= 0.045 ? mejor.nombre : null;
  }

  /** Centro de referencia de un sector, útil para colocar el pin cuando aún no hay uno. */
  coordenadaDeSector(sector: string): CoordenadaAbancay | null {
    const clave = (sector || '').toLowerCase();

    if (clave.includes('centro') || clave.includes('diaz') || clave.includes('barcenas')) {
      return this.coordsSectores['centro'];
    }
    if (clave.includes('tamburco')) return this.coordsSectores['tamburco'];
    if (clave.includes('condebamba')) return this.coordsSectores['condebamba'];
    if (clave.includes('patibamba')) return this.coordsSectores['patibamba'];
    if (clave.includes('america')) return this.coordsSectores['americas'];

    return null;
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
        porcentaje: lista.length ? Math.round((cantidad / lista.length) * 100) : 0,
      }))
      .sort((a, b) => b.cantidad - a.cantidad);

    return {
      total: lista.length,
      activas: lista.filter((r) => r.estado === 'PENDIENTE' || r.estado === 'EN_REVISION').length,
      resueltas: lista.filter((r) => r.estado === 'RESUELTO').length,
      criticas: lista.filter((r) => r.severidad === 'ALTA' && r.estado !== 'RESUELTO').length,
      whatsappCount,
      webCount,
      porEntidad,
    };
  }
}
