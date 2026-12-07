import { CheckCircle2, Flame, TriangleAlert, type LucideIconData } from 'lucide-angular';
import type { TonoSemantico } from '../../../../shared/constants/report.constants';
import type {
  FiltrosAuditoria,
  FiltrosDescartados,
  NivelSaturacion,
  PresetRangoFecha,
  RangoFechasCentral,
  UmbralesSaturacion,
} from '../models/control-central.models';

/**
 * Umbrales configurables para determinar la saturación de cada entidad.
 * Se evalúan de mayor a menor severidad (CRITICA -> ALTA -> NORMAL).
 */
export const UMBRALES_SATURACION_ENTIDAD: UmbralesSaturacion = {
  abiertosAlta: 5,
  abiertosCritica: 9,
  horasPromedioAlta: 10,
  horasPromedioCritica: 18,
};

export interface DefinicionSaturacion {
  nivel: NivelSaturacion;
  etiqueta: string;
  descripcion: string;
  icono: LucideIconData;
  tono: TonoSemantico;
}

export const DEFINICIONES_SATURACION: Readonly<Record<NivelSaturacion, DefinicionSaturacion>> = {
  NORMAL: {
    nivel: 'NORMAL',
    etiqueta: 'Carga normal',
    descripcion: 'Dentro de la capacidad operativa esperada.',
    icono: CheckCircle2,
    tono: 'success',
  },
  ALTA: {
    nivel: 'ALTA',
    etiqueta: 'Carga alta',
    descripcion: 'Supera el umbral preventivo de atención.',
    icono: TriangleAlert,
    tono: 'warning',
  },
  CRITICA: {
    nivel: 'CRITICA',
    etiqueta: 'Carga crítica',
    descripcion: 'Requiere redistribución o refuerzo inmediato.',
    icono: Flame,
    tono: 'critical',
  },
};

export const ENTIDADES_CONTROL_CENTRAL = [
  'SERENAZGO',
  'PNP',
  'LIMPIEZA_PUBLICA',
  'MUNICIPALIDAD',
  'SERVICIOS_PUBLICOS',
] as const;

export interface OpcionPresetFecha {
  valor: PresetRangoFecha;
  etiqueta: string;
}

export const OPCIONES_RANGO_FECHA: readonly OpcionPresetFecha[] = [
  { valor: 'HOY', etiqueta: 'Hoy' },
  { valor: '7D', etiqueta: '7 días' },
  { valor: '30D', etiqueta: '30 días' },
  { valor: 'PERSONALIZADO', etiqueta: 'Personalizado' },
];

export const FILTROS_AUDITORIA_INICIALES: FiltrosAuditoria = {
  busqueda: '',
  categoria: 'TODAS',
  entidad: 'TODAS',
  modoClasificacion: 'TODOS',
  desde: null,
  hasta: null,
};

export const FILTROS_DESCARTADOS_INICIALES: FiltrosDescartados = {
  busqueda: '',
  entidad: 'TODAS',
  actor: 'TODOS',
};

export const INTERVALO_AUTOACTUALIZACION_MS = 60_000;
export const TAMANIOS_TABLA_CENTRAL = [5, 10, 20] as const;

export function calcularNivelSaturacion(
  abiertos: number,
  horasPromedio: number,
  umbrales: UmbralesSaturacion = UMBRALES_SATURACION_ENTIDAD,
): NivelSaturacion {
  if (abiertos >= umbrales.abiertosCritica || horasPromedio >= umbrales.horasPromedioCritica) {
    return 'CRITICA';
  }
  if (abiertos >= umbrales.abiertosAlta || horasPromedio >= umbrales.horasPromedioAlta) {
    return 'ALTA';
  }
  return 'NORMAL';
}

export function construirRangoPreset(preset: PresetRangoFecha): RangoFechasCentral {
  const hoy = new Date();
  const hasta = isoFechaLocal(hoy);
  const inicio = new Date(hoy);

  if (preset === '7D') {
    inicio.setDate(hoy.getDate() - 6);
  } else if (preset === '30D') {
    inicio.setDate(hoy.getDate() - 29);
  }

  return {
    preset,
    desde: isoFechaLocal(inicio),
    hasta,
  };
}

export function isoFechaLocal(fecha: Date): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}
