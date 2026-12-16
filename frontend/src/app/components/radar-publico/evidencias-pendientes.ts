import { signal } from '@angular/core';
import { detectarTipoPorMime, TipoMedia } from '../../services/evidencia-utils';

export interface EvidenciaPendiente {
  file: File;
  nombre: string;
  preview: string;
  tipo: TipoMedia;
}

/** Conserva los archivos seleccionados y libera las URL de sus vistas previas. */
export class EvidenciasPendientes {
  readonly elementos = signal<EvidenciaPendiente[]>([]);

  constructor(private readonly urls: Pick<typeof URL, 'createObjectURL' | 'revokeObjectURL'> = URL) {}

  agregar(archivos: File[]): void {
    const nuevas = archivos.map(file => ({
      file, nombre: file.name, preview: this.urls.createObjectURL(file),
      tipo: detectarTipoPorMime(file.type, file.name)
    }));
    this.elementos.update(actual => [...actual, ...nuevas]);
  }

  quitar(indice: number): void {
    this.elementos.update(actual => {
      const elemento = actual[indice];
      if (elemento) this.urls.revokeObjectURL(elemento.preview);
      return actual.filter((_, i) => i !== indice);
    });
  }

  limpiar(): void {
    for (const elemento of this.elementos()) this.urls.revokeObjectURL(elemento.preview);
    this.elementos.set([]);
  }
}
