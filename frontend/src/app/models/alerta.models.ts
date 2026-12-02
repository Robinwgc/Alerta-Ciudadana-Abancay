export interface ReportePublico {
  id: number;
  categoria: string;
  severidad: string;
  entidadDestino: string;
  ubicacion: string;
  descripcion: string;
  imagenUrl: string | null;
  canal: string;
  scoreVeracidad: number;
  estado: string;
  publico?: boolean;
  notaAtencion?: string | null;
  creadoEn: string;
}

export interface ReporteDetalle extends ReportePublico {
  origenContacto: string | null;
  notaAtencion: string | null;
  publico: boolean;
}

export interface ReporteRequest {
  descripcion: string;
  ubicacion?: string;
  imagenUrl?: string;
  canal: 'WEB' | 'WHATSAPP';
  origenContacto?: string;
}

export interface LoginResponse {
  token: string;
  id: number;
  nombre: string;
  email: string;
  rol: 'SUPER_ADMIN' | 'OPERADOR_ENTIDAD';
  entidadAsignada: string;
}

export interface CoordenadaAbancay {
  lat: number;
  lng: number;
}

export interface ResumenEntidad {
  entidad: string;
  cantidad: number;
  porcentaje: number;
}

export interface EstadisticasRadar {
  total: number;
  activas: number;
  resueltas: number;
  criticas: number;
  whatsappCount: number;
  webCount: number;
  porEntidad: ResumenEntidad[];
}

export interface EvidenciaModal {
  url: string;
  descripcion: string;
}