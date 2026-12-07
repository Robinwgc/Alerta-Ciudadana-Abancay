import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  HostListener,
  OnInit,
  computed,
  inject,
  signal,
  viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { A11yModule } from '@angular/cdk/a11y';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import {
  ChevronDown,
  ChevronUp,
  Clock3,
  Info,
  LockKeyhole,
  MapPin,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Sun,
  X
} from 'lucide-angular';
import { LogoComponent } from '../../../components/logo/logo';
import { ThemeService } from '../../../services/theme.service';
import { GeoAbancayService } from '../../../services/geo-abancay.service';
import {
  CATEGORIAS_DISPONIBLES,
  ENTIDADES_DISPONIBLES,
  ESTADOS_DISPONIBLES
} from '../../../shared/constants/report.constants';
import { prefiereMenosMovimiento } from './utils/radar-publico.utils';
import { RadarPublicoDataService } from './data/radar-publico.service';
import {
  FILTROS_RADAR_INICIALES,
  type ClaveFiltro,
  type FiltrosRadar,
  type OpcionesFiltros,
  type OrdenRadar,
  type OrigenDatosRadar,
  type PosicionBottomSheet,
  type ReporteRadar
} from './models/radar-publico.models';
import { RadarMapaComponent } from './components/radar-mapa/radar-mapa';
import { RadarFiltrosComponent } from './components/radar-filtros/radar-filtros';
import { RadarListaComponent } from './components/radar-lista/radar-lista';
import { RadarMetricasComponent } from './components/radar-metricas/radar-metricas';
import { DetalleReporteComponent } from './components/detalle-reporte/detalle-reporte';

const TAMANO_ESCRITORIO = 5;
const TAMANO_MOVIL = 4;
const ALTO_HOJA_CERRADA = 80;

const PRIORIDAD_SEVERIDAD: Record<string, number> = {
  ALTA: 0,
  MEDIA: 1,
  BAJA: 2
};

@Component({
  selector: 'app-radar-publico-page',
  standalone: true,
  imports: [
    RouterLink,
    A11yModule,
    LucideAngularModule,
    LogoComponent,
    RadarMapaComponent,
    RadarFiltrosComponent,
    RadarListaComponent,
    RadarMetricasComponent,
    DetalleReporteComponent
  ],
  templateUrl: './radar-publico-page.html',
  styleUrl: './radar-publico-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RadarPublicoPageComponent implements OnInit {
  private readonly datos = inject(RadarPublicoDataService);
  private readonly geo = inject(GeoAbancayService);
  private readonly destruir = inject(DestroyRef);
  readonly tema = inject(ThemeService);

  readonly esMovil = signal(
    typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(max-width: 63.99rem)').matches
  );

  readonly cargando = signal(true);
  readonly reportes = signal<readonly ReporteRadar[]>([]);
  readonly origen = signal<OrigenDatosRadar>('api');
  readonly actualizadoEn = signal<Date | null>(null);

  readonly filtros = signal<FiltrosRadar>({ ...FILTROS_RADAR_INICIALES });
  readonly orden = signal<OrdenRadar>('RECIENTES');
  readonly pagina = signal(1);
  readonly resaltado = signal<number | null>(null);
  readonly seleccionado = signal<ReporteRadar | null>(null);

  readonly panelAbierto = signal(true);
  readonly posicionHoja = signal<PosicionBottomSheet>('medio');
  readonly filtrosMovil = signal(false);
  readonly altoArrastre = signal<number | null>(null);
  readonly arrastrando = signal(false);

  readonly mapa = viewChild(RadarMapaComponent);

  readonly Info = Info;
  readonly MapPin = MapPin;
  readonly LockKeyhole = LockKeyhole;
  readonly Plus = Plus;
  readonly Sun = Sun;
  readonly Moon = Moon;
  readonly Clock3 = Clock3;
  readonly RefreshCw = RefreshCw;
  readonly PanelLeftClose = PanelLeftClose;
  readonly PanelLeftOpen = PanelLeftOpen;
  readonly SlidersHorizontal = SlidersHorizontal;
  readonly ChevronUp = ChevronUp;
  readonly ChevronDown = ChevronDown;
  readonly X = X;

  readonly tamano = computed(() => (this.esMovil() ? TAMANO_MOVIL : TAMANO_ESCRITORIO));

  readonly metricas = computed(() => this.datos.calcularMetricas(this.reportes()));

  readonly opciones = computed<OpcionesFiltros>(() => {
    const sectores = new Set<string>();
    for (const sector of this.geo.sectoresAbancay) {
      if (sector !== 'TODOS') sectores.add(sector);
    }
    for (const reporte of this.reportes()) {
      if (reporte.sector) sectores.add(reporte.sector);
    }

    const estados = ESTADOS_DISPONIBLES.filter(
      (estado) => estado.clave !== 'DESCARTADO'
    ).map((estado) => ({ valor: estado.clave, etiqueta: estado.etiqueta }));

    const categorias = CATEGORIAS_DISPONIBLES.map((categoria) => ({
      valor: categoria.clave,
      etiqueta: categoria.etiqueta
    }));

    const entidades = ENTIDADES_DISPONIBLES.map((entidad) => ({
      valor: entidad.clave,
      etiqueta: entidad.etiqueta
    }));

    return {
      sector: [
        { valor: 'TODOS', etiqueta: 'Todos' },
        ...[...sectores]
          .sort((a, b) => a.localeCompare(b, 'es'))
          .map((sector) => ({ valor: sector, etiqueta: sector }))
      ],
      categoria: [{ valor: 'TODAS', etiqueta: 'Todas' }, ...categorias],
      entidad: [{ valor: 'TODAS', etiqueta: 'Todas' }, ...entidades],
      estado: [{ valor: 'TODOS', etiqueta: 'Todos' }, ...estados]
    };
  });

  readonly activos = computed(() => {
    const filtros = this.filtros();
    return (Object.keys(FILTROS_RADAR_INICIALES) as ClaveFiltro[]).filter(
      (clave) => filtros[clave] !== FILTROS_RADAR_INICIALES[clave]
    ).length;
  });

  readonly filtrados = computed(() => {
    const filtros = this.filtros();
    const orden = this.orden();

    const lista = this.reportes().filter((reporte) => {
      if (filtros.sector !== 'TODOS' && reporte.sector !== filtros.sector) return false;
      if (filtros.categoria !== 'TODAS' && reporte.categoria !== filtros.categoria) {
        return false;
      }
      if (filtros.entidad !== 'TODAS' && reporte.entidadDestino !== filtros.entidad) {
        return false;
      }
      if (filtros.estado !== 'TODOS' && reporte.estado !== filtros.estado) return false;
      return true;
    });

    return [...lista].sort((a, b) => {
      if (orden === 'PRIORIDAD') {
        const diferencia =
          (PRIORIDAD_SEVERIDAD[a.severidad] ?? 9) -
          (PRIORIDAD_SEVERIDAD[b.severidad] ?? 9);
        if (diferencia !== 0) return diferencia;
      }

      return new Date(b.creadoEn).getTime() - new Date(a.creadoEn).getTime();
    });
  });

  readonly totalFiltrados = computed(() => this.filtrados().length);

  readonly paginaActual = computed(() => {
    const totalPaginas = Math.max(1, Math.ceil(this.totalFiltrados() / this.tamano()));
    return Math.min(this.pagina(), totalPaginas);
  });

  readonly paginados = computed(() => {
    const inicio = (this.paginaActual() - 1) * this.tamano();
    return this.filtrados().slice(inicio, inicio + this.tamano());
  });

  readonly actualizadoTexto = computed(() => {
    const fecha = this.actualizadoEn();
    if (!fecha) return 'por confirmar';
    return new Intl.DateTimeFormat('es-PE', {
      hour: '2-digit',
      minute: '2-digit'
    }).format(fecha);
  });

  private arrastre: { inicioY: number; alto: number; maximo: number } | null = null;
  private movioArrastre = false;
  private focoPrevio: HTMLElement | null = null;
  private ultimoDetalleId: number | null = null;

  ngOnInit(): void {
    this.cargar();
  }

  @HostListener('window:resize')
  alRedimensionar(): void {
    const movil =
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 63.99rem)').matches;

    this.esMovil.set(movil);
    this.altoArrastre.set(null);
    this.arrastre = null;
    this.arrastrando.set(false);

    if (!movil) {
      this.filtrosMovil.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  alEscape(): void {
    if (this.filtrosMovil()) {
      this.cerrarFiltrosMovil();
    }
  }

  cargar(): void {
    if (this.cargando() && this.reportes().length) return;

    this.cargando.set(true);

    this.datos
      .listar()
      .pipe(takeUntilDestroyed(this.destruir))
      .subscribe({
        next: (resultado) => {
          this.reportes.set(resultado.reportes);
          this.origen.set(resultado.origen);
          this.actualizadoEn.set(new Date());
          this.cargando.set(false);

          const seleccionado = this.seleccionado();
          if (seleccionado && !resultado.reportes.some((r) => r.id === seleccionado.id)) {
            this.seleccionado.set(null);
          }
        },
        error: () => {
          this.cargando.set(false);
        }
      });
  }

  aplicarFiltros(filtros: FiltrosRadar): void {
    this.filtros.set(filtros);
    this.pagina.set(1);
    this.resaltado.set(null);
  }

  limpiarFiltros(): void {
    this.aplicarFiltros({ ...FILTROS_RADAR_INICIALES });
  }

  cambiarOrden(orden: OrdenRadar): void {
    this.orden.set(orden);
    this.pagina.set(1);
    this.resaltado.set(null);
    this.desplazarALista();
  }

  cambiarPagina(pagina: number): void {
    this.pagina.set(Math.max(1, pagina));
    this.resaltado.set(null);
    this.desplazarALista();
  }

  alResaltar(id: number | null): void {
    this.resaltado.set(id);
  }

  alSeleccionarEnMapa(id: number): void {
    this.resaltado.set(id);
    const indice = this.filtrados().findIndex((reporte) => reporte.id === id);
    if (indice >= 0) {
      const pagina = Math.floor(indice / this.tamano()) + 1;
      if (pagina !== this.paginaActual()) {
        this.pagina.set(pagina);
      }

      window.setTimeout(() => {
        document.getElementById(`reporte-${id}`)?.scrollIntoView({
          behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth',
          block: 'nearest'
        });
      }, 60);
    }
  }

  abrirDetalle(reporte: ReporteRadar): void {
    const activo =
      typeof document !== 'undefined' ? document.activeElement : null;
    this.focoPrevio = activo instanceof HTMLElement ? activo : null;
    this.ultimoDetalleId = reporte.id;
    this.seleccionado.set(reporte);
    this.resaltado.set(reporte.id);
    this.mapa()?.enfocarReporte(reporte.id);
  }

  cerrarDetalle(): void {
    this.seleccionado.set(null);

    const foco = this.focoPrevio;
    const id = this.ultimoDetalleId;
    this.focoPrevio = null;

    window.setTimeout(() => {
      if (foco?.isConnected) {
        foco.focus();
        return;
      }

      const tarjeta = id !== null ? document.getElementById(`reporte-${id}`) : null;
      const destino =
        tarjeta?.querySelector<HTMLElement>('button') ??
        document.querySelector<HTMLElement>('.radar-mapa__lienzo');
      destino?.focus();
    }, 30);
  }

  alternarPanel(): void {
    const abrir = !this.panelAbierto();
    this.panelAbierto.set(abrir);
    window.setTimeout(() => {
      document
        .getElementById(abrir ? 'cerrar-panel-radar' : 'boton-abrir-panel')
        ?.focus();
    }, 0);
  }

  abrirFiltrosMovil(): void {
    this.filtrosMovil.set(true);
    window.setTimeout(() => document.getElementById('cerrar-filtros')?.focus(), 30);
  }

  cerrarFiltrosMovil(): void {
    if (!this.filtrosMovil()) return;
    this.filtrosMovil.set(false);
    window.setTimeout(() => {
      document
        .getElementById(
          this.posicionHoja() === 'cerrado' ? 'boton-filtros-flotante' : 'boton-filtros-hoja'
        )
        ?.focus();
    }, 30);
  }

  alternarHoja(): void {
    const actual = this.posicionHoja();
    this.posicionHoja.set(
      actual === 'cerrado' ? 'medio' : actual === 'medio' ? 'completo' : 'medio'
    );
  }

  iniciarArrastre(evento: PointerEvent): void {
    if (evento.pointerType === 'mouse' && evento.button !== 0) return;

    const hoja = (evento.currentTarget as HTMLElement).closest<HTMLElement>('.hoja');
    if (!hoja) return;

    this.arrastre = {
      inicioY: evento.clientY,
      alto: hoja.getBoundingClientRect().height,
      maximo: this.alturaMaximaHoja()
    };
    this.movioArrastre = false;
    this.arrastrando.set(true);
    (evento.currentTarget as HTMLElement).setPointerCapture?.(evento.pointerId);
    evento.preventDefault();
  }

  moverArrastre(evento: PointerEvent): void {
    if (!this.arrastre) return;

    const desplazamiento = this.arrastre.inicioY - evento.clientY;
    if (Math.abs(desplazamiento) > 4) this.movioArrastre = true;

    const alto = Math.min(
      this.arrastre.maximo,
      Math.max(ALTO_HOJA_CERRADA, this.arrastre.alto + desplazamiento)
    );

    this.altoArrastre.set(alto);
    evento.preventDefault();
  }

  soltarArrastre(): void {
    if (!this.arrastre) return;

    const alto = this.altoArrastre() ?? this.arrastre.alto;
    const medio = window.innerHeight * 0.52;
    const opciones: Array<{ posicion: PosicionBottomSheet; alto: number }> = [
      { posicion: 'cerrado', alto: ALTO_HOJA_CERRADA },
      { posicion: 'medio', alto: medio },
      { posicion: 'completo', alto: this.alturaMaximaHoja() }
    ];

    const cercana = opciones.reduce((mejor, opcion) =>
      Math.abs(opcion.alto - alto) < Math.abs(mejor.alto - alto) ? opcion : mejor
    );

    this.posicionHoja.set(cercana.posicion);
    this.altoArrastre.set(null);
    this.arrastrando.set(false);
    this.arrastre = null;
  }

  cancelarArrastre(): void {
    this.arrastre = null;
    this.altoArrastre.set(null);
    this.arrastrando.set(false);
    this.movioArrastre = false;
  }

  alClicAsa(): void {
    if (this.movioArrastre) {
      this.movioArrastre = false;
      return;
    }
    this.alternarHoja();
  }

  alTecladoAsa(evento: KeyboardEvent): void {
    const manejadas = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter', ' '];
    if (!manejadas.includes(evento.key)) return;

    evento.preventDefault();

    if (evento.key === 'Home') {
      this.posicionHoja.set('completo');
      return;
    }
    if (evento.key === 'End') {
      this.posicionHoja.set('cerrado');
      return;
    }
    if (evento.key === 'Enter' || evento.key === ' ') {
      this.alternarHoja();
      return;
    }

    if (evento.key === 'ArrowUp' || evento.key === 'ArrowRight') {
      this.posicionHoja.set(this.posicionHoja() === 'cerrado' ? 'medio' : 'completo');
    } else {
      this.posicionHoja.set(this.posicionHoja() === 'completo' ? 'medio' : 'cerrado');
    }
  }

  private alturaMaximaHoja(): number {
    if (typeof window === 'undefined') return 600;
    const header =
      document.querySelector<HTMLElement>('.radar-header')?.getBoundingClientRect().height ??
      72;
    return Math.max(180, window.innerHeight - header - 8);
  }

  private desplazarALista(): void {
    if (typeof document === 'undefined') return;
    const destino = document.getElementById('lista-radar');
    window.setTimeout(() => {
      destino?.scrollIntoView({
        behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth',
        block: 'start'
      });
    }, 40);
  }
}
