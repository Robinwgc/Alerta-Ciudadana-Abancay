import type { EtapaReporte } from '../../../shared/constants/report.constants';
import { normalizarClave } from '../../../shared/utils/formato.utils';
import type {
  EstadoConsola,
  FiltrosBandeja,
  OpcionEstado,
  ReglasTransicion,
} from '../models/consola.models';

/**
 * Orden operativo solicitado para la consola:
 * PENDIENTE → DERIVADO → EN_REVISION → RESUELTO.
 *
 * El radar público conserva su propio orden (revisión antes de derivación),
 * por eso la consola define sus etapas y no reutiliza ETAPAS_REPORTE.
 */
export const ESTADOS_CONSULA: readonly EstadoConsola[] = [
  'PENDIENTE',
  'DERIVADO',
  'EN_REVISION',
  'RESUELTO',
];

export const ETAPAS_CONSULA: readonly EtapaReporte[] = [
  { estado: 'PENDIENTE', etiqueta: 'Recibido' },
  { estado: 'DERIVADO', etiqueta: 'Derivado' },
  { estado: 'EN_REVISION', etiqueta: 'En revisión' },
  { estado: 'RESUELTO', etiqueta: 'Resuelto' },
];

/**
 * Transiciones válidas por defecto. Para cambiar las reglas de la institución
 * basta con modificar este mapa o llamar a `opcionesSiguientes` con otras
 * `ReglasTransicion`; la UI y la validación del formulario usan la misma fuente.
 */
export const TRANSICIONES_CONSULA: Readonly<Record<EstadoConsola, readonly EstadoConsola[]>> = {
  PENDIENTE: ['DERIVADO'],
  DERIVADO: ['EN_REVISION'],
  EN_REVISION: ['RESUELTO'],
  RESUELTO: [],
};

/** Configuración documentada de las reglas alternativas. */
export const REGLAS_TRANSICION_PREDETERMINADAS: ReglasTransicion = {
  permitirSaltos: false,
  permitirRetroceso: false,
};

export const ETIQUETAS_ESTADO_CONSULA: Readonly<Record<EstadoConsola, string>> = {
  PENDIENTE: 'Pendiente',
  DERIVADO: 'Derivado',
  EN_REVISION: 'En revisión',
  RESUELTO: 'Resuelto',
};

export const FILTROS_BANDEJA_INICIALES: FiltrosBandeja = {
  busqueda: '',
  estado: 'TODOS',
  categoria: 'TODAS',
  sector: 'TODOS',
  severidad: 'TODAS',
  desde: null,
  hasta: null,
};

export const TAMANIOS_PAGINA = [6, 10, 20] as const;

export const SECTORES_CONSULA = [
  'Centro / Díaz Bárcenas',
  'Tamburco',
  'Condebamba',
  'Patibamba',
  'Las Américas',
] as const;

/** Devuelve las transiciones permitidas según la configuración elegida. */
export function opcionesSiguientes(
  estado: string,
  reglas: ReglasTransicion = REGLAS_TRANSICION_PREDETERMINADAS,
): OpcionEstado[] {
  const clave = normalizarClave(estado) as EstadoConsola;
  const indice = ESTADOS_CONSULA.indexOf(clave);

  if (indice < 0) return [];

  let destinos: readonly EstadoConsola[];

  if (reglas.permitirSaltos || reglas.permitirRetroceso) {
    destinos = ESTADOS_CONSULA.filter((candidato, posicion) => {
      if (candidato === clave) return false;
      if (reglas.permitirSaltos && !reglas.permitirRetroceso) return posicion > indice;
      if (reglas.permitirRetroceso && !reglas.permitirSaltos) return posicion < indice;
      return true;
    });
  } else {
    destinos = TRANSICIONES_CONSULA[clave] ?? [];
  }

  return destinos.map((valor) => ({
    valor,
    etiqueta: ETIQUETAS_ESTADO_CONSULA[valor],
  }));
}

export function esEstadoConsola(valor: string | null | undefined): valor is EstadoConsola {
  return ESTADOS_CONSULA.includes(normalizarClave(valor) as EstadoConsola);
}
