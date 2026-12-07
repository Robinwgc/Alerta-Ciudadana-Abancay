import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import type { LucideIconData } from 'lucide-angular';
import {
  Building2,
  CircleDot,
  ListFilter,
  MapPin,
  RotateCcw,
  Shapes,
  X
} from 'lucide-angular';
import { Select } from 'primeng/select';
import {
  FILTROS_RADAR_INICIALES,
  type ClaveFiltro,
  type FiltrosRadar,
  type OpcionesFiltros
} from '../../models/radar-publico.models';

interface CampoFiltro {
  clave: ClaveFiltro;
  etiqueta: string;
  icono: LucideIconData;
}

interface ChipFiltro {
  clave: ClaveFiltro;
  grupo: string;
  valor: string;
}

const CAMPOS: readonly CampoFiltro[] = [
  { clave: 'sector', etiqueta: 'Sector', icono: MapPin },
  { clave: 'categoria', etiqueta: 'Categoría', icono: Shapes },
  { clave: 'entidad', etiqueta: 'Entidad', icono: Building2 },
  { clave: 'estado', etiqueta: 'Estado', icono: CircleDot }
];

const NOMBRE_GRUPO: Record<ClaveFiltro, string> = {
  sector: 'Sector',
  categoria: 'Categoría',
  entidad: 'Entidad',
  estado: 'Estado'
};

@Component({
  selector: 'app-radar-filtros',
  standalone: true,
  imports: [FormsModule, LucideAngularModule, Select],
  templateUrl: './radar-filtros.html',
  styleUrl: './radar-filtros.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RadarFiltrosComponent {
  readonly filtros = input.required<FiltrosRadar>();
  readonly opciones = input.required<OpcionesFiltros>();
  readonly total = input(0);
  readonly mostrarEncabezado = input(true);
  readonly cargando = input(false);

  readonly cambio = output<FiltrosRadar>();

  readonly campos = CAMPOS;
  readonly RotateCcw = RotateCcw;
  readonly ListFilter = ListFilter;
  readonly X = X;

  readonly chips = computed<readonly ChipFiltro[]>(() => {
    const filtros = this.filtros();
    const opciones = this.opciones();

    return CAMPOS.filter(
      (campo) => filtros[campo.clave] !== FILTROS_RADAR_INICIALES[campo.clave]
    ).map((campo) => {
      const opcion = opciones[campo.clave].find(
        (item) => item.valor === filtros[campo.clave]
      );

      return {
        clave: campo.clave,
        grupo: NOMBRE_GRUPO[campo.clave],
        valor: opcion?.etiqueta ?? filtros[campo.clave]
      };
    });
  });

  readonly hayFiltros = computed(() => this.chips().length > 0);

  actualizar(clave: ClaveFiltro, valor: string): void {
    this.cambio.emit({ ...this.filtros(), [clave]: valor });
  }

  quitar(clave: ClaveFiltro): void {
    this.cambio.emit({
      ...this.filtros(),
      [clave]: FILTROS_RADAR_INICIALES[clave]
    });
  }

  limpiar(): void {
    this.cambio.emit({ ...FILTROS_RADAR_INICIALES });
  }
}
