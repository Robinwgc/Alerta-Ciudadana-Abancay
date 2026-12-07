import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Inbox, LucideAngularModule } from 'lucide-angular';
import type { LucideIconData } from 'lucide-angular';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './empty-state.html',
  styleUrl: './empty-state.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class EmptyStateComponent {
  readonly titulo = input('Sin reportes por ahora');
  readonly descripcion = input(
    'Cuando la ciudadanía reporte una incidencia, aparecerá aquí con su estado y entidad responsable.'
  );
  readonly icono = input<LucideIconData>(Inbox);
  readonly etiquetaAccion = input<string | null>(null);

  readonly accion = output<void>();
}
