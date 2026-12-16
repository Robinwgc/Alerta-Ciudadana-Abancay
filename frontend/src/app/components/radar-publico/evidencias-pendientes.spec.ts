import { vi } from 'vitest';
import { EvidenciasPendientes } from './evidencias-pendientes';

describe('Evidencias pendientes', () => {
  it('conserva los archivos y libera cada vista previa al quitar o limpiar', () => {
    const urls = {
      createObjectURL: vi.fn().mockReturnValueOnce('blob:foto').mockReturnValueOnce('blob:audio'),
      revokeObjectURL: vi.fn()
    };
    const evidencias = new EvidenciasPendientes(urls);
    evidencias.agregar([new File(['a'], 'foto.jpg', { type: 'image/jpeg' }), new File(['b'], 'audio.ogg', { type: 'audio/ogg' })]);
    expect(evidencias.elementos().map(e => e.tipo)).toEqual(['IMAGEN', 'AUDIO']);
    evidencias.quitar(0);
    expect(urls.revokeObjectURL).toHaveBeenCalledWith('blob:foto');
    expect(evidencias.elementos()).toHaveLength(1);
    evidencias.limpiar();
    expect(urls.revokeObjectURL).toHaveBeenCalledWith('blob:audio');
    expect(evidencias.elementos()).toEqual([]);
  });
});
