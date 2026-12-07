import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { LucideAngularModule, TriangleAlert } from 'lucide-angular';
import { ContadorAnimadoComponent } from '../../../../public/radar-publico/components/contador-animado/contador-animado';
import { obtenerEstado, type DefinicionSemantica } from '../../../../../shared/constants/report.constants';
import { ESTADOS_CONSULA } from '../../../constants/consola.constants';
import type { EstadoConsola, ResumenBandeja } from '../../../models/consola.models';

interface TarjetaResumen {
  estado: EstadoConsola;
  definicion: DefinicionSemantica;
  conteo: number;
  subtitulo: string;
}

const SUBTITULOS_ESTADO: Readonly<Record<EstadoConsola, string>> = {
  PENDIENTE: 'Por revisar',
  DERIVADO: 'Asignados',
  EN_REVISION: 'En curso',
  RESUELTO: 'Cerrados',
};

@Component({
  selector: 'app-consola-resumen',
  standalone: true,
  imports: [LucideAngularModule, ContadorAnimadoComponent],
  templateUrl: './consola-resumen.html',
  styleUrl: './consola-resumen.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsolaResumenComponent {
  readonly resumen = input.required<ResumenBandeja>();
  readonly estadoActivo = input<'TODOS' | EstadoConsola>('TODOS');
  readonly cargando = input(false);

  readonly seleccionarEstado = output<'TODOS' | EstadoConsola>();

  readonly TriangleAlert = TriangleAlert;

  readonly tarjetas = computed<readonly TarjetaResumen[]>(() => {
    const r = this.resumen();
    const conteos: Record<EstadoConsola, number> = {
      PENDIENTE: r.pendiente,
      DERIVADO: r.derivado,
      EN_REVISION: r.enRevision,
      RESUELTO: r.resuelto,
    };

    return ESTADOS_CONSULA.map((estado) => ({
      estado,
      definicion: obtenerEstado(estado),
      conteo: conteos[estado],
      subtitulo: SUBTITULOS_ESTADO[estado],
    }));
  });

  alternar(estado: EstadoConsola): void {
    const siguiente = this.estadoActivo() === estado ? 'TODOS' : estado;
    this.seleccionarEstado.emit(siguiente);
  }
}
