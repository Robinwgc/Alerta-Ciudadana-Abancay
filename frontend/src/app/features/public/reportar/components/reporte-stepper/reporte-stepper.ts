import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Check, LucideAngularModule } from 'lucide-angular';
import { PASOS_WIZARD, type PasoWizard } from '../../data/reportar.constants';

@Component({
  selector: 'app-reporte-stepper',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './reporte-stepper.html',
  styleUrl: './reporte-stepper.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReporteStepperComponent {
  readonly paso = input.required<number>();
  readonly pasos = input<readonly PasoWizard[]>(PASOS_WIZARD);

  readonly Check = Check;

  readonly porcentaje = computed(() => {
    const total = Math.max(1, this.pasos().length);
    return Math.round(((this.paso() + 1) / total) * 100);
  });

  readonly completados = computed(() => Math.min(this.paso(), this.pasos().length));

  estado(indice: number): 'completado' | 'actual' | 'pendiente' {
    if (indice < this.paso()) return 'completado';
    if (indice === this.paso()) return 'actual';
    return 'pendiente';
  }

  etiquetaEstado(indice: number): string {
    const estado = this.estado(indice);
    if (estado === 'completado') return 'Completado';
    if (estado === 'actual') return 'Paso actual';
    return 'Pendiente';
  }
}
