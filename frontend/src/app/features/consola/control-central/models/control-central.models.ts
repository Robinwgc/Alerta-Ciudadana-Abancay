import type { EstadoConsola, ReporteBandeja, SeveridadConsola } from '../../../models/consola.models';

export type PresetRangoFecha = 'HOY' | '7D' | '30D' | 'PERSONALIZADO';
export type NivelSaturacion = 'NORMAL' | 'ALTA' | 'CRITICA';
export type ModoClasificacionIa = 'GEMINI' | 'FALLBACK';
export type TipoActorDescarte = 'IA' | 'USUARIO';
export type SentidoVariacion = 'SUBE' | 'BAJA' | 'NEUTRO';
export type PolaridadVariacion = 'POSITIVO' | 'NEGATIVO' | 'NEUTRO';
export type EscenarioDemoCentral = 'NORMAL' | 'SATURADA' | 'VACIO' | 'ERROR_PARCIAL';

export interface RangoFechasCentral {
  preset: PresetRangoFecha;
  desde: string; // YYYY-MM-DD
  hasta: string; // YYYY-MM-DD
}

export interface UmbralesSaturacion {
  abiertosAlta: number;
  abiertosCritica: number;
  horasPromedioAlta: number;
  horasPromedioCritica: number;
}

export interface VariacionKpi {
  porcentaje: number;
  sentido: SentidoVariacion;
  polaridad: PolaridadVariacion;
  texto: string;
}

export interface TarjetaKpiCentral {
  clave:
    | 'total'
    | 'pendientes'
    | 'tasaResolucion'
    | 'tiempoPromedio'
    | 'bajaVeracidad'
    | 'descartados';
  etiqueta: string;
  valor: number;
  decimales: number;
  sufijo: string;
  variacion: VariacionKpi;
}

export interface ResumenKpisCentral {
  totalReportes: number;
  pendientesSinAtender: number;
  tasaResolucion: number;
  tiempoPromedioHoras: number;
  bajaVeracidad: number;
  descartados: number;
  variaciones: {
    total: VariacionKpi;
    pendientes: VariacionKpi;
    tasaResolucion: VariacionKpi;
    tiempoPromedio: VariacionKpi;
    bajaVeracidad: VariacionKpi;
    descartados: VariacionKpi;
  };
}

export interface CargaEntidadItem {
  entidad: string;
  pendiente: number;
  derivado: number;
  enRevision: number;
  resuelto: number;
  abiertos: number;
  total: number;
  tiempoPromedioHoras: number;
  saturacion: NivelSaturacion;
}

export interface SerieTendenciaDia {
  fecha: string;
  etiqueta: string;
  recibidos: number;
  resueltos: number;
}

export interface DistribucionCategoriaItem {
  categoria: string;
  cantidad: number;
  porcentaje: number;
}

export interface ResumenSectorItem {
  sector: string;
  lat: number;
  lng: number;
  total: number;
  abiertos: number;
  resueltos: number;
  criticos: number;
  porcentaje: number;
}

export interface TendenciaYDistribucion {
  tendencia: SerieTendenciaDia[];
  categorias: DistribucionCategoriaItem[];
  sectores: ResumenSectorItem[];
}

export type EstadoAuditoria = EstadoConsola | 'DESCARTADO';

export interface ReporteAuditoria extends Omit<ReporteBandeja, 'estado'> {
  estado: EstadoAuditoria;
  modoClasificacion: ModoClasificacionIa;
  nivelVeracidad: 'MUY_BAJA' | 'BAJA';
  motivoBajaVeracidad: string;
  entidadSugerida: string;
}

export interface FiltrosAuditoria {
  busqueda: string;
  categoria: 'TODAS' | string;
  entidad: 'TODAS' | string;
  modoClasificacion: 'TODOS' | ModoClasificacionIa;
  desde: string | null;
  hasta: string | null;
}

export interface ConsultaAuditoria {
  filtros: FiltrosAuditoria;
  pagina: number;
  tamanio: number;
}

export interface ReporteDescartado extends Omit<ReporteBandeja, 'estado'> {
  estado: 'DESCARTADO';
  motivoDescarte: string;
  descartadoPorTipo: TipoActorDescarte;
  descartadoPorNombre: string;
  modoClasificacion: ModoClasificacionIa;
  fechaDescarte: string;
  comentarioDescarte: string;
}

export interface FiltrosDescartados {
  busqueda: string;
  entidad: 'TODAS' | string;
  actor: 'TODOS' | TipoActorDescarte;
}

export interface ConsultaDescartados {
  filtros: FiltrosDescartados;
  pagina: number;
  tamanio: number;
}

export interface PaginaResultado<T> {
  items: T[];
  total: number;
  pagina: number;
  tamanio: number;
}

export interface AccionAuditoriaPayload {
  id: number;
  accion: 'DESCARTAR' | 'RESTAURAR';
  comentario: string;
  motivo?: string;
}
