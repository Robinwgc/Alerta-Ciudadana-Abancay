import { Component, signal } from '@angular/core';
import { RadarPublicoComponent } from './components/radar-publico/radar-publico';
import { PanelOperativoComponent } from './components/panel-operativo/panel-operativo';
import { LoginResponse } from './models/alerta.models';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RadarPublicoComponent, PanelOperativoComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  readonly vistaActiva = signal<'PUBLICO' | 'OPERATIVO'>('PUBLICO');
  readonly sesionActual = signal<LoginResponse | null>(null);

  formatearEntidad(entidad: string): string {
    return (entidad || '').replace(/_/g, ' ');
  }
}
