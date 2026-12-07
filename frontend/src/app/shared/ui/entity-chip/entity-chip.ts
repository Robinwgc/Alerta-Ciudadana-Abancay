import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { obtenerEntidad } from '../../constants/report.constants';

@Component({
  selector: 'app-entity-chip',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './entity-chip.html',
  styleUrl: './entity-chip.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class EntityChipComponent {
  readonly entidad = input.required<string>();

  readonly definicion = computed(() => obtenerEntidad(this.entidad()));
}
