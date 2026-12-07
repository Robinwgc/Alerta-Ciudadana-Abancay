import type { ReportePublico } from '../../../../models/alerta.models';

/** Reporte enriquecido para el radar: conserva el contrato público y agrega datos de mapa. */
export interface ReporteRadar extends ReportePublico {
  lat: number;
  lng: number;
  sector: string;
  evidencias: string[];
  actualizadoEn: string | null;
  resueltoEn: string | null;
  notaAtencion: string | null;
}

export interface FiltrosRadar {
  sector: string;
  categoria: string;
  entidad: string;
  estado: string;
}

export type ClaveFiltro = keyof FiltrosRadar;

export const FILTROS_RADAR_INICIALES: FiltrosRadar = {
  sector: 'TODOS',
  categoria: 'TODAS',
  entidad: 'TODAS',
  estado: 'TODOS'
};

export interface OpcionFiltro {
  valor: string;
  etiqueta: string;
}

export type OpcionesFiltros = Record<ClaveFiltro, OpcionFiltro[]>;

export type OrdenRadar = 'RECIENTES' | 'PRIORIDAD';

export interface MetricasRadar {
  total: number;
  resueltos: number;
  tiempoPromedioHoras: number | null;
  porcentajeResolucion: number;
}

export type OrigenDatosRadar = 'api' | 'demo';

export interface ResultadoRadar {
  reportes: ReporteRadar[];
  origen: OrigenDatosRadar;
}

export type PosicionBottomSheet = 'cerrado' | 'medio' | 'completo';
