import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Check, LockKeyhole, LucideAngularModule, Phone } from 'lucide-angular';
import {
  AVISO_EMERGENCIA,
  CATEGORIAS_CIUDADANAS,
  MAX_DESCRIPCION,
  MIN_DESCRIPCION,
} from '../../data/reportar.constants';
import type { CategoriaCiudadana, ErroresPaso1 } from '../../models/reporte-ciudadano.models';

@Component({
  selector: 'app-categoria-selector',
  standalone: true,
  imports: [FormsModule, LucideAngularModule],
  templateUrl: './categoria-selector.html',
  styleUrl: './categoria-selector.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoriaSelectorComponent {
  readonly categoria = model<CategoriaCiudadana | null>(null);
  readonly descripcion = model('');
  readonly nombre = model('');
  readonly telefono = model('');
  readonly mostrarErrores = input(false);
  readonly errores = input<ErroresPaso1>({
    categoria: null,
    descripcion: null,
    telefono: null,
  });

  readonly Check = Check;
  readonly LockKeyhole = LockKeyhole;
  readonly Phone = Phone;
  readonly avisoEmergencia = AVISO_EMERGENCIA;
  readonly maxDescripcion = MAX_DESCRIPCION;
  readonly minDescripcion = MIN_DESCRIPCION;

  readonly categoriasPrincipales = CATEGORIAS_CIUDADANAS.filter(
    (categoria) => categoria.clave !== 'OTRO',
  );
  readonly categoriaOtro = CATEGORIAS_CIUDADANAS.find((categoria) => categoria.clave === 'OTRO')!;

  readonly longitudDescripcion = computed(() => this.descripcion().length);
  readonly contadorEnAlerta = computed(
    () =>
      this.longitudDescripcion() > this.maxDescripcion ||
      (this.mostrarErrores() && !!this.errores().descripcion),
  );
  readonly descripcionDescrita = computed(
    () =>
      `ayuda-descripcion${
        this.mostrarErrores() && this.errores().descripcion ? ' error-descripcion' : ''
      }`,
  );
  readonly telefonoDescrito = computed(
    () =>
      `ayuda-telefono${this.mostrarErrores() && this.errores().telefono ? ' error-telefono' : ''}`,
  );

  seleccionar(clave: CategoriaCiudadana): void {
    this.categoria.set(clave);
  }
}
