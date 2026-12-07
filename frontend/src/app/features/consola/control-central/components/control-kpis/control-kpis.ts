import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import {
  Activity,
  Ban,
  CheckCircle2,
  CircleAlert,
  Clock3,
  LucideAngularModule,
  Minus,
  RotateCcw,
  ScanEye,
  Timer,
  TrendingDown,
  TrendingUp,
  type LucideIconData,
} from 'lucide-angular';
import { Skeleton } from 'primeng/skeleton';
import { ContadorAnimadoComponent } from '../../../../public/radar-publico/components/contador-animado/contador-animado';
import type { TonoSemantico } from '../../../../../shared/constants/report.constants';
import type {
  ResumenKpisCentral,
  TarjetaKpiCentral,
} from '../../models/control-central.models';

interface ConfigTarjetaVisual extends TarjetaKpiCentral {
  icono: LucideIconData;
  tono: TonoSemantico;
  iconoVariacion: LucideIconData;
  prefijoSentido: string;
}

@Component({
  selector: 'app-control-kpis',
  standalone: true,
  imports: [LucideAngularModule, Skeleton, ContadorAnimadoComponent],
  templateUrl: './control-kpis.html',
  styleUrl: './control-kpis.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ControlKpisComponent {
  readonly kpis = input<ResumenKpisCentral | null>(null);
  readonly cargando = input(true);
  readonly error = input<string | null>(null);

  readonly reintentar = output<void>();

  readonly CircleAlert = CircleAlert;
  readonly RotateCcw = RotateCcw;
  readonly esqueletos = [1, 2, 3, 4, 5, 6];

  readonly tarjetas = computed<readonly ConfigTarjetaVisual[]>(() => {
    const datos = this.kpis();
    if (!datos) return [];

    const base: Array<TarjetaKpiCentral & { icono: LucideIconData; tono: TonoSemantico }> = [
      {
        clave: 'total',
        etiqueta: 'Total de reportes',
        valor: datos.totalReportes,
        decimales: 0,
        sufijo: '',
        variacion: datos.variaciones.total,
        icono: Activity,
        tono: 'primary',
      },
      {
        clave: 'pendientes',
        etiqueta: 'Pendientes sin atender',
        valor: datos.pendientesSinAtender,
        decimales: 0,
        sufijo: '',
        variacion: datos.variaciones.pendientes,
        icono: Clock3,
        tono: 'warning',
      },
      {
        clave: 'tasaResolucion',
        etiqueta: 'Tasa de resolución',
        valor: datos.tasaResolucion,
        decimales: 0,
        sufijo: '%',
        variacion: datos.variaciones.tasaResolucion,
        icono: CheckCircle2,
        tono: 'success',
      },
      {
        clave: 'tiempoPromedio',
        etiqueta: 'Tiempo promedio de atención',
        valor: datos.tiempoPromedioHoras,
        decimales: 1,
        sufijo: ' h',
        variacion: datos.variaciones.tiempoPromedio,
        icono: Timer,
        tono: 'info',
      },
      {
        clave: 'bajaVeracidad',
        etiqueta: 'Baja veracidad (IA)',
        valor: datos.bajaVeracidad,
        decimales: 0,
        sufijo: '',
        variacion: datos.variaciones.bajaVeracidad,
        icono: ScanEye,
        tono: 'accent',
      },
      {
        clave: 'descartados',
        etiqueta: 'Reportes descartados',
        valor: datos.descartados,
        decimales: 0,
        sufijo: '',
        variacion: datos.variaciones.descartados,
        icono: Ban,
        tono: 'neutral',
      },
    ];

    return base.map((item) => ({
      ...item,
      iconoVariacion:
        item.variacion.sentido === 'SUBE'
          ? TrendingUp
          : item.variacion.sentido === 'BAJA'
            ? TrendingDown
            : Minus,
      prefijoSentido:
        item.variacion.sentido === 'SUBE'
          ? 'Subió '
          : item.variacion.sentido === 'BAJA'
            ? 'Bajó '
            : 'Sin cambios: ',
    }));
  });
}
