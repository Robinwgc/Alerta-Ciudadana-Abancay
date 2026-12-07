import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { SearchX } from 'lucide-angular';
import { Paginator } from 'primeng/paginator';
import { Select } from 'primeng/select';
import type { ReportePublico } from '../../../../../models/alerta.models';
import type {
  OrdenRadar,
  ReporteRadar
} from '../../models/radar-publico.models';
import { AutoAnimateDirective } from '../../../../../shared/directives/auto-animate.directive';
import {
  EmptyStateComponent,
  ReportCardComponent,
  SkeletonCardComponent
} from '../../../../../shared/ui';

interface OpcionOrden {
  valor: OrdenRadar;
  etiqueta: string;
}

interface CambioPagina {
  page?: number;
}

@Component({
  selector: 'app-radar-lista',
  standalone: true,
  imports: [
    FormsModule,
    LucideAngularModule,
    Paginator,
    Select,
    AutoAnimateDirective,
    EmptyStateComponent,
    ReportCardComponent,
    SkeletonCardComponent
  ],
  templateUrl: './radar-lista.html',
  styleUrl: './radar-lista.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RadarListaComponent {
  readonly reportes = input.required<readonly ReporteRadar[]>();
  readonly total = input(0);
  readonly pagina = input(1);
  readonly tamano = input(6);
  readonly cargando = input(false);
  readonly resaltado = input<number | null>(null);
  readonly orden = input<OrdenRadar>('RECIENTES');
  readonly mostrarOrden = input(true);

  readonly resaltar = output<number | null>();
  readonly verDetalle = output<ReporteRadar>();
  readonly paginaCambio = output<number>();
  readonly ordenCambio = output<OrdenRadar>();
  readonly limpiar = output<void>();

  readonly SearchX = SearchX;
  readonly opcionesOrden: OpcionOrden[] = [
    { valor: 'RECIENTES', etiqueta: 'Más recientes' },
    { valor: 'PRIORIDAD', etiqueta: 'Mayor prioridad' }
  ];

  readonly rango = computed(() => {
    if (!this.total()) return 'Sin reportes para mostrar';
    const inicio = (this.pagina() - 1) * this.tamano() + 1;
    const fin = Math.min(this.pagina() * this.tamano(), this.total());
    return `Mostrando ${inicio}–${fin} de ${this.total()}`;
  });

  alVerDetalle(reporte: ReportePublico): void {
    this.verDetalle.emit(reporte as ReporteRadar);
  }

  cambiarPagina(evento: CambioPagina): void {
    this.paginaCambio.emit((evento.page ?? 0) + 1);
  }
}
