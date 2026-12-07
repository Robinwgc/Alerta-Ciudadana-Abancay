import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-skeleton-card',
  standalone: true,
  templateUrl: './skeleton-card.html',
  styleUrl: './skeleton-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SkeletonCardComponent {
  readonly lineas = input(3);
  readonly mostrarImagen = input(true);
  readonly etiqueta = input('Cargando reporte');

  readonly marcadores = computed(() =>
    Array.from({ length: Math.max(1, this.lineas()) }, (_, indice) => indice)
  );
}
