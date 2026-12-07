import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  OnDestroy,
  computed,
  effect,
  input,
  output,
  signal
} from '@angular/core';
import { A11yModule } from '@angular/cdk/a11y';
import { LucideAngularModule } from 'lucide-angular';
import {
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ImageOff,
  MapPin,
  MessageSquareQuote,
  Radio,
  ScanEye,
  ShieldAlert,
  X,
  ZoomIn
} from 'lucide-angular';
import { formatearEtiqueta, formatearFechaHora } from '../../../../../shared/utils/formato.utils';
import {
  obtenerCategoria,
  obtenerSeveridad
} from '../../../../../shared/constants/report.constants';
import {
  EntityChipComponent,
  StatusBadgeComponent,
  StatusTimelineComponent
} from '../../../../../shared/ui';
import type { ReporteRadar } from '../../models/radar-publico.models';

@Component({
  selector: 'app-detalle-reporte',
  standalone: true,
  imports: [
    A11yModule,
    LucideAngularModule,
    EntityChipComponent,
    StatusBadgeComponent,
    StatusTimelineComponent
  ],
  templateUrl: './detalle-reporte.html',
  styleUrl: './detalle-reporte.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DetalleReporteComponent implements OnDestroy {
  readonly reporte = input.required<ReporteRadar>();
  readonly cerrar = output<void>();

  readonly X = X;
  readonly ChevronLeft = ChevronLeft;
  readonly ChevronRight = ChevronRight;
  readonly ZoomIn = ZoomIn;
  readonly ImageOff = ImageOff;
  readonly MapPin = MapPin;
  readonly CalendarDays = CalendarDays;
  readonly Building2 = Building2;
  readonly Radio = Radio;
  readonly ShieldAlert = ShieldAlert;
  readonly ScanEye = ScanEye;
  readonly MessageSquareQuote = MessageSquareQuote;

  readonly indiceEvidencia = signal(0);
  readonly ampliada = signal(false);
  readonly errorEvidencia = signal(false);

  readonly categoria = computed(() => obtenerCategoria(this.reporte().categoria));
  readonly severidad = computed(() => obtenerSeveridad(this.reporte().severidad));
  readonly evidencias = computed(() => this.reporte().evidencias);
  readonly totalEvidencias = computed(() => this.evidencias().length);
  readonly fecha = computed(() => formatearFechaHora(this.reporte().creadoEn));
  readonly descripcion = computed(
    () => this.reporte().descripcion?.trim() || 'El reporte no incluye una descripción.'
  );
  readonly ubicacion = computed(
    () => this.reporte().ubicacion?.trim() || 'Ubicación por confirmar'
  );
  readonly canal = computed(() => formatearEtiqueta(this.reporte().canal));
  readonly notaAtencion = computed(() => this.reporte().notaAtencion?.trim() || null);
  readonly evidenciaActual = computed(
    () => this.evidencias()[this.indiceEvidencia()] ?? null
  );

  private inicioSwipe: number | null = null;
  private readonly overflowPrevio =
    typeof document !== 'undefined' ? document.body.style.overflow : '';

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
  }

  @HostListener('document:keydown', ['$event'])
  alPresionarTecla(evento: KeyboardEvent): void {
    if (evento.key === 'Escape') {
      evento.preventDefault();
      if (this.ampliada()) {
        this.ampliada.set(false);
        return;
      }
      this.cerrar.emit();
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

  alFondo(evento: MouseEvent): void {
    if (evento.target === evento.currentTarget) {
      this.cerrar.emit();
    }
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
}
