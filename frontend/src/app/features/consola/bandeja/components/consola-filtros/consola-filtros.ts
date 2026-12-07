import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  CalendarRange,
  CircleDot,
  ListFilter,
  MapPin,
  RotateCcw,
  Search,
  Shapes,
  SlidersHorizontal,
  TriangleAlert,
  X,
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { DatePicker } from 'primeng/datepicker';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import {
  CATEGORIAS_DISPONIBLES,
  SEVERIDADES_DISPONIBLES,
  obtenerCategoria,
  obtenerEstado,
  obtenerSeveridad,
} from '../../../../../shared/constants/report.constants';
import { AutoAnimateDirective } from '../../../../../shared/directives/auto-animate.directive';
import { formatearFecha } from '../../../../../shared/utils/formato.utils';
import {
  ESTADOS_CONSULA,
  FILTROS_BANDEJA_INICIALES,
  SECTORES_CONSULA,
} from '../../../constants/consola.constants';
import type { EstadoConsola, FiltrosBandeja, SeveridadConsola } from '../../../models/consola.models';

interface OpcionFiltro {
  valor: string;
  etiqueta: string;
}

type ClaveChip = keyof FiltrosBandeja;

interface ChipFiltroActivo {
  clave: ClaveChip;
  grupo: string;
  valor: string;
}

@Component({
  selector: 'app-consola-filtros',
  standalone: true,
  imports: [
    FormsModule,
    LucideAngularModule,
    Select,
    DatePicker,
    InputText,
    AutoAnimateDirective,
  ],
  templateUrl: './consola-filtros.html',
  styleUrl: './consola-filtros.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsolaFiltrosComponent implements OnDestroy {
  readonly filtros = input.required<FiltrosBandeja>();
  readonly total = input(0);
  readonly cargando = input(false);

  readonly cambio = output<FiltrosBandeja>();

  readonly CalendarRange = CalendarRange;
  readonly CircleDot = CircleDot;
  readonly ListFilter = ListFilter;
  readonly MapPin = MapPin;
  readonly RotateCcw = RotateCcw;
  readonly Search = Search;
  readonly Shapes = Shapes;
  readonly SlidersHorizontal = SlidersHorizontal;
  readonly TriangleAlert = TriangleAlert;
  readonly X = X;

  readonly textoBusqueda = signal('');
  readonly panelExpandidoMovil = signal(false);

  readonly opcionesEstado: readonly OpcionFiltro[] = [
    { valor: 'TODOS', etiqueta: 'Todos los estados' },
    ...ESTADOS_CONSULA.map((estado) => ({
      valor: estado,
      etiqueta: obtenerEstado(estado).etiqueta,
    })),
  ];

  readonly opcionesCategoria: readonly OpcionFiltro[] = [
    { valor: 'TODAS', etiqueta: 'Todas las categorías' },
    ...CATEGORIAS_DISPONIBLES.map((categoria) => ({
      valor: categoria.clave,
      etiqueta: categoria.etiqueta,
    })),
  ];

  readonly opcionesSector: readonly OpcionFiltro[] = [
    { valor: 'TODOS', etiqueta: 'Todos los sectores' },
    ...SECTORES_CONSULA.map((sector) => ({ valor: sector, etiqueta: sector })),
  ];

  readonly opcionesSeveridad: readonly OpcionFiltro[] = [
    { valor: 'TODAS', etiqueta: 'Todas las severidades' },
    ...SEVERIDADES_DISPONIBLES.map((severidad) => ({
      valor: severidad.clave,
      etiqueta: severidad.etiqueta,
    })),
  ];

  readonly fechaDesdeObj = computed(() => parsearFechaLocal(this.filtros().desde));
  readonly fechaHastaObj = computed(() => parsearFechaLocal(this.filtros().hasta));
  readonly hoy = new Date();

  readonly chips = computed<readonly ChipFiltroActivo[]>(() => {
    const f = this.filtros();
    const resultado: ChipFiltroActivo[] = [];

    if (f.busqueda.trim()) {
      resultado.push({ clave: 'busqueda', grupo: 'Búsqueda', valor: `“${f.busqueda.trim()}”` });
    }
    if (f.estado !== FILTROS_BANDEJA_INICIALES.estado) {
      resultado.push({
        clave: 'estado',
        grupo: 'Estado',
        valor: obtenerEstado(f.estado).etiqueta,
      });
    }
    if (f.categoria !== FILTROS_BANDEJA_INICIALES.categoria) {
      resultado.push({
        clave: 'categoria',
        grupo: 'Categoría',
        valor: obtenerCategoria(f.categoria).etiqueta,
      });
    }
    if (f.sector !== FILTROS_BANDEJA_INICIALES.sector) {
      resultado.push({ clave: 'sector', grupo: 'Sector', valor: f.sector });
    }
    if (f.severidad !== FILTROS_BANDEJA_INICIALES.severidad) {
      resultado.push({
        clave: 'severidad',
        grupo: 'Severidad',
        valor: obtenerSeveridad(f.severidad).etiqueta,
      });
    }
    if (f.desde) {
      resultado.push({
        clave: 'desde',
        grupo: 'Desde',
        valor: formatearFecha(`${f.desde}T12:00:00`),
      });
    }
    if (f.hasta) {
      resultado.push({
        clave: 'hasta',
        grupo: 'Hasta',
        valor: formatearFecha(`${f.hasta}T12:00:00`),
      });
    }

    return resultado;
  });

  readonly hayFiltros = computed(() => this.chips().length > 0);

  private temporizadorBusqueda?: number;

  constructor() {
    effect(() => {
      const busquedaActual = this.filtros().busqueda;
      if (busquedaActual !== this.textoBusqueda()) {
        this.textoBusqueda.set(busquedaActual);
      }
    });
  }

  ngOnDestroy(): void {
    if (this.temporizadorBusqueda) {
      window.clearTimeout(this.temporizadorBusqueda);
    }
  }

  alEscribirBusqueda(valor: string): void {
    this.textoBusqueda.set(valor);
    if (this.temporizadorBusqueda) {
      window.clearTimeout(this.temporizadorBusqueda);
    }
    this.temporizadorBusqueda = window.setTimeout(() => {
      if (this.filtros().busqueda !== valor) {
        this.cambio.emit({ ...this.filtros(), busqueda: valor });
      }
    }, 280);
  }

  limpiarBusqueda(): void {
    if (this.temporizadorBusqueda) {
      window.clearTimeout(this.temporizadorBusqueda);
    }
    this.textoBusqueda.set('');
    if (this.filtros().busqueda !== '') {
      this.cambio.emit({ ...this.filtros(), busqueda: '' });
    }
  }

  actualizarEstado(estado: 'TODOS' | EstadoConsola): void {
    this.cambio.emit({ ...this.filtros(), estado });
  }

  actualizarCategoria(categoria: string): void {
    this.cambio.emit({ ...this.filtros(), categoria });
  }

  actualizarSector(sector: string): void {
    this.cambio.emit({ ...this.filtros(), sector });
  }

  actualizarSeveridad(severidad: 'TODAS' | SeveridadConsola): void {
    this.cambio.emit({ ...this.filtros(), severidad });
  }

  actualizarFecha(clave: 'desde' | 'hasta', fecha: Date | null): void {
    const iso = formatearFechaIsoLocal(fecha);
    const actual = this.filtros();
    const siguiente: FiltrosBandeja = { ...actual, [clave]: iso };

    if (siguiente.desde && siguiente.hasta && siguiente.desde > siguiente.hasta) {
      if (clave === 'desde') {
        siguiente.hasta = siguiente.desde;
      } else {
        siguiente.desde = siguiente.hasta;
      }
    }

    this.cambio.emit(siguiente);
  }

  quitarChip(clave: ClaveChip): void {
    if (clave === 'busqueda') {
      this.limpiarBusqueda();
      return;
    }

    this.cambio.emit({
      ...this.filtros(),
      [clave]: FILTROS_BANDEJA_INICIALES[clave],
    });
  }

  limpiarTodo(): void {
    if (this.temporizadorBusqueda) {
      window.clearTimeout(this.temporizadorBusqueda);
    }
    this.textoBusqueda.set('');
    this.cambio.emit({ ...FILTROS_BANDEJA_INICIALES });
  }

  alternarPanelMovil(): void {
    this.panelExpandidoMovil.update((v) => !v);
  }
}

function parsearFechaLocal(iso: string | null): Date | null {
  if (!iso) return null;
  const partes = iso.split('-').map(Number);
  if (partes.length !== 3 || partes.some(Number.isNaN)) return null;
  return new Date(partes[0], partes[1] - 1, partes[2]);
}

function formatearFechaIsoLocal(fecha: Date | null): string | null {
  if (!(fecha instanceof Date) || Number.isNaN(fecha.getTime())) return null;
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}
