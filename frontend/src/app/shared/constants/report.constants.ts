import {
  BadgeCheck,
  Ban,
  Building2,
  CircleAlert,
  CircleCheckBig,
  CircleQuestionMark,
  Clock3,
  Equal,
  Landmark,
  ScanSearch,
  Send,
  Shield,
  ShieldCheck,
  TrafficCone,
  Trash2,
  TriangleAlert,
  Wrench
} from 'lucide-angular';
import type { LucideIconData } from 'lucide-angular';
import { formatearEtiqueta, normalizarClave } from '../utils/formato.utils';

export type TonoSemantico =
  | 'primary'
  | 'neutral'
  | 'info'
  | 'accent'
  | 'success'
  | 'warning'
  | 'critical';

export interface DefinicionSemantica {
  clave: string;
  etiqueta: string;
  descripcion: string;
  icono: LucideIconData;
  tono: TonoSemantico;
}

/**
 * Estados reales del reporte según el contrato actual del backend.
 * El color siempre acompaña a un texto e icono; nunca es la única señal.
 */
export const ESTADOS_REPORTE: Record<string, DefinicionSemantica> = {
  PENDIENTE: {
    clave: 'PENDIENTE',
    etiqueta: 'Pendiente',
    descripcion: 'El reporte fue recibido y espera revisión.',
    icono: Clock3,
    tono: 'warning'
  },
  EN_REVISION: {
    clave: 'EN_REVISION',
    etiqueta: 'En revisión',
    descripcion: 'El equipo verifica la información y la evidencia.',
    icono: ScanSearch,
    tono: 'info'
  },
  DERIVADO: {
    clave: 'DERIVADO',
    etiqueta: 'Derivado',
    descripcion: 'Fue enviado a la entidad competente para su atención.',
    icono: Send,
    tono: 'primary'
  },
  RESUELTO: {
    clave: 'RESUELTO',
    etiqueta: 'Resuelto',
    descripcion: 'La incidencia fue atendida y cerrada.',
    icono: CircleCheckBig,
    tono: 'success'
  },
  DESCARTADO: {
    clave: 'DESCARTADO',
    etiqueta: 'Descartado',
    descripcion: 'No se encontró evidencia suficiente o el caso está duplicado.',
    icono: Ban,
    tono: 'neutral'
  }
};

export const SEVERIDADES_REPORTE: Record<string, DefinicionSemantica> = {
  ALTA: {
    clave: 'ALTA',
    etiqueta: 'Alta',
    descripcion: 'Puede comprometer la seguridad o afectar a varias personas.',
    icono: TriangleAlert,
    tono: 'critical'
  },
  MEDIA: {
    clave: 'MEDIA',
    etiqueta: 'Media',
    descripcion: 'Requiere atención oportuna, sin riesgo inmediato.',
    icono: CircleAlert,
    tono: 'warning'
  },
  BAJA: {
    clave: 'BAJA',
    etiqueta: 'Baja',
    descripcion: 'Molestia menor o mejora urbana de baja urgencia.',
    icono: Equal,
    tono: 'neutral'
  }
};

export const ENTIDADES_REPORTE: Record<string, DefinicionSemantica> = {
  SERENAZGO: {
    clave: 'SERENAZGO',
    etiqueta: 'Serenazgo',
    descripcion: 'Seguridad ciudadana municipal.',
    icono: ShieldCheck,
    tono: 'info'
  },
  PNP: {
    clave: 'PNP',
    etiqueta: 'PNP',
    descripcion: 'Policía Nacional del Perú.',
    icono: BadgeCheck,
    tono: 'primary'
  },
  LIMPIEZA_PUBLICA: {
    clave: 'LIMPIEZA_PUBLICA',
    etiqueta: 'Limpieza pública',
    descripcion: 'Recolección de residuos y limpieza de espacios públicos.',
    icono: Trash2,
    tono: 'success'
  },
  MUNICIPALIDAD: {
    clave: 'MUNICIPALIDAD',
    etiqueta: 'Municipalidad',
    descripcion: 'Gestión municipal y obras públicas.',
    icono: Landmark,
    tono: 'accent'
  },
  SERVICIOS_PUBLICOS: {
    clave: 'SERVICIOS_PUBLICOS',
    etiqueta: 'Servicios públicos',
    descripcion: 'Agua, desagüe, alumbrado y otros servicios básicos.',
    icono: Wrench,
    tono: 'warning'
  },
  OTRO: {
    clave: 'OTRO',
    etiqueta: 'Otra entidad',
    descripcion: 'Pendiente de asignación a una entidad competente.',
    icono: Building2,
    tono: 'neutral'
  }
};

export const CATEGORIAS_REPORTE: Record<string, DefinicionSemantica> = {
  SEGURIDAD: {
    clave: 'SEGURIDAD',
    etiqueta: 'Seguridad',
    descripcion: 'Incidentes que afectan la seguridad ciudadana.',
    icono: Shield,
    tono: 'info'
  },
  LIMPIEZA: {
    clave: 'LIMPIEZA',
    etiqueta: 'Limpieza',
    descripcion: 'Residuos, basura acumulada y limpieza de espacios.',
    icono: Trash2,
    tono: 'success'
  },
  VIALIDAD: {
    clave: 'VIALIDAD',
    etiqueta: 'Vialidad',
    descripcion: 'Tránsito, calles, veredas y señalización.',
    icono: TrafficCone,
    tono: 'warning'
  },
  SERVICIOS: {
    clave: 'SERVICIOS',
    etiqueta: 'Servicios',
    descripcion: 'Agua, desagüe, alumbrado y servicios básicos.',
    icono: Wrench,
    tono: 'primary'
  },
  OTRO: {
    clave: 'OTRO',
    etiqueta: 'Otros',
    descripcion: 'Incidencias que no encajan en las categorías anteriores.',
    icono: CircleQuestionMark,
    tono: 'neutral'
  }
};

/** Etapas visibles del flujo principal. DESCARTADO se representa como salida lateral. */
export interface EtapaReporte {
  estado: string;
  etiqueta: string;
}

export const ETAPAS_REPORTE: readonly EtapaReporte[] = [
  { estado: 'PENDIENTE', etiqueta: 'Recibido' },
  { estado: 'EN_REVISION', etiqueta: 'En revisión' },
  { estado: 'DERIVADO', etiqueta: 'Derivado' },
  { estado: 'RESUELTO', etiqueta: 'Resuelto' }
];

export const ESTADOS_DISPONIBLES: readonly DefinicionSemantica[] = Object.values(ESTADOS_REPORTE);
export const SEVERIDADES_DISPONIBLES: readonly DefinicionSemantica[] =
  Object.values(SEVERIDADES_REPORTE);
export const ENTIDADES_DISPONIBLES: readonly DefinicionSemantica[] = Object.values(ENTIDADES_REPORTE);
export const CATEGORIAS_DISPONIBLES: readonly DefinicionSemantica[] =
  Object.values(CATEGORIAS_REPORTE);

export function obtenerEstado(valor: string | null | undefined): DefinicionSemantica {
  return buscarDefinicion(ESTADOS_REPORTE, valor, CircleQuestionMark, 'Estado desconocido');
}

export function obtenerSeveridad(valor: string | null | undefined): DefinicionSemantica {
  return buscarDefinicion(SEVERIDADES_REPORTE, valor, CircleAlert, 'Sin severidad');
}

export function obtenerEntidad(valor: string | null | undefined): DefinicionSemantica {
  return buscarDefinicion(ENTIDADES_REPORTE, valor, Building2, 'Entidad por asignar');
}

export function obtenerCategoria(valor: string | null | undefined): DefinicionSemantica {
  return buscarDefinicion(CATEGORIAS_REPORTE, valor, CircleQuestionMark, 'Incidencia general');
}

function buscarDefinicion(
  mapa: Record<string, DefinicionSemantica>,
  valor: string | null | undefined,
  iconoRespaldo: LucideIconData,
  etiquetaRespaldo: string
): DefinicionSemantica {
  const clave = normalizarClave(valor);
  return (
    mapa[clave] ?? {
      clave: clave || 'DESCONOCIDO',
      etiqueta: formatearEtiqueta(valor) || etiquetaRespaldo,
      descripcion: 'Información pendiente de clasificación.',
      icono: iconoRespaldo,
      tono: 'neutral'
    }
  );
}
