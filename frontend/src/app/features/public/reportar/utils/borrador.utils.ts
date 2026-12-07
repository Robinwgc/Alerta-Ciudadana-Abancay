import { CLAVE_BORRADOR } from '../data/reportar.constants';
import type {
  BorradorReporteCiudadano,
  CategoriaCiudadana,
} from '../models/reporte-ciudadano.models';

const CATEGORIAS: ReadonlySet<string> = new Set<CategoriaCiudadana>([
  'SEGURIDAD',
  'LIMPIEZA',
  'VIALIDAD',
  'SERVICIOS',
  'OTRO',
]);

export function leerBorrador(): BorradorReporteCiudadano | null {
  if (typeof localStorage === 'undefined') return null;

  try {
    const crudo = localStorage.getItem(CLAVE_BORRADOR);
    if (!crudo) return null;

    const datos: unknown = JSON.parse(crudo);
    if (!esBorradorValido(datos)) {
      localStorage.removeItem(CLAVE_BORRADOR);
      return null;
    }

    return datos;
  } catch {
    return null;
  }
}

export function guardarBorrador(borrador: BorradorReporteCiudadano): void {
  if (typeof localStorage === 'undefined') return;

  try {
    localStorage.setItem(CLAVE_BORRADOR, JSON.stringify(borrador));
  } catch {
    // El almacenamiento puede estar lleno o bloqueado; el formulario sigue funcionando.
  }
}

export function eliminarBorrador(): void {
  if (typeof localStorage === 'undefined') return;

  try {
    localStorage.removeItem(CLAVE_BORRADOR);
  } catch {
    // Sin acción: el borrador se descartará en la próxima limpieza.
  }
}

function esBorradorValido(datos: unknown): datos is BorradorReporteCiudadano {
  if (!datos || typeof datos !== 'object') return false;

  const borrador = datos as Partial<BorradorReporteCiudadano>;

  return (
    borrador.version === 1 &&
    typeof borrador.actualizadoEn === 'string' &&
    typeof borrador.paso === 'number' &&
    (borrador.categoria === null ||
      (typeof borrador.categoria === 'string' && CATEGORIAS.has(borrador.categoria))) &&
    typeof borrador.descripcion === 'string' &&
    typeof borrador.nombre === 'string' &&
    typeof borrador.telefono === 'string' &&
    (borrador.lat === null || typeof borrador.lat === 'number') &&
    (borrador.lng === null || typeof borrador.lng === 'number') &&
    typeof borrador.sector === 'string' &&
    typeof borrador.referencia === 'string'
  );
}
