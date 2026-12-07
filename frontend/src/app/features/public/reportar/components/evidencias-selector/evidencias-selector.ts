import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import {
  Camera,
  Check,
  CircleAlert,
  ImagePlus,
  Info,
  LucideAngularModule,
  RotateCw,
  Trash2,
  UploadCloud,
} from 'lucide-angular';
import { AutoAnimateDirective } from '../../../../../shared/directives/auto-animate.directive';
import { ToastService } from '../../../../../shared/services/toast.service';
import { MAX_BYTES_IMAGEN, MAX_IMAGENES } from '../../data/reportar.constants';
import type { EvidenciaCiudadana } from '../../models/reporte-ciudadano.models';
import {
  esImagenPermitida,
  formatearBytes,
  optimizarImagen,
  superaPesoMaximo,
} from '../../utils/imagen.utils';

@Component({
  selector: 'app-evidencias-selector',
  standalone: true,
  imports: [AutoAnimateDirective, LucideAngularModule],
  templateUrl: './evidencias-selector.html',
  styleUrl: './evidencias-selector.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EvidenciasSelectorComponent {
  private readonly toast = inject(ToastService);

  readonly evidencias = model<EvidenciaCiudadana[]>([]);
  readonly maxImagenes = input(MAX_IMAGENES);
  readonly maxBytes = input(MAX_BYTES_IMAGEN);

  readonly Camera = Camera;
  readonly Check = Check;
  readonly CircleAlert = CircleAlert;
  readonly ImagePlus = ImagePlus;
  readonly Info = Info;
  readonly RotateCw = RotateCw;
  readonly Trash2 = Trash2;
  readonly UploadCloud = UploadCloud;
  readonly formatearBytes = formatearBytes;

  readonly arrastrando = signal(false);
  readonly errorArchivo = signal<string | null>(null);

  readonly restantes = computed(() => Math.max(0, this.maxImagenes() - this.evidencias().length));
  readonly lleno = computed(() => this.restantes() === 0);
  readonly hayOptimizando = computed(() =>
    this.evidencias().some((evidencia) => evidencia.estado === 'optimizando'),
  );
  readonly pesoTotal = computed(() =>
    this.evidencias().reduce((total, evidencia) => total + evidencia.tamanoOptimizado, 0),
  );
  readonly pesoMaximoTexto = computed(() => formatearBytes(this.maxBytes()));

  alArrastrarSobre(evento: DragEvent): void {
    evento.preventDefault();
    evento.stopPropagation();
    if (this.lleno()) return;
    this.arrastrando.set(true);
  }

  alSalirArrastre(evento: DragEvent): void {
    evento.preventDefault();
    evento.stopPropagation();
    this.arrastrando.set(false);
  }

  alSoltar(evento: DragEvent): void {
    evento.preventDefault();
    evento.stopPropagation();
    this.arrastrando.set(false);
    void this.agregarArchivos(evento.dataTransfer?.files ?? null);
  }

  alElegirArchivos(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    void this.agregarArchivos(input.files);
    input.value = '';
  }

  quitar(evidencia: EvidenciaCiudadana): void {
    URL.revokeObjectURL(evidencia.preview);
    this.evidencias.update((lista) => lista.filter((item) => item.id !== evidencia.id));
    this.errorArchivo.set(null);
  }

  reintentar(evidencia: EvidenciaCiudadana): void {
    this.evidencias.update((lista) =>
      lista.map((item) =>
        item.id === evidencia.id
          ? { ...item, estado: 'optimizando', progreso: 15, error: undefined }
          : item,
      ),
    );

    void this.optimizar(evidencia.id, evidencia.archivo);
  }

  etiquetaEstado(evidencia: EvidenciaCiudadana): string {
    switch (evidencia.estado) {
      case 'optimizando':
        return 'Preparando foto…';
      case 'lista':
        return 'Lista para enviar';
      case 'subiendo':
        return `Subiendo… ${evidencia.progreso}%`;
      case 'enviada':
        return 'Enviada';
      default:
        return 'No se pudo preparar';
    }
  }

  tamanoVisible(evidencia: EvidenciaCiudadana): string {
    if (evidencia.tamanoOptimizado > 0 && evidencia.tamanoOptimizado < evidencia.tamanoOriginal) {
      return `${formatearBytes(evidencia.tamanoOriginal)} → ${formatearBytes(
        evidencia.tamanoOptimizado,
      )}`;
    }
    return formatearBytes(evidencia.tamanoOriginal);
  }

  private async agregarArchivos(files: FileList | null): Promise<void> {
    if (!files || files.length === 0) return;

    this.errorArchivo.set(null);
    const seleccionados = Array.from(files);
    const disponibles = this.restantes();

    if (disponibles === 0) {
      this.avisarLimite();
      return;
    }

    const validos: File[] = [];
    let descartadosPorPeso = 0;
    let descartadosPorTipo = 0;

    for (const archivo of seleccionados) {
      if (!esImagenPermitida(archivo)) {
        descartadosPorTipo++;
        continue;
      }
      if (superaPesoMaximo(archivo) || archivo.size > this.maxBytes()) {
        descartadosPorPeso++;
        continue;
      }
      if (this.yaIncluido(archivo)) continue;

      validos.push(archivo);
      if (validos.length >= disponibles) break;
    }

    if (descartadosPorPeso > 0) {
      const mensaje = `Cada foto debe pesar menos de ${this.pesoMaximoTexto()}. Se omitieron ${descartadosPorPeso}.`;
      this.errorArchivo.set(mensaje);
      this.toast.aviso('Foto demasiado pesada', mensaje);
    }

    if (descartadosPorTipo > 0) {
      const mensaje =
        'Solo se aceptan imágenes (JPG, PNG, WEBP…). Se omitieron archivos que no son fotos.';
      this.errorArchivo.set(mensaje);
      this.toast.error('Formato no compatible', mensaje);
    }

    if (seleccionados.length > disponibles && validos.length > 0) {
      this.avisarLimite();
    }

    if (validos.length === 0) return;

    const nuevas: EvidenciaCiudadana[] = validos.map((archivo) => ({
      id: crearId(),
      archivo,
      nombre: archivo.name || 'foto.jpg',
      preview: URL.createObjectURL(archivo),
      tamanoOriginal: archivo.size,
      tamanoOptimizado: archivo.size,
      progreso: 10,
      estado: 'optimizando',
    }));

    this.evidencias.update((lista) => [...lista, ...nuevas]);

    for (const evidencia of nuevas) {
      await this.optimizar(evidencia.id, evidencia.archivo);
    }
  }

  private async optimizar(id: string, archivo: File): Promise<void> {
    try {
      const optimizado = await optimizarImagen(archivo);

      this.evidencias.update((lista) =>
        lista.map((item) =>
          item.id === id
            ? {
                ...item,
                archivo: optimizado,
                nombre: optimizado.name,
                tamanoOptimizado: optimizado.size,
                progreso: 100,
                estado: 'lista',
              }
            : item,
        ),
      );
    } catch {
      const mensaje = 'No pudimos preparar esta foto. Puedes quitarla o intentarlo de nuevo.';
      this.errorArchivo.set(mensaje);
      this.toast.error('No se pudo preparar la foto', mensaje);

      this.evidencias.update((lista) =>
        lista.map((item) =>
          item.id === id
            ? {
                ...item,
                progreso: 0,
                estado: 'error',
                error: mensaje,
              }
            : item,
        ),
      );
    }
  }

  private yaIncluido(archivo: File): boolean {
    return this.evidencias().some(
      (evidencia) =>
        evidencia.archivo.name === archivo.name &&
        evidencia.archivo.size === archivo.size &&
        evidencia.archivo.lastModified === archivo.lastModified,
    );
  }

  private avisarLimite(): void {
    const mensaje = `Puedes adjuntar hasta ${this.maxImagenes()} fotos por reporte.`;
    this.errorArchivo.set(mensaje);
    this.toast.aviso('Límite de fotos alcanzado', mensaje);
  }
}

function crearId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `evidencia-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
