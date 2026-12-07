/** Contratos de la consola operativa. La capa visual no conoce al backend directamente. */

export type RolConsola = 'SUPER_ADMIN' | 'OPERADOR_ENTIDAD';
export type EstadoConsola = 'PENDIENTE' | 'DERIVADO' | 'EN_REVISION' | 'RESUELTO';
export type SeveridadConsola = 'ALTA' | 'MEDIA' | 'BAJA';
export type OrdenBandeja = 'RECIENTES' | 'ANTIGUOS' | 'SEVERIDAD';
export type CanalReporte = 'WEB' | 'WHATSAPP';

export interface OperadorConsola {
  id: number;
  nombre: string;
  email: string;
  rol: RolConsola;
  entidadAsignada: string;
}

export interface SesionConsola {
  token: string;
  operador: OperadorConsola;
  iniciadaEn: string;
}

export interface ReporteBandeja {
  id: number;
  codigo: string;
  categoria: string;
  descripcion: string;
  sector: string;
  entidadDestino: string;
  estado: EstadoConsola;
  severidad: SeveridadConsola;
  creadoEn: string;
  actualizadoEn: string;
  lat: number;
  lng: number;
  evidencias: string[];
  /** Apoyo automático; nunca reemplaza la verificación humana. */
  scoreVeracidad: number;
  clasificacionIa: string;
  canal: CanalReporte;
  notaAtencion: string | null;
  publico: boolean;
}

export interface FiltrosBandeja {
  busqueda: string;
  estado: 'TODOS' | EstadoConsola;
  categoria: 'TODAS' | string;
  sector: 'TODOS' | string;
  severidad: 'TODAS' | SeveridadConsola;
  desde: string | null;
  hasta: string | null;
}

export interface ConsultaBandeja {
  filtros: FiltrosBandeja;
  pagina: number;
  tamanio: number;
  orden: OrdenBandeja;
}

export interface PaginaBandeja<T> {
  items: T[];
  total: number;
  pagina: number;
  tamanio: number;
}

export interface ResumenBandeja {
  pendiente: number;
  derivado: number;
  enRevision: number;
  resuelto: number;
  criticos: number;
  total: number;
}

export interface ActualizacionAtencion {
  id: number;
  estado: EstadoConsola;
  comentario: string;
}

export interface NuevosReportes {
  cantidad: number;
  ultimoId: number | null;
}

export interface ReglasTransicion {
  /** Solo permite avanzar al siguiente estado definido. */
  permitirSaltos: boolean;
  /** Habilita volver a una etapa anterior. */
  permitirRetroceso: boolean;
}

export interface OpcionEstado {
  valor: EstadoConsola;
  etiqueta: string;
}
