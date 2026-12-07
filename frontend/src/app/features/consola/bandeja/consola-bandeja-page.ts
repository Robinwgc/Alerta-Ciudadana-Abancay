import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ArrowUpDown,
  BellRing,
  CalendarDays,
  CircleAlert,
  Eye,
  Inbox,
  LucideAngularModule,
  MapPin,
  RefreshCw,
  SearchX,
  Wrench,
} from 'lucide-angular';
import type { TableLazyLoadEvent } from 'primeng/table';
import { TableModule } from 'primeng/table';
import { Paginator } from 'primeng/paginator';
import { Select } from 'primeng/select';
import { Skeleton } from 'primeng/skeleton';
import {
  obtenerCategoria,
  obtenerEntidad,
  obtenerSeveridad,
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
import {
  FILTROS_BANDEJA_INICIALES,
  REGLAS_TRANSICION_PREDETERMINADAS,
  TAMANIOS_PAGINA,
} from '../constants/consola.constants';
import type {
  EstadoConsola,
  FiltrosBandeja,
  OrdenBandeja,
  ReporteBandeja,
  ResumenBandeja,
} from '../models/consola.models';
import { ConsolaAuthService } from '../services/consola-auth.service';
import { ConsolaBandejaService } from '../services/consola-bandeja.service';
import { AtencionReporteModalComponent } from './components/atencion-reporte-modal/atencion-reporte-modal';
import { ConsolaFiltrosComponent } from './components/consola-filtros/consola-filtros';
import { ConsolaResumenComponent } from './components/consola-resumen/consola-resumen';

const INTERVALO_SONDEO_MS = 30000;

const RESUMEN_VACIO: ResumenBandeja = {
  pendiente: 0,
  derivado: 0,
  enRevision: 0,
  resuelto: 0,
  criticos: 0,
  total: 0,
};

interface OpcionOrden {
  valor: OrdenBandeja;
  etiqueta: string;
}

@Component({
  selector: 'app-consola-bandeja-page',
  standalone: true,
  imports: [
    FormsModule,
    LucideAngularModule,
    TableModule,
    Paginator,
    Select,
    Skeleton,
    AutoAnimateDirective,
    StatusBadgeComponent,
    EntityChipComponent,
    EmptyStateComponent,
    SkeletonCardComponent,
    ConsolaResumenComponent,
    ConsolaFiltrosComponent,
    AtencionReporteModalComponent,
  ],
  templateUrl: './consola-bandeja-page.html',
  styleUrl: './consola-bandeja-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsolaBandejaPageComponent implements OnInit {
  private readonly auth = inject(ConsolaAuthService);
  private readonly bandeja = inject(ConsolaBandejaService);
  private readonly toast = inject(ToastService);
  private readonly destruir = inject(DestroyRef);

  readonly ArrowUpDown = ArrowUpDown;
  readonly BellRing = BellRing;
  readonly CalendarDays = CalendarDays;
  readonly CircleAlert = CircleAlert;
  readonly Eye = Eye;
  readonly Inbox = Inbox;
  readonly MapPin = MapPin;
  readonly RefreshCw = RefreshCw;
  readonly SearchX = SearchX;
  readonly Wrench = Wrench;

  readonly tamaniosPagina = [...TAMANIOS_PAGINA];
  readonly reglasTransicion = REGLAS_TRANSICION_PREDETERMINADAS;
  readonly filasEsqueleto = Array.from({ length: 6 }, (_, indice) => ({ id: -(indice + 1) }));

  readonly opcionesOrden: readonly OpcionOrden[] = [
    { valor: 'RECIENTES', etiqueta: 'Más recientes' },
    { valor: 'ANTIGUOS', etiqueta: 'Más antiguos' },
    { valor: 'SEVERIDAD', etiqueta: 'Mayor severidad' },
  ];

  readonly filtros = signal<FiltrosBandeja>({ ...FILTROS_BANDEJA_INICIALES });
  readonly pagina = signal(1);
  readonly tamanio = signal<number>(TAMANIOS_PAGINA[0]);
  readonly orden = signal<OrdenBandeja>('RECIENTES');

  readonly reportes = signal<ReporteBandeja[]>([]);
  readonly total = signal(0);
  readonly resumen = signal<ResumenBandeja>(RESUMEN_VACIO);

  readonly cargandoTabla = signal(true);
  readonly cargandoResumen = signal(true);
  readonly actualizando = signal(false);
  readonly errorCarga = signal<string | null>(null);

  readonly nuevosPendientes = signal(0);
  readonly reporteSeleccionado = signal<ReporteBandeja | null>(null);

  readonly operador = this.auth.operador;
  readonly esSuperAdmin = this.auth.esSuperAdmin;

  readonly fechaActual = new Intl.DateTimeFormat('es-PE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  readonly entidadSubtitulo = computed(() => {
    if (this.esSuperAdmin()) return 'Supervisión de todas las entidades';
    return obtenerEntidad(this.operador()?.entidadAsignada).etiqueta;
  });

  readonly campoOrden = computed(() =>
    this.orden() === 'SEVERIDAD' ? 'severidad' : 'creadoEn',
  );

  readonly direccionOrden = computed(() => (this.orden() === 'ANTIGUOS' ? 1 : -1));

  readonly hayFiltrosActivos = computed(() => {
    const f = this.filtros();
    return (
      f.busqueda.trim() !== '' ||
      f.estado !== FILTROS_BANDEJA_INICIALES.estado ||
      f.categoria !== FILTROS_BANDEJA_INICIALES.categoria ||
      f.sector !== FILTROS_BANDEJA_INICIALES.sector ||
      f.severidad !== FILTROS_BANDEJA_INICIALES.severidad ||
      f.desde !== null ||
      f.hasta !== null
    );
  });

  readonly rangoVisible = computed(() => {
    const total = this.total();
    if (total === 0) return '0 resultados';
    const inicio = (this.pagina() - 1) * this.tamanio() + 1;
    const fin = Math.min(total, inicio + this.reportes().length - 1);
    return `${inicio}–${fin} de ${total}`;
  });

  private ultimoIdConocido: number | null = null;
  private secuenciaCarga = 0;

  ngOnInit(): void {
    void this.cargarTodo(false);
    this.iniciarSondeo();
  }

  async cargarTodo(mostrarFeedback = true): Promise<void> {
    if (mostrarFeedback) {
      this.actualizando.set(true);
    }

    await Promise.all([this.cargarPagina(!mostrarFeedback), this.cargarResumen()]);

    if (mostrarFeedback) {
      this.actualizando.set(false);
      this.nuevosPendientes.set(0);
    }
  }

  async cargarPagina(mostrarSkeleton = true): Promise<void> {
    const token = ++this.secuenciaCarga;
    if (mostrarSkeleton) {
      this.cargandoTabla.set(true);
    }
    this.errorCarga.set(null);

    try {
      const resultado = await this.bandeja.consultar({
        filtros: this.filtros(),
        pagina: this.pagina(),
        tamanio: this.tamanio(),
        orden: this.orden(),
      });

      if (token !== this.secuenciaCarga) return;

      this.reportes.set(resultado.items);
      this.total.set(resultado.total);
      this.pagina.set(resultado.pagina);
      this.tamanio.set(resultado.tamanio);

      const maxId = resultado.items.reduce(
        (mayor, item) => Math.max(mayor, item.id),
        this.ultimoIdConocido ?? 0,
      );
      if (maxId > 0) {
        this.ultimoIdConocido = maxId;
      }
    } catch (error) {
      if (token !== this.secuenciaCarga) return;
      const mensaje =
        error instanceof Error
          ? error.message
          : 'No pudimos cargar los reportes de la bandeja.';
      this.errorCarga.set(mensaje);
      this.toast.error('Error al cargar bandeja', mensaje);
    } finally {
      if (token === this.secuenciaCarga) {
        this.cargandoTabla.set(false);
      }
    }
  }

  async cargarResumen(): Promise<void> {
    this.cargandoResumen.set(true);
    try {
      const datos = await this.bandeja.obtenerResumen();
      this.resumen.set(datos);
    } catch {
      // El resumen conserva el último estado conocido si falla de forma transitoria.
    } finally {
      this.cargandoResumen.set(false);
    }
  }

  alFiltrarPorResumen(estado: 'TODOS' | EstadoConsola): void {
    this.filtros.update((actual) => ({ ...actual, estado }));
    this.pagina.set(1);
    void this.cargarPagina();
  }

  alCambiarFiltros(nuevos: FiltrosBandeja): void {
    this.filtros.set(nuevos);
    this.pagina.set(1);
    void this.cargarPagina();
  }

  limpiarFiltros(): void {
    this.filtros.set({ ...FILTROS_BANDEJA_INICIALES });
    this.pagina.set(1);
    void this.cargarPagina();
  }

  alCargarTabla(evento: TableLazyLoadEvent): void {
    const filas = evento.rows ?? this.tamanio();
    const primero = evento.first ?? 0;
    const nuevaPagina = Math.floor(primero / Math.max(1, filas)) + 1;

    let nuevoOrden = this.orden();
    const campo = typeof evento.sortField === 'string' ? evento.sortField : null;
    if (campo === 'severidad') {
      nuevoOrden = 'SEVERIDAD';
    } else if (campo === 'creadoEn') {
      nuevoOrden = evento.sortOrder === 1 ? 'ANTIGUOS' : 'RECIENTES';
    }

    const huboCambio =
      nuevaPagina !== this.pagina() || filas !== this.tamanio() || nuevoOrden !== this.orden();

    if (!huboCambio) return;

    this.pagina.set(nuevaPagina);
    this.tamanio.set(filas);
    this.orden.set(nuevoOrden);
    void this.cargarPagina();
  }

  alCambiarPaginaMovil(evento: { page?: number; rows?: number }): void {
    const nuevaPagina = (evento.page ?? 0) + 1;
    const filas = evento.rows ?? this.tamanio();
    if (nuevaPagina === this.pagina() && filas === this.tamanio()) return;
    this.pagina.set(nuevaPagina);
    this.tamanio.set(filas);
    void this.cargarPagina();
  }

  alCambiarOrdenMovil(orden: OrdenBandeja): void {
    if (orden === this.orden()) return;
    this.orden.set(orden);
    this.pagina.set(1);
    void this.cargarPagina();
  }

  async cargarNuevos(): Promise<void> {
    this.pagina.set(1);
    this.orden.set('RECIENTES');
    await this.cargarTodo(true);
    this.toast.informacion('Bandeja al día', 'Se cargaron los reportes más recientes.');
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
    void this.cargarResumen();
  }

  infoCategoria(clave: string) {
    return obtenerCategoria(clave);
  }

  infoSeveridad(clave: string) {
    return obtenerSeveridad(clave);
  }

  formatoFecha(iso: string): string {
    return formatearFechaHora(iso);
  }

  esEsqueleto(item: ReporteBandeja): boolean {
    return item.id < 0;
  }

  private iniciarSondeo(): void {
    if (typeof window === 'undefined') return;

    const temporizador = window.setInterval(() => {
      if (document.hidden || this.reporteSeleccionado() || this.cargandoTabla()) return;
      void this.verificarNuevos();
    }, INTERVALO_SONDEO_MS);

    this.destruir.onDestroy(() => window.clearInterval(temporizador));
  }

  private async verificarNuevos(): Promise<void> {
    try {
      const cantidad = await this.bandeja.contarNuevos(this.ultimoIdConocido);
      if (cantidad > 0) {
        this.nuevosPendientes.set(cantidad);
      }
    } catch {
      // El sondeo en segundo plano falla en silencio para no interrumpir al operador.
    }
  }
}
