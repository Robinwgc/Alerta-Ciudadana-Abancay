import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  Activity,
  ArrowRight,
  Building2,
  CalendarDays,
  CircleCheckBig,
  LucideAngularModule,
  RefreshCw,
  ShieldAlert,
  TriangleAlert,
} from 'lucide-angular';
import { ContadorAnimadoComponent } from '../../public/radar-publico/components/contador-animado/contador-animado';
import {
  obtenerCategoria,
  obtenerEntidad,
  type DefinicionSemantica,
} from '../../../shared/constants/report.constants';
import { AutoAnimateDirective } from '../../../shared/directives/auto-animate.directive';
import { ToastService } from '../../../shared/services/toast.service';
import {
  EmptyStateComponent,
  EntityChipComponent,
  SkeletonCardComponent,
  StatusBadgeComponent,
} from '../../../shared/ui';
import { formatearFechaHora } from '../../../shared/utils/formato.utils';
import { AtencionReporteModalComponent } from '../bandeja/components/atencion-reporte-modal/atencion-reporte-modal';
import {
  FILTROS_BANDEJA_INICIALES,
  REGLAS_TRANSICION_PREDETERMINADAS,
} from '../constants/consola.constants';
import type { ReporteBandeja } from '../models/consola.models';
import { ConsolaBandejaService } from '../services/consola-bandeja.service';

const ENTIDADES_OPERATIVAS = [
  'SERENAZGO',
  'PNP',
  'LIMPIEZA_PUBLICA',
  'MUNICIPALIDAD',
  'SERVICIOS_PUBLICOS',
] as const;

interface CargaEntidad {
  entidad: string;
  definicion: DefinicionSemantica;
  total: number;
  activos: number;
  resueltos: number;
  porcentajeActivos: number;
}

@Component({
  selector: 'app-control-central-page',
  standalone: true,
  imports: [
    RouterLink,
    LucideAngularModule,
    AutoAnimateDirective,
    ContadorAnimadoComponent,
    EntityChipComponent,
    StatusBadgeComponent,
    SkeletonCardComponent,
    EmptyStateComponent,
    AtencionReporteModalComponent,
  ],
  templateUrl: './control-central-page.html',
  styleUrl: './control-central-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ControlCentralPageComponent implements OnInit {
  private readonly bandeja = inject(ConsolaBandejaService);
  private readonly toast = inject(ToastService);

  readonly Activity = Activity;
  readonly ArrowRight = ArrowRight;
  readonly Building2 = Building2;
  readonly CalendarDays = CalendarDays;
  readonly CircleCheckBig = CircleCheckBig;
  readonly RefreshCw = RefreshCw;
  readonly ShieldAlert = ShieldAlert;
  readonly TriangleAlert = TriangleAlert;

  readonly reglasTransicion = REGLAS_TRANSICION_PREDETERMINADAS;

  readonly reportes = signal<ReporteBandeja[]>([]);
  readonly cargando = signal(true);
  readonly reporteSeleccionado = signal<ReporteBandeja | null>(null);

  readonly fechaActual = new Intl.DateTimeFormat('es-PE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  readonly totalReportes = computed(() => this.reportes().length);

  readonly totalActivos = computed(
    () => this.reportes().filter((r) => r.estado !== 'RESUELTO').length,
  );

  readonly totalResueltos = computed(
    () => this.reportes().filter((r) => r.estado === 'RESUELTO').length,
  );

  readonly tasaResolucion = computed(() => {
    const total = this.totalReportes();
    return total > 0 ? Math.round((this.totalResueltos() / total) * 100) : 0;
  });

  readonly criticosActivos = computed(() =>
    this.reportes().filter((r) => r.severidad === 'ALTA' && r.estado !== 'RESUELTO'),
  );

  readonly cargaPorEntidad = computed<readonly CargaEntidad[]>(() => {
    const lista = this.reportes();
    const maxTotal = Math.max(
      1,
      ...ENTIDADES_OPERATIVAS.map(
        (ent) => lista.filter((r) => r.entidadDestino === ent).length,
      ),
    );

    return ENTIDADES_OPERATIVAS.map((entidad) => {
      const deEntidad = lista.filter((r) => r.entidadDestino === entidad);
      const activos = deEntidad.filter((r) => r.estado !== 'RESUELTO').length;
      const resueltos = deEntidad.filter((r) => r.estado === 'RESUELTO').length;

      return {
        entidad,
        definicion: obtenerEntidad(entidad),
        total: deEntidad.length,
        activos,
        resueltos,
        porcentajeActivos: Math.round((deEntidad.length / maxTotal) * 100),
      };
    });
  });

  ngOnInit(): void {
    void this.cargar();
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    try {
      const pagina = await this.bandeja.consultar({
        filtros: { ...FILTROS_BANDEJA_INICIALES },
        pagina: 1,
        tamanio: 200,
        orden: 'SEVERIDAD',
      });
      this.reportes.set(pagina.items);
    } catch (error) {
      const mensaje =
        error instanceof Error ? error.message : 'No pudimos cargar el resumen global.';
      this.toast.error('Error en Control Central', mensaje);
    } finally {
      this.cargando.set(false);
    }
  }

  abrirModal(reporte: ReporteBandeja): void {
    this.reporteSeleccionado.set(reporte);
  }

  cerrarModal(): void {
    this.reporteSeleccionado.set(null);
  }

  alActualizarReporte(actualizado: ReporteBandeja): void {
    this.reportes.update((lista) =>
      lista.map((item) => (item.id === actualizado.id ? actualizado : item)),
    );
    if (this.reporteSeleccionado()?.id === actualizado.id) {
      this.reporteSeleccionado.set(actualizado);
    }
  }

  categoriaDe(clave: string) {
    return obtenerCategoria(clave);
  }

  fechaDe(iso: string): string {
    return formatearFechaHora(iso);
  }
}
