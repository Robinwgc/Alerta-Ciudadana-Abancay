import type { TonoSemantico } from '../../../../shared/constants/report.constants';

export interface PaletaGrafico {
  texto: string;
  textoSecundario: string;
  textoSuave: string;
  borde: string;
  fondoTooltip: string;
  superficie: string;
  tonos: Record<TonoSemantico, string>;
  tonosSuaves: Record<TonoSemantico, string>;
}

/**
 * Lee los tokens `--ac-*` activos del DOM para que Chart.js refleje exactamente
 * el tema claro u oscuro sin duplicar paletas ni valores hexadecimales.
 */
export function leerPaletaGrafico(): PaletaGrafico {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return paletaPorDefecto();
  }

  const estilos = getComputedStyle(document.documentElement);
  const leer = (nombre: string, respaldo: string): string =>
    estilos.getPropertyValue(nombre).trim() || respaldo;

  return {
    texto: leer('--ac-text', '#23201b'),
    textoSecundario: leer('--ac-text-secondary', '#4c463b'),
    textoSuave: leer('--ac-text-muted', '#675f52'),
    borde: leer('--ac-border', '#e3ded3'),
    fondoTooltip: leer('--ac-surface-raised', '#ffffff'),
    superficie: leer('--ac-surface', '#ffffff'),
    tonos: {
      primary: leer('--ac-tone-primary', '#1d574f'),
      neutral: leer('--ac-tone-neutral', '#5d5549'),
      info: leer('--ac-tone-info', '#3f4b9e'),
      accent: leer('--ac-tone-accent', '#8a5a0a'),
      success: leer('--ac-tone-success', '#2d6a4d'),
      warning: leer('--ac-tone-warning', '#9a4c0a'),
      critical: leer('--ac-tone-critical', '#a71913'),
    },
    tonosSuaves: {
      primary: leer('--ac-tone-primary-soft', '#e4f1ed'),
      neutral: leer('--ac-tone-neutral-soft', '#f0ede6'),
      info: leer('--ac-tone-info-soft', '#eceefb'),
      accent: leer('--ac-tone-accent-soft', '#f7edd8'),
      success: leer('--ac-tone-success-soft', '#e4f1ea'),
      warning: leer('--ac-tone-warning-soft', '#fbebd9'),
      critical: leer('--ac-tone-critical-soft', '#fbe7e5'),
    },
  };
}

function paletaPorDefecto(): PaletaGrafico {
  return {
    texto: '#23201b',
    textoSecundario: '#4c463b',
    textoSuave: '#675f52',
    borde: '#e3ded3',
    fondoTooltip: '#ffffff',
    superficie: '#ffffff',
    tonos: {
      primary: '#1d574f',
      neutral: '#5d5549',
      info: '#3f4b9e',
      accent: '#8a5a0a',
      success: '#2d6a4d',
      warning: '#9a4c0a',
      critical: '#a71913',
    },
    tonosSuaves: {
      primary: '#e4f1ed',
      neutral: '#f0ede6',
      info: '#eceefb',
      accent: '#f7edd8',
      success: '#e4f1ea',
      warning: '#fbebd9',
      critical: '#fbe7e5',
    },
  };
}
