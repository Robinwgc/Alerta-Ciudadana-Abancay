import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import {
  BarChart3,
  CircleAlert,
  LineChart,
  MapPin,
  PieChart,
  RotateCcw,
  Table2,
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ChartModule } from 'primeng/chart';
import { Skeleton } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { prefiereMenosMovimiento } from '../../../../public/radar-publico/utils/radar-publico.utils';
import { ThemeService } from '../../../../../services/theme.service';
import { obtenerCategoria } from '../../../../../shared/constants/report.constants';
import { EmptyStateComponent } from '../../../../../shared/ui';
import type { TendenciaYDistribucion } from '../../models/control-central.models';
import { leerPaletaGrafico } from '../../utils/chart-theme.util';
import { SectorMapaCalorComponent } from '../sector-mapa-calor/sector-mapa-calor';

@Component({
  selector: 'app-tendencia-distribucion',
  standalone: true,
  imports: [
    LucideAngularModule,
    ChartModule,
    Skeleton,
    TableModule,
    EmptyStateComponent,
    SectorMapaCalorComponent,
  ],
  templateUrl: './tendencia-distribucion.html',
  styleUrl: './tendencia-distribucion.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TendenciaDistribucionComponent {
  private readonly tema = inject(ThemeService);

  readonly datos = input<TendenciaYDistribucion | null>(null);
  readonly cargando = input(true);
  readonly error = input<string | null>(null);

  readonly reintentar = output<void>();

  readonly BarChart3 = BarChart3;
  readonly CircleAlert = CircleAlert;
  readonly LineChart = LineChart;
  readonly MapPin = MapPin;
  readonly PieChart = PieChart;
  readonly RotateCcw = RotateCcw;
  readonly Table2 = Table2;

  readonly tablaTendencia = signal(false);
  readonly tablaCategorias = signal(false);

  readonly hayTendencia = computed(() => (this.datos()?.tendencia.length ?? 0) > 0);
  readonly hayCategorias = computed(() =>
    (this.datos()?.categorias ?? []).some((item) => item.cantidad > 0),
  );
  readonly sectores = computed(() => this.datos()?.sectores ?? []);

  readonly lineaData = computed(() => {
    this.tema.tema();
    const serie = this.datos()?.tendencia ?? [];
    const paleta = leerPaletaGrafico();

    return {
      labels: serie.map((punto) => punto.etiqueta),
      datasets: [
        {
          label: 'Recibidos',
          data: serie.map((punto) => punto.recibidos),
          borderColor: paleta.tonos.info,
          backgroundColor: paleta.tonosSuaves.info,
          fill: true,
          tension: 0.35,
          pointRadius: 3,
          pointHoverRadius: 5,
          borderWidth: 2,
        },
        {
          label: 'Resueltos',
          data: serie.map((punto) => punto.resueltos),
          borderColor: paleta.tonos.success,
          backgroundColor: paleta.tonosSuaves.success,
          fill: true,
          tension: 0.35,
          pointRadius: 3,
          pointHoverRadius: 5,
          borderWidth: 2,
        },
      ],
    };
  });

  readonly lineaOptions = computed(() => {
    this.tema.tema();
    const paleta = leerPaletaGrafico();
    const sinAnimacion = prefiereMenosMovimiento();

    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: sinAnimacion ? false : { duration: 350 },
      interaction: { mode: 'index' as const, intersect: false },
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
          ticks: { color: paleta.textoSuave, font: { size: 11 } },
          grid: { display: false },
          border: { color: paleta.borde },
        },
        y: {
          beginAtZero: true,
          ticks: { color: paleta.textoSuave, precision: 0, font: { size: 11 } },
          grid: { color: paleta.borde },
          border: { color: paleta.borde },
        },
      },
    };
  });

  readonly donaData = computed(() => {
    this.tema.tema();
    const lista = this.datos()?.categorias ?? [];
    const paleta = leerPaletaGrafico();

    return {
      labels: lista.map((item) => obtenerCategoria(item.categoria).etiqueta),
      datasets: [
        {
          data: lista.map((item) => item.cantidad),
          backgroundColor: lista.map((item) => paleta.tonos[obtenerCategoria(item.categoria).tono]),
          borderColor: paleta.superficie,
          borderWidth: 2,
          hoverOffset: 6,
        },
      ],
    };
  });

  readonly donaOptions = computed(() => {
    this.tema.tema();
    const paleta = leerPaletaGrafico();
    const sinAnimacion = prefiereMenosMovimiento();

    return {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '64%',
      animation: sinAnimacion ? false : { duration: 350 },
      plugins: {
        legend: {
          position: 'bottom' as const,
          labels: {
            color: paleta.textoSecundario,
            usePointStyle: true,
            boxWidth: 10,
            padding: 14,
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
    };
  });

  definicionCategoria(clave: string) {
    return obtenerCategoria(clave);
  }
}
