import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import {
  BarChart3,
  Building2,
  CircleAlert,
  RotateCcw,
  Table2,
  X,
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ChartModule } from 'primeng/chart';
import { Skeleton } from 'primeng/skeleton';
import { prefiereMenosMovimiento } from '../../../../public/radar-publico/utils/radar-publico.utils';
import { ThemeService } from '../../../../../services/theme.service';
import { obtenerEntidad, obtenerEstado } from '../../../../../shared/constants/report.constants';
import { EmptyStateComponent, EntityChipComponent } from '../../../../../shared/ui';
import {
  DEFINICIONES_SATURACION,
  UMBRALES_SATURACION_ENTIDAD,
} from '../../constants/control-central.constants';
import type { CargaEntidadItem } from '../../models/control-central.models';
import { leerPaletaGrafico } from '../../utils/chart-theme.util';

@Component({
  selector: 'app-carga-entidades',
  standalone: true,
  imports: [
    LucideAngularModule,
    ChartModule,
    Skeleton,
    EntityChipComponent,
    EmptyStateComponent,
  ],
  templateUrl: './carga-entidades.html',
  styleUrl: './carga-entidades.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CargaEntidadesComponent {
  private readonly tema = inject(ThemeService);

  readonly cargas = input<readonly CargaEntidadItem[]>([]);
  readonly entidadSeleccionada = input<string>('TODAS');
  readonly cargando = input(true);
  readonly error = input<string | null>(null);

  readonly seleccionarEntidad = output<string>();
  readonly reintentar = output<void>();

  readonly BarChart3 = BarChart3;
  readonly Building2 = Building2;
  readonly CircleAlert = CircleAlert;
  readonly RotateCcw = RotateCcw;
  readonly Table2 = Table2;
  readonly X = X;

  readonly umbrales = UMBRALES_SATURACION_ENTIDAD;
  readonly verComoTabla = signal(false);

  readonly hayDatos = computed(() => this.cargas().some((item) => item.total > 0));

  readonly chartData = computed(() => {
    this.tema.tema();
    const lista = this.cargas();
    const paleta = leerPaletaGrafico();

    const colorPendiente = paleta.tonos[obtenerEstado('PENDIENTE').tono];
    const colorDerivado = paleta.tonos[obtenerEstado('DERIVADO').tono];
    const colorRevision = paleta.tonos[obtenerEstado('EN_REVISION').tono];
    const colorResuelto = paleta.tonos[obtenerEstado('RESUELTO').tono];

    return {
      labels: lista.map((item) => obtenerEntidad(item.entidad).etiqueta),
      datasets: [
        {
          label: obtenerEstado('PENDIENTE').etiqueta,
          data: lista.map((item) => item.pendiente),
          backgroundColor: colorPendiente,
          borderRadius: 4,
          barPercentage: 0.72,
        },
        {
          label: obtenerEstado('DERIVADO').etiqueta,
          data: lista.map((item) => item.derivado),
          backgroundColor: colorDerivado,
          borderRadius: 4,
          barPercentage: 0.72,
        },
        {
          label: obtenerEstado('EN_REVISION').etiqueta,
          data: lista.map((item) => item.enRevision),
          backgroundColor: colorRevision,
          borderRadius: 4,
          barPercentage: 0.72,
        },
        {
          label: obtenerEstado('RESUELTO').etiqueta,
          data: lista.map((item) => item.resuelto),
          backgroundColor: colorResuelto,
          borderRadius: 4,
          barPercentage: 0.72,
        },
      ],
    };
  });

  readonly chartOptions = computed(() => {
    this.tema.tema();
    const paleta = leerPaletaGrafico();
    const sinAnimacion = prefiereMenosMovimiento();

    return {
      indexAxis: 'y' as const,
      responsive: true,
      maintainAspectRatio: false,
      animation: sinAnimacion ? false : { duration: 350 },
      plugins: {
        legend: {
          position: 'bottom' as const,
          labels: {
            color: paleta.textoSecundario,
            usePointStyle: true,
            boxWidth: 10,
            padding: 16,
            font: { size: 12, weight: '600' },
          },
        },
        tooltip: {
          backgroundColor: paleta.fondoTooltip,
          titleColor: paleta.texto,
          bodyColor: paleta.textoSecundario,
          borderColor: paleta.borde,
          borderWidth: 1,
          padding: 10,
        },
      },
      scales: {
        x: {
          stacked: true,
          beginAtZero: true,
          ticks: {
            color: paleta.textoSuave,
            precision: 0,
            font: { size: 11 },
          },
          grid: {
            color: paleta.borde,
          },
          border: {
            color: paleta.borde,
          },
        },
        y: {
          stacked: true,
          ticks: {
            color: paleta.texto,
            font: { size: 12, weight: '600' },
          },
          grid: {
            display: false,
          },
          border: {
            color: paleta.borde,
          },
        },
      },
    };
  });

  alSeleccionarBarra(evento: { element?: { index?: number } }): void {
    const indice = evento?.element?.index;
    if (typeof indice !== 'number') return;
    const item = this.cargas()[indice];
    if (item) {
      this.alternarEntidad(item.entidad);
    }
  }

  alternarEntidad(entidad: string): void {
    const siguiente = this.entidadSeleccionada() === entidad ? 'TODAS' : entidad;
    this.seleccionarEntidad.emit(siguiente);
  }

  saturacionDe(item: CargaEntidadItem) {
    return DEFINICIONES_SATURACION[item.saturacion];
  }

  etiquetaEntidad(clave: string): string {
    return obtenerEntidad(clave).etiqueta;
  }

  alternarVistaTabla(): void {
    this.verComoTabla.update((v) => !v);
  }
}
