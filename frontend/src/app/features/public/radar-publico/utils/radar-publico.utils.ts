import type { LucideIconData } from 'lucide-angular';
import type { ReporteRadar } from '../models/radar-publico.models';

/**
 * Lucide entrega sus iconos como nodos [etiqueta, atributos]. Los marcadores de
 * Leaflet se construyen con HTML dinámico, fuera de una plantilla Angular, así
 * que necesitamos serializar el icono a SVG.
 */
export function iconoSvg(icono: LucideIconData, tamano = 16, grosor = 2): string {
  const nodos = icono
    .map(([etiqueta, atributos]) => {
      const attrs = Object.entries(atributos)
        .map(([clave, valor]) => `${clave}="${String(valor)}"`)
        .join(' ');
      return `<${etiqueta} ${attrs}></${etiqueta}>`;
    })
    .join('');

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${tamano}" height="${tamano}" ` +
    `viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${grosor}" ` +
    `stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">` +
    `${nodos}</svg>`
  );
}

/** Evita inyectar HTML de terceros en popups de Leaflet. */
export function escaparHtml(valor: string | null | undefined): string {
  return (valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function primerImagen(reporte: ReporteRadar): string | null {
  return reporte.evidencias.find(Boolean) ?? null;
}

export function numeroVisible(valor: number): string {
  return new Intl.NumberFormat('es-PE').format(valor);
}

export function prefiereMenosMovimiento(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}
