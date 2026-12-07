import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { RadarPublicoComponent } from '../../components/radar-publico/radar-publico';
import { PanelOperativoComponent } from '../../components/panel-operativo/panel-operativo';
import { IconComponent } from '../../components/icon/icon';
import { LogoComponent } from '../../components/logo/logo';
import { ThemeService } from '../../services/theme.service';
import { LoginResponse } from '../../models/alerta.models';

/**
 * Conserva la experiencia anterior en /clasico.
 * El nuevo radar vive en /radar; esta página sigue disponible para el acceso
 * institucional y como respaldo del formulario ya implementado.
 */
@Component({
  selector: 'app-legacy-page',
  standalone: true,
  imports: [RadarPublicoComponent, PanelOperativoComponent, IconComponent, LogoComponent],
  templateUrl: './legacy-page.html',
  styleUrl: './legacy-page.css'
})
export class LegacyPageComponent {
  readonly tema = inject(ThemeService);
  private readonly ruta = inject(ActivatedRoute);

  readonly vistaActiva = signal<'PUBLICO' | 'OPERATIVO'>('PUBLICO');
  readonly sesionActual = signal<LoginResponse | null>(null);
  readonly anioActual = new Date().getFullYear();

  readonly cabeceraVisible = computed(
    () => !(this.vistaActiva() === 'OPERATIVO' && this.sesionActual())
  );
  readonly contenedorVisible = computed(
    () => !(this.vistaActiva() === 'OPERATIVO' && this.sesionActual())
  );

  constructor() {
    if (this.ruta.snapshot.queryParamMap.get('panel') === '1') {
      this.vistaActiva.set('OPERATIVO');
    }
  }

  formatearEntidad(entidad: string): string {
    return (entidad || '').replace(/_/g, ' ');
  }

  irArriba(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
