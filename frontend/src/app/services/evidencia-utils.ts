export type TipoMedia = 'IMAGEN' | 'AUDIO' | 'VIDEO';

export function detectarTipoPorMime(mime: string | undefined, nombre: string): TipoMedia {
  const m = (mime || '').toLowerCase();
  const n = (nombre || '').toLowerCase();
  if (m.startsWith('audio/') || (/\.(mp3|wav|ogg|m4a|aac|opus|webm)$/.test(n) && m.startsWith('audio'))) return 'AUDIO';
  if (m.startsWith('video/') || /\.(mp4|mov|avi|mkv|webm)$/.test(n)) return 'VIDEO';
  return 'IMAGEN';
}

export function detectarTipoPorUrl(url: string): TipoMedia {
  const limpio = (url || '').split('?')[0].toLowerCase();
  if (/_audio_|\/audio_|\.(mp3|wav|ogg|m4a|aac|opus)$/.test(limpio)) return 'AUDIO';
  if (/_video_|\/video_|\.(mp4|mov|avi|mkv|webm)$/.test(limpio)) return 'VIDEO';
  return 'IMAGEN';
}

export function obtenerImagenes(imagenUrl: string | null): string[] {
  if (!imagenUrl) return [];
  return imagenUrl.split('|').map(url => url.trim()).filter(Boolean);
}
