import { MAX_BYTES_IMAGEN } from '../data/reportar.constants';

const LADO_MAXIMO = 1600;
const CALIDAD_JPEG = 0.82;
const TIPOS_SIN_OPTIMIZAR = new Set(['image/gif', 'image/svg+xml']);

export function formatearBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function esImagenPermitida(archivo: File): boolean {
  return archivo.type.startsWith('image/');
}

export function superaPesoMaximo(archivo: File): boolean {
  return archivo.size > MAX_BYTES_IMAGEN;
}

/**
 * Reduce la foto en el navegador antes de enviarla.
 * No usa librerías externas: canvas + createImageBitmap/Image.
 * Si el navegador no puede decodificarla (por ejemplo HEIC), devuelve el original.
 */
export async function optimizarImagen(archivo: File): Promise<File> {
  if (!esImagenPermitida(archivo) || TIPOS_SIN_OPTIMIZAR.has(archivo.type)) {
    return archivo;
  }

  const imagen = await cargarImagen(archivo);
  if (!imagen) return archivo;

  try {
    const anchoOriginal = imagen.ancho;
    const altoOriginal = imagen.alto;
    const escala = Math.min(1, LADO_MAXIMO / Math.max(anchoOriginal, altoOriginal));

    if (escala === 1 && archivo.size <= 900 * 1024) {
      return archivo;
    }

    const ancho = Math.max(1, Math.round(anchoOriginal * escala));
    const alto = Math.max(1, Math.round(altoOriginal * escala));
    const canvas = document.createElement('canvas');
    canvas.width = ancho;
    canvas.height = alto;

    const contexto = canvas.getContext('2d');
    if (!contexto) return archivo;

    contexto.fillStyle = '#ffffff';
    contexto.fillRect(0, 0, ancho, alto);
    contexto.imageSmoothingEnabled = true;
    contexto.imageSmoothingQuality = 'high';
    contexto.drawImage(imagen.elemento, 0, 0, ancho, alto);

    const blob = await new Promise<Blob | null>((resolver) => {
      canvas.toBlob(resolver, 'image/jpeg', CALIDAD_JPEG);
    });

    if (!blob || blob.size >= archivo.size) return archivo;

    return new File([blob], nombreJpeg(archivo.name), {
      type: 'image/jpeg',
      lastModified: Date.now(),
    });
  } finally {
    imagen.liberar();
  }
}

interface ImagenCargada {
  elemento: CanvasImageSource;
  ancho: number;
  alto: number;
  liberar: () => void;
}

async function cargarImagen(archivo: File): Promise<ImagenCargada | null> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(archivo);
      return {
        elemento: bitmap,
        ancho: bitmap.width,
        alto: bitmap.height,
        liberar: () => bitmap.close(),
      };
    } catch {
      // Algunos formatos (HEIC) no se decodifican con createImageBitmap.
    }
  }

  if (typeof Image === 'undefined' || typeof URL === 'undefined') return null;

  const url = URL.createObjectURL(archivo);
  try {
    const imagen = await new Promise<HTMLImageElement>((resolver, rechazar) => {
      const elemento = new Image();
      elemento.onload = () => resolver(elemento);
      elemento.onerror = () => rechazar(new Error('No se pudo leer la imagen'));
      elemento.src = url;
    });

    return {
      elemento: imagen,
      ancho: imagen.naturalWidth,
      alto: imagen.naturalHeight,
      liberar: () => URL.revokeObjectURL(url),
    };
  } catch {
    URL.revokeObjectURL(url);
    return null;
  }
}

function nombreJpeg(nombre: string): string {
  const limpio = (nombre || 'evidencia').trim() || 'evidencia';
  const sinExtension = limpio.replace(/\.[^.]+$/, '');
  return `${sinExtension || 'evidencia'}.jpg`;
}
