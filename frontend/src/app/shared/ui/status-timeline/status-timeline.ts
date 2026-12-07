import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Check, LucideAngularModule } from 'lucide-angular';
import type { LucideIconData } from 'lucide-angular';
import {
  ETAPAS_REPORTE,
  obtenerEstado,
  type EtapaReporte,
  type TonoSemantico
} from '../../constants/report.constants';
import { formatearFecha, normalizarClave } from '../../utils/formato.utils';

type SituacionPaso = 'completado' | 'actual' | 'pendiente' | 'descartado';

interface PasoTimeline {
  estado: string;
  etiqueta: string;
  icono: LucideIconData;
  tono: TonoSemantico;
  situacion: SituacionPaso;
  fecha: string | null;
  fechaIso: string | null;
}

@Component({
  selector: 'app-status-timeline',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './status-timeline.html',
  styleUrl: './status-timeline.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StatusTimelineComponent {
  readonly estado = input.required<string>();
  readonly fechaCreacion = input<string | null>(null);
  readonly fechaActualizacion = input<string | null>(null);
  readonly compacto = input(false);
  /** Permite a otras consolas usar un orden de etapas distinto sin duplicar el componente. */
  readonly etapas = input<readonly EtapaReporte[]>(ETAPAS_REPORTE);

  readonly Check = Check;

  readonly pasos = computed<readonly PasoTimeline[]>(() => {
    const estado = normalizarClave(this.estado());

    if (estado === 'DESCARTADO') {
      const descartado = obtenerEstado('DESCARTADO');
      return [
        this.crearPaso('PENDIENTE', 'Recibido', 'completado', this.fechaCreacion()),
        this.crearPaso('EN_REVISION', 'En revisión', 'completado', null),
        {
          estado: descartado.clave,
          etiqueta: descartado.etiqueta,
          icono: descartado.icono,
          tono: descartado.tono,
          situacion: 'descartado',
          fecha: this.formatear(this.fechaActualizacion()),
          fechaIso: this.fechaActualizacion()
        }
      ];
    }

    const etapas = this.etapas();
    const indiceEncontrado = etapas.findIndex((etapa) => etapa.estado === estado);
    const indiceActual = indiceEncontrado < 0 ? 0 : indiceEncontrado;

    return etapas.map((etapa, indice) => {
      const definicion = obtenerEstado(etapa.estado);
      const situacion: SituacionPaso =
        indice < indiceActual ? 'completado' : indice === indiceActual ? 'actual' : 'pendiente';
      const fechaIso =
        indice === 0
          ? this.fechaCreacion()
          : indice === indiceActual
            ? this.fechaActualizacion()
            : null;

      return {
        estado: etapa.estado,
        etiqueta: etapa.etiqueta,
        icono: definicion.icono,
        tono: definicion.tono,
        situacion,
        fecha: this.formatear(fechaIso),
        fechaIso
      };
    });
  });

  descripcionSituacion(situacion: SituacionPaso): string {
    switch (situacion) {
      case 'completado':
        return 'Etapa completada';
      case 'actual':
        return 'Etapa actual';
      case 'descartado':
        return 'Reporte descartado';
      default:
        return 'Etapa pendiente';
    }
  }

  private crearPaso(
    estado: string,
    etiqueta: string,
    situacion: SituacionPaso,
    fechaIso: string | null
  ): PasoTimeline {
    const definicion = obtenerEstado(estado);
    return {
      estado,
      etiqueta,
      icono: definicion.icono,
      tono: definicion.tono,
      situacion,
      fecha: this.formatear(fechaIso),
      fechaIso
    };
  }

  private formatear(fechaIso: string | null): string | null {
    if (!fechaIso) return null;
    const fecha = formatearFecha(fechaIso);
    return fecha === 'Fecha por confirmar' ? null : fecha;
  }
}
