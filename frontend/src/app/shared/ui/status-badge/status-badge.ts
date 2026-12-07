import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { obtenerEstado } from '../../constants/report.constants';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './status-badge.html',
  styleUrl: './status-badge.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StatusBadgeComponent {
  readonly estado = input.required<string>();
  readonly tamano = input<'sm' | 'md'>('md');

  readonly definicion = computed(() => obtenerEstado(this.estado()));
  readonly tamanoIcono = computed(() => (this.tamano() === 'sm' ? 12 : 14));
}
