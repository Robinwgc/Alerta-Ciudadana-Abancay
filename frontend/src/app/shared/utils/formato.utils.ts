const FORMATO_FECHA_HORA = new Intl.DateTimeFormat('es-PE', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
});

const FORMATO_FECHA = new Intl.DateTimeFormat('es-PE', {
  day: '2-digit',
  month: 'short',
  year: 'numeric'
});

/** Convierte un texto libre en una clave estable: "En revisión" -> "EN_REVISION". */
export function normalizarClave(valor: string | null | undefined): string {
  return (valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/** Etiqueta legible para valores que no tengan una definición semántica propia. */
export function formatearEtiqueta(valor: string | null | undefined): string {
  const texto = (valor ?? '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  if (!texto) return 'Sin información';

  return texto.replace(/\b\p{L}/gu, (letra) => letra.toLocaleUpperCase('es-PE'));
}

/** Fecha y hora en formato peruano. Devuelve un texto seguro ante valores inválidos. */
export function formatearFechaHora(valor: string | Date | null | undefined): string {
  const fecha = convertirFecha(valor);
  return fecha ? FORMATO_FECHA_HORA.format(fecha) : 'Fecha por confirmar';
}

/** Fecha corta en formato peruano. Devuelve un texto seguro ante valores inválidos. */
export function formatearFecha(valor: string | Date | null | undefined): string {
  const fecha = convertirFecha(valor);
  return fecha ? FORMATO_FECHA.format(fecha) : 'Fecha por confirmar';
}

function convertirFecha(valor: string | Date | null | undefined): Date | null {
  if (!valor) return null;
  const fecha = valor instanceof Date ? valor : new Date(valor);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}
