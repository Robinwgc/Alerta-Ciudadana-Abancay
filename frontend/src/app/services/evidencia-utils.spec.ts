import { detectarTipoPorMime, detectarTipoPorUrl, obtenerImagenes } from './evidencia-utils';

describe('Evidencias multimedia', () => {
  it('identifica imágenes, audio y video, incluso con enlaces firmados', () => {
    expect(detectarTipoPorUrl('/uploads/wa_audio_123.webm?firma=abc')).toBe('AUDIO');
    expect(detectarTipoPorUrl('/uploads/wa_video_123.mp4?firma=abc')).toBe('VIDEO');
    expect(detectarTipoPorUrl('/uploads/foto.jpg')).toBe('IMAGEN');
    expect(detectarTipoPorMime('audio/webm', 'grabacion.webm')).toBe('AUDIO');
    expect(detectarTipoPorMime('video/webm', 'grabacion.webm')).toBe('VIDEO');
  });

  it('separa varias evidencias y omite entradas vacías', () => {
    expect(obtenerImagenes(' foto.jpg | | audio.ogg ')).toEqual(['foto.jpg', 'audio.ogg']);
    expect(obtenerImagenes(null)).toEqual([]);
  });
});
