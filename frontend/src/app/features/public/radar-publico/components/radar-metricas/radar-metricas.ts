import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import {
  CircleCheckBig,
  ClipboardList,
  Timer,
  TrendingUp
} from 'lucide-angular';
import type { LucideIconData } from 'lucide-angular';
import type {
  MetricasRadar
} from '../../models/radar-publico.models';
import type { TonoSemantico } from '../../../../../shared/constants/report.constants';
import { ContadorAnimadoComponent } from '../contador-animado/contador-animado';

interface TarjetaMetrica {
  id: string;
  etiqueta: string;
  valor: number;
  sufijo: string;
  decimales: number;
  icono: LucideIconData;
  tono: TonoSemantico;
  nota: string;
  sinDato: boolean;
}

@Component({
  selector: 'app-radar-metricas',
  standalone: true,
  imports: [LucideAngularModule, ContadorAnimadoComponent],
  templateUrl: './radar-metricas.html',
  styleUrl: './radar-metricas.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RadarMetricasComponent {
  readonly metricas = input.required<MetricasRadar>();
  readonly cargando = input(false);
  readonly compacto = input(false);

  readonly tarjetas = computed<readonly TarjetaMetrica[]>(() => {
    const metricas = this.metricas();
    const tiempo = metricas.tiempoPromedioHoras;

    return [
      {
        id: 'total',
        etiqueta: 'Reportes recibidos',
        valor: metricas.total,
        sufijo: '',
        decimales: 0,
        icono: ClipboardList,
        tono: 'primary',
        nota: 'Reportes públicos acumulados',
        sinDato: false
      },
      {
        id: 'resueltos',
        etiqueta: 'Resueltos',
        valor: metricas.resueltos,
        sufijo: '',
        decimales: 0,
        icono: CircleCheckBig,
        tono: 'success',
        nota: 'Casos atendidos y cerrados',
        sinDato: false
      },
      {
        id: 'tiempo',
        etiqueta: 'Tiempo promedio',
        valor: tiempo ?? 0,
        sufijo: ' h',
        decimales: 1,
        icono: Timer,
        tono: 'accent',
        nota:
          tiempo === null
            ? 'Se activa cuando la API publique la fecha de cierre'
            : 'Horas entre el reporte y su cierre',
        sinDato: tiempo === null
      },
      {
        id: 'porcentaje',
        etiqueta: 'Tasa de resolución',
        valor: metricas.porcentajeResolucion,
        sufijo: '%',
        decimales: 0,
        icono: TrendingUp,
        tono: 'info',
        nota: 'Porcentaje de casos resueltos',
        sinDato: false
      }
    ];
  });
}
