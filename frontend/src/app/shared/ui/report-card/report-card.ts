import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  signal
} from '@angular/core';
import { ArrowRight, CalendarDays, LucideAngularModule, MapPin } from 'lucide-angular';
import type { ReportePublico } from '../../../models/alerta.models';
import { formatearFechaHora } from '../../utils/formato.utils';
import {
  obtenerCategoria,
  obtenerSeveridad
} from '../../constants/report.constants';
import { EntityChipComponent } from '../entity-chip/entity-chip';
import { StatusBadgeComponent } from '../status-badge/status-badge';

@Component({
  selector: 'app-report-card',
  standalone: true,
  imports: [LucideAngularModule, EntityChipComponent, StatusBadgeComponent],
  templateUrl: './report-card.html',
  styleUrl: './report-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ReportCardComponent {
  readonly reporte = input.required<ReportePublico>();
  readonly etiquetaAccion = input('Ver detalle');

  readonly verDetalle = output<ReportePublico>();

  readonly MapPin = MapPin;
  readonly CalendarDays = CalendarDays;
  readonly ArrowRight = ArrowRight;

  readonly categoria = computed(() => obtenerCategoria(this.reporte().categoria));
  readonly severidad = computed(() => obtenerSeveridad(this.reporte().severidad));
  readonly fecha = computed(() => formatearFechaHora(this.reporte().creadoEn));
  readonly descripcion = computed(
    () => this.reporte().descripcion?.trim() || 'Reporte ciudadano sin descripción'
  );
  readonly ubicacion = computed(
    () => this.reporte().ubicacion?.trim() || 'Ubicación por confirmar'
  );
  readonly imagen = computed(() => {
    const url = this.reporte().imagenUrl;
    if (!url) return null;
    return url
      .split('|')
      .map((parte) => parte.trim())
      .find(Boolean) ?? null;
  });

  readonly errorImagen = signal(false);

  constructor() {
    effect(() => {
      this.imagen();
      this.errorImagen.set(false);
    });
  }

  marcarErrorImagen(): void {
    this.errorImagen.set(true);
  }
}
