import { A11yModule } from '@angular/cdk/a11y';
import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  OnDestroy,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import {
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  ImageOff,
  LucideAngularModule,
  MapPin,
  Radio,
  Sparkles,
  Eye,
  MessageSquareQuote,
  X,
  ZoomIn,
} from 'lucide-angular';
import {
  obtenerCategoria,
  obtenerSeveridad,
} from '../../../../../shared/constants/report.constants';
import {
  EntityChipComponent,
  StatusBadgeComponent,
  StatusTimelineComponent,
} from '../../../../../shared/ui';
import { formatearEtiqueta, formatearFechaHora } from '../../../../../shared/utils/formato.utils';
import {
  ETAPAS_CONSULA,
  REGLAS_TRANSICION_PREDETERMINADAS,
} from '../../../constants/consola.constants';
import type { ReglasTransicion, ReporteBandeja } from '../../../models/consola.models';
import { AtencionFormularioComponent } from '../atencion-formulario/atencion-formulario';
import { MiniMapaReporteComponent } from '../mini-mapa-reporte/mini-mapa-reporte';

@Component({
  selector: 'app-atencion-reporte-modal',
  standalone: true,
  imports: [
    A11yModule,
    LucideAngularModule,
    EntityChipComponent,
    StatusBadgeComponent,
    StatusTimelineComponent,
    MiniMapaReporteComponent,
    AtencionFormularioComponent,
  ],
  templateUrl: './atencion-reporte-modal.html',
  styleUrl: './atencion-reporte-modal.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AtencionReporteModalComponent implements OnDestroy {
  readonly reporte = input.required<ReporteBandeja>();
  readonly reglas = input<ReglasTransicion>(REGLAS_TRANSICION_PREDETERMINADAS);
  readonly soloLectura = input(false);
  readonly tituloContexto = input<string | null>(null);

  readonly cerrar = output<void>();
  readonly actualizado = output<ReporteBandeja>();

  readonly Building2 = Building2;
  readonly CalendarDays = CalendarDays;
  readonly ChevronLeft = ChevronLeft;
  readonly ChevronRight = ChevronRight;
  readonly Clock3 = Clock3;
  readonly ImageOff = ImageOff;
  readonly MapPin = MapPin;
  readonly Radio = Radio;
  readonly Sparkles = Sparkles;
  readonly Eye = Eye;
  readonly MessageSquareQuote = MessageSquareQuote;
  readonly X = X;
  readonly ZoomIn = ZoomIn;

  readonly etapasConsola = ETAPAS_CONSULA;

  readonly indiceEvidencia = signal(0);
  readonly ampliada = signal(false);
  readonly errorEvidencia = signal(false);
  readonly guardando = signal(false);

  readonly categoria = computed(() => obtenerCategoria(this.reporte().categoria));
  readonly severidad = computed(() => obtenerSeveridad(this.reporte().severidad));
  readonly evidencias = computed(() => this.reporte().evidencias);
  readonly totalEvidencias = computed(() => this.evidencias().length);
  readonly evidenciaActual = computed(
    () => this.evidencias()[this.indiceEvidencia()] ?? null,
  );
  readonly fechaCreacion = computed(() => formatearFechaHora(this.reporte().creadoEn));
  readonly fechaActualizacion = computed(() => formatearFechaHora(this.reporte().actualizadoEn));
  readonly canal = computed(() => formatearEtiqueta(this.reporte().canal));

  private inicioSwipe: number | null = null;
  private readonly overflowPrevio =
    typeof document !== 'undefined' ? document.body.style.overflow : '';
  private readonly elementoRetorno =
    typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;

  constructor() {
    if (typeof document !== 'undefined') {
      document.body.style.overflow = 'hidden';
    }

    effect(() => {
      const total = this.totalEvidencias();
      if (this.indiceEvidencia() >= total) {
        this.indiceEvidencia.set(Math.max(0, total - 1));
      }
    });

    effect(() => {
      this.evidenciaActual();
      this.errorEvidencia.set(false);
    });
  }

  ngOnDestroy(): void {
    if (typeof document !== 'undefined') {
      document.body.style.overflow = this.overflowPrevio;
    }
    window.setTimeout(() => {
      if (this.elementoRetorno && this.elementoRetorno.isConnected) {
        this.elementoRetorno.focus();
      }
    }, 0);
  }

  @HostListener('document:keydown', ['$event'])
  alPresionarTecla(evento: KeyboardEvent): void {
    if (evento.key === 'Escape') {
      evento.preventDefault();
      if (this.ampliada()) {
        this.ampliada.set(false);
        return;
      }
      if (!this.guardando()) {
        this.cerrar.emit();
      }
      return;
    }

    const objetivo = evento.target as HTMLElement | null;
    if (objetivo && ['INPUT', 'TEXTAREA', 'SELECT'].includes(objetivo.tagName)) {
      return;
    }

    if (this.ampliada() || this.totalEvidencias() < 2) return;

    if (evento.key === 'ArrowLeft') {
      evento.preventDefault();
      this.anterior();
    } else if (evento.key === 'ArrowRight') {
      evento.preventDefault();
      this.siguiente();
    }
  }

  solicitarCierre(): void {
    if (this.guardando()) return;
    this.cerrar.emit();
  }

  alFondo(evento: MouseEvent): void {
    if (evento.target === evento.currentTarget) {
      this.solicitarCierre();
    }
  }

  anterior(): void {
    const total = this.totalEvidencias();
    if (total < 2) return;
    this.indiceEvidencia.set((this.indiceEvidencia() - 1 + total) % total);
  }

  siguiente(): void {
    const total = this.totalEvidencias();
    if (total < 2) return;
    this.indiceEvidencia.set((this.indiceEvidencia() + 1) % total);
  }

  irA(indice: number): void {
    this.indiceEvidencia.set(indice);
  }

  ampliar(): void {
    if (this.evidenciaActual() && !this.errorEvidencia()) {
      this.ampliada.set(true);
    }
  }

  marcarErrorEvidencia(): void {
    this.errorEvidencia.set(true);
  }

  iniciarSwipe(evento: PointerEvent): void {
    if (this.totalEvidencias() < 2) return;
    this.inicioSwipe = evento.clientX;
    (evento.currentTarget as HTMLElement).setPointerCapture?.(evento.pointerId);
  }

  terminarSwipe(evento: PointerEvent): void {
    if (this.inicioSwipe === null) return;
    const desplazamiento = evento.clientX - this.inicioSwipe;
    this.inicioSwipe = null;
    if (Math.abs(desplazamiento) < 45) return;
    if (desplazamiento > 0) {
      this.anterior();
    } else {
      this.siguiente();
    }
  }

  cancelarSwipe(): void {
    this.inicioSwipe = null;
  }

  alGuardarAtencion(reporteActualizado: ReporteBandeja): void {
    this.actualizado.emit(reporteActualizado);
  }
}
