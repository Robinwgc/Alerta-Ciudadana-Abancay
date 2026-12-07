import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Check,
  CircleAlert,
  CircleCheckBig,
  LoaderCircle,
  LucideAngularModule,
  MessageSquareQuote,
  RotateCcw,
  ShieldCheck,
} from 'lucide-angular';
import { LottieComponent, type AnimationOptions } from 'ngx-lottie';
import { Select } from 'primeng/select';
import { Textarea } from 'primeng/textarea';
import { prefiereMenosMovimiento } from '../../../../public/radar-publico/utils/radar-publico.utils';
import { obtenerEstado } from '../../../../../shared/constants/report.constants';
import { ToastService } from '../../../../../shared/services/toast.service';
import { StatusBadgeComponent } from '../../../../../shared/ui';
import { formatearFechaHora } from '../../../../../shared/utils/formato.utils';
import {
  REGLAS_TRANSICION_PREDETERMINADAS,
  opcionesSiguientes,
} from '../../../constants/consola.constants';
import type {
  EstadoConsola,
  OpcionEstado,
  ReglasTransicion,
  ReporteBandeja,
} from '../../../models/consola.models';
import { ConsolaBandejaService } from '../../../services/consola-bandeja.service';

const MIN_COMENTARIO = 5;
const MAX_COMENTARIO = 500;

@Component({
  selector: 'app-atencion-formulario',
  standalone: true,
  imports: [
    FormsModule,
    LucideAngularModule,
    Select,
    Textarea,
    StatusBadgeComponent,
    LottieComponent,
  ],
  templateUrl: './atencion-formulario.html',
  styleUrl: './atencion-formulario.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AtencionFormularioComponent {
  private readonly bandeja = inject(ConsolaBandejaService);
  private readonly toast = inject(ToastService);

  readonly reporte = input.required<ReporteBandeja>();
  readonly reglas = input<ReglasTransicion>(REGLAS_TRANSICION_PREDETERMINADAS);
  readonly guardando = input(false);

  readonly guardandoCambio = output<boolean>();
  readonly guardado = output<ReporteBandeja>();
  readonly cerrarSolicitado = output<void>();

  readonly Check = Check;
  readonly CircleAlert = CircleAlert;
  readonly CircleCheckBig = CircleCheckBig;
  readonly LoaderCircle = LoaderCircle;
  readonly MessageSquareQuote = MessageSquareQuote;
  readonly RotateCcw = RotateCcw;
  readonly ShieldCheck = ShieldCheck;

  readonly minComentario = MIN_COMENTARIO;
  readonly maxComentario = MAX_COMENTARIO;

  readonly estadoDestino = signal<EstadoConsola | null>(null);
  readonly comentario = signal('');
  readonly intentoEnvio = signal(false);
  readonly confirmandoResuelto = signal(false);
  readonly errorGuardado = signal<string | null>(null);
  readonly recienResuelto = signal(false);

  readonly opcionesLottie: AnimationOptions = {
    path: 'animations/check-exito.json',
    loop: false,
    autoplay: true,
    renderer: 'svg',
  };

  readonly sinAnimacion = prefiereMenosMovimiento();

  readonly opcionesEstado = computed<readonly OpcionEstado[]>(() =>
    opcionesSiguientes(this.reporte().estado, this.reglas()),
  );

  readonly yaResuelto = computed(() => this.reporte().estado === 'RESUELTO');

  readonly estadoActualDefinicion = computed(() => obtenerEstado(this.reporte().estado));

  readonly comentarioLimpio = computed(() => this.comentario().trim());

  readonly errorValidacion = computed<string | null>(() => {
    if (!this.intentoEnvio()) return null;
    if (!this.estadoDestino()) {
      return 'Selecciona el nuevo estado para continuar.';
    }
    const largo = this.comentarioLimpio().length;
    if (largo === 0) {
      return 'El comentario de atención es obligatorio al cambiar el estado.';
    }
    if (largo < MIN_COMENTARIO) {
      return `Escribe al menos ${MIN_COMENTARIO} caracteres para dejar registro claro.`;
    }
    if (largo > MAX_COMENTARIO) {
      return `El comentario no puede superar los ${MAX_COMENTARIO} caracteres.`;
    }
    return null;
  });

  readonly puedeEnviar = computed(
    () =>
      !this.guardando() &&
      !this.yaResuelto() &&
      this.opcionesEstado().length > 0 &&
      this.estadoDestino() !== null,
  );

  readonly etiquetaDestino = computed(() => {
    const destino = this.estadoDestino();
    return destino ? obtenerEstado(destino).etiqueta : '';
  });

  readonly fechaActualizacion = computed(() =>
    formatearFechaHora(this.reporte().actualizadoEn),
  );

  private ultimoIdInicializado: number | null = null;

  constructor() {
    effect(() => {
      const actual = this.reporte();
      const opciones = this.opcionesEstado();

      untracked(() => {
        if (this.ultimoIdInicializado !== actual.id) {
          this.ultimoIdInicializado = actual.id;
          this.estadoDestino.set(opciones[0]?.valor ?? null);
          this.comentario.set('');
          this.intentoEnvio.set(false);
          this.confirmandoResuelto.set(false);
          this.errorGuardado.set(null);
          this.recienResuelto.set(false);
          return;
        }

        const sigueValida = opciones.some((op) => op.valor === this.estadoDestino());
        if (!sigueValida) {
          this.estadoDestino.set(opciones[0]?.valor ?? null);
        }
      });
    });
  }

  alCambiarEstado(valor: EstadoConsola): void {
    this.estadoDestino.set(valor);
    this.confirmandoResuelto.set(false);
    this.errorGuardado.set(null);
  }

  alEscribirComentario(valor: string): void {
    this.comentario.set(valor.slice(0, MAX_COMENTARIO));
    this.errorGuardado.set(null);
  }

  solicitarGuardado(evento: Event): void {
    evento.preventDefault();
    if (this.guardando() || this.yaResuelto()) return;

    this.intentoEnvio.set(true);
    this.errorGuardado.set(null);

    if (this.errorValidacion()) return;

    if (this.estadoDestino() === 'RESUELTO' && !this.confirmandoResuelto()) {
      this.confirmandoResuelto.set(true);
      return;
    }

    void this.ejecutarGuardado();
  }

  cancelarConfirmacion(): void {
    if (this.guardando()) return;
    this.confirmandoResuelto.set(false);
  }

  async confirmarCierre(): Promise<void> {
    if (this.guardando()) return;
    await this.ejecutarGuardado();
  }

  private async ejecutarGuardado(): Promise<void> {
    const destino = this.estadoDestino();
    if (!destino || this.guardando()) return;

    this.guardandoCambio.emit(true);
    this.errorGuardado.set(null);

    try {
      const actualizado = await this.bandeja.actualizarEstado({
        id: this.reporte().id,
        estado: destino,
        comentario: this.comentarioLimpio(),
      });

      this.confirmandoResuelto.set(false);
      this.intentoEnvio.set(false);
      this.comentario.set('');

      const etiqueta = obtenerEstado(actualizado.estado).etiqueta;
      this.toast.exito(
        `Reporte ${actualizado.codigo} actualizado`,
        `Pasó a estado ${etiqueta}. La bandeja ya refleja el cambio.`,
      );

      if (actualizado.estado === 'RESUELTO') {
        this.recienResuelto.set(true);
      }

      this.guardado.emit(actualizado);
    } catch (error) {
      const mensaje =
        error instanceof Error
          ? error.message
          : 'No se pudo guardar la atención. Tu comentario se conservó para reintentar.';
      this.errorGuardado.set(mensaje);
      this.confirmandoResuelto.set(false);
      this.toast.error('Error al guardar atención', mensaje);
    } finally {
      this.guardandoCambio.emit(false);
    }
  }
}
