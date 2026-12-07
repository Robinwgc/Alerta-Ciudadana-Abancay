import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { Check, Copy, House, LucideAngularModule, Map, Plus } from 'lucide-angular';
import { LottieComponent, type AnimationOptions } from 'ngx-lottie';
import { obtenerEntidad } from '../../../../../shared/constants/report.constants';
import { ToastService } from '../../../../../shared/services/toast.service';
import { StatusTimelineComponent } from '../../../../../shared/ui';
import { formatearFecha } from '../../../../../shared/utils/formato.utils';
import { prefiereMenosMovimiento } from '../../../radar-publico/utils/radar-publico.utils';
import type { ReporteCiudadanoCreado } from '../../models/reporte-ciudadano.models';

@Component({
  selector: 'app-reporte-exito',
  standalone: true,
  imports: [LottieComponent, LucideAngularModule, StatusTimelineComponent],
  templateUrl: './reporte-exito.html',
  styleUrl: './reporte-exito.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReporteExitoComponent implements OnDestroy {
  private readonly toast = inject(ToastService);
  private temporizador?: number;

  readonly reporte = input.required<ReporteCiudadanoCreado>();
  readonly verRadar = output<void>();
  readonly otroReporte = output<void>();

  readonly Check = Check;
  readonly Copy = Copy;
  readonly House = House;
  readonly Map = Map;
  readonly Plus = Plus;

  readonly copiado = signal(false);
  readonly sinAnimacion = prefiereMenosMovimiento();

  readonly opcionesLottie: AnimationOptions = {
    path: 'animations/check-exito.json',
    loop: false,
    autoplay: true,
    renderer: 'svg',
  };

  readonly entidad = computed(() => obtenerEntidad(this.reporte().entidadDestino).etiqueta);
  readonly fecha = computed(() => formatearFecha(this.reporte().creadoEn));

  ngOnDestroy(): void {
    if (this.temporizador) window.clearTimeout(this.temporizador);
  }

  async copiarCodigo(): Promise<void> {
    const codigo = this.reporte().codigo;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(codigo);
      } else {
        copiarConRespaldo(codigo);
      }

      this.copiado.set(true);
      this.toast.exito('Código copiado', 'Guárdalo para consultar el estado de tu reporte.');

      if (this.temporizador) window.clearTimeout(this.temporizador);
      this.temporizador = window.setTimeout(() => this.copiado.set(false), 3000);
    } catch {
      this.toast.error(
        'No pudimos copiar el código',
        'Puedes seleccionarlo y copiarlo manualmente.',
      );
    }
  }
}

function copiarConRespaldo(texto: string): void {
  const area = document.createElement('textarea');
  area.value = texto;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  document.execCommand('copy');
  document.body.removeChild(area);
}
