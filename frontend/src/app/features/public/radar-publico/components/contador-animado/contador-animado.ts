import {
  ChangeDetectionStrategy,
  Component,
  effect,
  input,
  signal
} from '@angular/core';
import { prefiereMenosMovimiento } from '../../utils/radar-publico.utils';

/**
 * Cuenta breve y accesible para los indicadores. Respeta prefers-reduced-motion
 * y conserva el valor final como texto para lectores de pantalla.
 */
@Component({
  selector: 'app-contador-animado',
  standalone: true,
  template: '{{ mostrado() }}',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ContadorAnimadoComponent {
  readonly valor = input.required<number>();
  readonly decimales = input(0);
  readonly duracion = input(700);

  readonly mostrado = signal('0');

  private valorActual = 0;

  constructor() {
    effect((onCleanup) => {
      const destino = Number.isFinite(this.valor()) ? this.valor() : 0;
      const decimales = Math.max(0, this.decimales());
      const formatear = (numero: number): string =>
        new Intl.NumberFormat('es-PE', {
          minimumFractionDigits: decimales,
          maximumFractionDigits: decimales
        }).format(numero);

      if (
        prefiereMenosMovimiento() ||
        typeof requestAnimationFrame === 'undefined' ||
        this.duracion() <= 0
      ) {
        this.valorActual = destino;
        this.mostrado.set(formatear(destino));
        return;
      }

      const desde = this.valorActual;
      const inicio = performance.now();
      let frame = 0;

      const paso = (ahora: number): void => {
        const avance = Math.min(1, (ahora - inicio) / this.duracion());
        const suavizado = 1 - Math.pow(1 - avance, 3);
        const actual = desde + (destino - desde) * suavizado;
        this.valorActual = avance >= 1 ? destino : actual;
        this.mostrado.set(formatear(this.valorActual));

        if (avance < 1) {
          frame = requestAnimationFrame(paso);
        }
      };

      frame = requestAnimationFrame(paso);
      onCleanup(() => cancelAnimationFrame(frame));
    });
  }
}
