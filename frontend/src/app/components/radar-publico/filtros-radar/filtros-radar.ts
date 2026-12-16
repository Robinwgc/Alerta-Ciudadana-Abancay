import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';

export type CampoFiltroRadar = 'texto' | 'sector' | 'categoria' | 'entidad' | 'estado';

@Component({
  selector: 'app-filtros-radar',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './filtros-radar.html',
  styleUrl: './filtros-radar.css'
})
export class FiltrosRadarComponent {
  @Input() sectores: readonly string[] = [];
  @Input() texto = '';
  @Input() sector = '';
  @Input() categoria = 'TODAS';
  @Input() entidad = 'TODAS';
  @Input() estado = 'TODOS';
  @Output() filtroCambiado = new EventEmitter<{ campo: CampoFiltroRadar; valor: string }>();

  cambiar(campo: CampoFiltroRadar, valor: string): void {
    this.filtroCambiado.emit({ campo, valor });
  }
}
