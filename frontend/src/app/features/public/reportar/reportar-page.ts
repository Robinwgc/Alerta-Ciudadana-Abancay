import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleAlert,
  Clock3,
  LoaderCircle,
  LucideAngularModule,
  Moon,
  Send,
  ShieldCheck,
  Sun,
} from 'lucide-angular';
import { LogoComponent } from '../../../components/logo/logo';
import { GeoAbancayService } from '../../../services/geo-abancay.service';
import { ThemeService } from '../../../services/theme.service';
import { ToastService } from '../../../shared/services/toast.service';
import { formatearFechaHora } from '../../../shared/utils/formato.utils';
import { ReporteStepperComponent } from './components/reporte-stepper/reporte-stepper';
import { CategoriaSelectorComponent } from './components/categoria-selector/categoria-selector';
import { UbicacionSelectorComponent } from './components/ubicacion-selector/ubicacion-selector';
import { EvidenciasSelectorComponent } from './components/evidencias-selector/evidencias-selector';
import { ReporteResumenComponent } from './components/reporte-resumen/reporte-resumen';
import { ReporteExitoComponent } from './components/reporte-exito/reporte-exito';
import { CATEGORIAS_CIUDADANAS, MIN_DESCRIPCION } from './data/reportar.constants';
import type {
  BorradorReporteCiudadano,
  CategoriaCiudadana,
  ErroresPaso1,
  ErroresPaso2,
  EvidenciaCiudadana,
  ProgresoEnvio,
  ReporteCiudadanoCreado,
} from './models/reporte-ciudadano.models';
import { ReporteCiudadanoService } from './services/reporte-ciudadano.service';
import { eliminarBorrador, guardarBorrador, leerBorrador } from './utils/borrador.utils';

type VistaReportar = 'wizard' | 'exito';

@Component({
  selector: 'app-reportar-page',
  standalone: true,
  imports: [
    RouterLink,
    LucideAngularModule,
    LogoComponent,
    ReporteStepperComponent,
    CategoriaSelectorComponent,
    UbicacionSelectorComponent,
    EvidenciasSelectorComponent,
    ReporteResumenComponent,
    ReporteExitoComponent,
  ],
  templateUrl: './reportar-page.html',
  styleUrl: './reportar-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportarPageComponent implements OnDestroy {
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly servicio = inject(ReporteCiudadanoService);
  private readonly geo = inject(GeoAbancayService);
  private readonly anfitrion = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly primerEfecto = { actual: true };
  private temporizadorFoco?: number;

  readonly tema = inject(ThemeService);

  readonly vista = signal<VistaReportar>('wizard');
  readonly paso = signal(0);
  readonly categoria = signal<CategoriaCiudadana | null>(null);
  readonly descripcion = signal('');
  readonly nombre = signal('');
  readonly telefono = signal('');
  readonly lat = signal<number | null>(null);
  readonly lng = signal<number | null>(null);
  readonly sector = signal('');
  readonly referencia = signal('');
  readonly evidencias = signal<EvidenciaCiudadana[]>([]);

  readonly mostrarErrores = signal(false);
  readonly enviando = signal(false);
  readonly errorEnvio = signal<string | null>(null);
  readonly progresoEnvio = signal<ProgresoEnvio | null>(null);
  readonly reporteCreado = signal<ReporteCiudadanoCreado | null>(null);
  readonly borradorDisponible = signal<BorradorReporteCiudadano | null>(null);

  readonly ArrowLeft = ArrowLeft;
  readonly ArrowRight = ArrowRight;
  readonly Check = Check;
  readonly CircleAlert = CircleAlert;
  readonly Clock3 = Clock3;
  readonly LoaderCircle = LoaderCircle;
  readonly Moon = Moon;
  readonly Send = Send;
  readonly ShieldCheck = ShieldCheck;
  readonly Sun = Sun;

  readonly categorias = CATEGORIAS_CIUDADANAS;
  readonly totalPasos = 4;

  readonly erroresPaso1 = computed<ErroresPaso1>(() => ({
    categoria: this.categoria() ? null : 'Elige el tipo de problema para continuar.',
    descripcion: this.validarDescripcion(),
    telefono: this.validarTelefono(),
  }));

  readonly erroresPaso2 = computed<ErroresPaso2>(() => {
    const lat = this.lat();
    const lng = this.lng();
    const fuera = lat !== null && lng !== null && !this.estaDentroDeAbancay(lat, lng);

    return {
      ubicacion:
        lat === null || lng === null
          ? 'Marca el punto en el mapa para continuar.'
          : fuera
            ? 'El pin está fuera del área urbana de Abancay. Muévelo dentro del recuadro punteado.'
            : null,
      sector: this.sector().trim() ? null : 'Elige el sector donde ocurrió.',
    };
  });

  readonly paso1Valido = computed(
    () =>
      !this.erroresPaso1().categoria &&
      !this.erroresPaso1().descripcion &&
      !this.erroresPaso1().telefono,
  );

  readonly paso2Valido = computed(
    () => !this.erroresPaso2().ubicacion && !this.erroresPaso2().sector,
  );

  readonly hayOptimizando = computed(() =>
    this.evidencias().some((evidencia) => evidencia.estado === 'optimizando'),
  );

  readonly hayErroresEnPaso = computed(() => {
    if (!this.mostrarErrores()) return false;
    if (this.paso() === 0) return !this.paso1Valido();
    if (this.paso() === 1) return !this.paso2Valido();
    return false;
  });

  readonly resumenCategoria = computed(
    () => this.categorias.find((categoria) => categoria.clave === this.categoria()) ?? null,
  );

  readonly fechaBorrador = computed(() => {
    const borrador = this.borradorDisponible();
    return borrador ? formatearFechaHora(borrador.actualizadoEn) : '';
  });

  readonly porcentajeEnvio = computed(() => this.progresoEnvio()?.porcentaje ?? 0);
  readonly detalleEnvio = computed(() => this.progresoEnvio()?.detalle ?? 'Preparando tu reporte…');

  readonly etiquetaSiguiente = computed(() => (this.paso() === 3 ? 'Enviar reporte' : 'Siguiente'));

  constructor() {
    this.borradorDisponible.set(leerBorrador());

    effect(() => {
      const vista = this.vista();
      const paso = this.paso();
      const categoria = this.categoria();
      const descripcion = this.descripcion();
      const nombre = this.nombre();
      const telefono = this.telefono();
      const lat = this.lat();
      const lng = this.lng();
      const sector = this.sector();
      const referencia = this.referencia();

      if (this.primerEfecto.actual) {
        this.primerEfecto.actual = false;
        return;
      }

      if (vista === 'exito') return;

      const tieneContenido =
        categoria !== null ||
        descripcion.trim().length > 0 ||
        nombre.trim().length > 0 ||
        telefono.trim().length > 0 ||
        lat !== null ||
        lng !== null ||
        sector.trim().length > 0 ||
        referencia.trim().length > 0;

      if (!tieneContenido) {
        eliminarBorrador();
        return;
      }

      guardarBorrador({
        version: 1,
        actualizadoEn: new Date().toISOString(),
        paso,
        categoria,
        descripcion,
        nombre,
        telefono,
        lat,
        lng,
        sector,
        referencia,
      });
    });
  }

  ngOnDestroy(): void {
    if (this.temporizadorFoco) window.clearTimeout(this.temporizadorFoco);

    for (const evidencia of this.evidencias()) {
      URL.revokeObjectURL(evidencia.preview);
    }
  }

  /** Si la persona empieza a escribir, el borrador visible ya quedó atrás. */
  @HostListener('input')
  @HostListener('change')
  alEditar(): void {
    this.cancelarFocoPendiente();
    if (this.borradorDisponible()) this.borradorDisponible.set(null);
  }

  /** No robemos el foco si la persona ya se movió a un campo o botón. */
  @HostListener('focusin', ['$event'])
  alEnfocar(evento: FocusEvent): void {
    const destino = evento.target as HTMLElement | null;
    if (!destino || destino.id.startsWith('titulo-')) return;
    this.cancelarFocoPendiente();
  }

  irA(paso: number, limpiarErrores = true): void {
    if (this.enviando()) return;

    const destino = Math.min(Math.max(paso, 0), this.totalPasos - 1);
    this.paso.set(destino);
    if (limpiarErrores) this.mostrarErrores.set(false);
    this.errorEnvio.set(null);
    this.desplazarAlInicio();
    this.enfocarPaso(destino);
  }

  atras(): void {
    if (this.enviando()) return;
    if (this.paso() === 0) {
      void this.router.navigateByUrl('/radar');
      return;
    }
    this.irA(this.paso() - 1);
  }

  siguiente(): void {
    if (this.enviando()) return;

    if (this.paso() === 3) {
      void this.enviar();
      return;
    }

    if (this.paso() === 2 && this.hayOptimizando()) {
      this.toast.informacion('Estamos preparando tus fotos', 'En unos segundos podrás continuar.');
      return;
    }

    this.mostrarErrores.set(true);

    if (!this.pasoValido(this.paso())) {
      this.enfocarPaso(this.paso());
      return;
    }

    this.irA(this.paso() + 1);
  }

  editarPaso(paso: number): void {
    this.irA(paso);
  }

  async enviar(): Promise<void> {
    if (this.enviando()) return;

    this.mostrarErrores.set(true);

    if (!this.paso1Valido()) {
      this.irA(0, false);
      return;
    }

    if (!this.paso2Valido()) {
      this.irA(1, false);
      return;
    }

    if (this.hayOptimizando()) {
      this.toast.informacion(
        'Estamos preparando tus fotos',
        'El reporte se enviará cuando terminen.',
      );
      return;
    }

    const lat = this.lat();
    const lng = this.lng();
    const categoria = this.categoria();
    if (lat === null || lng === null || !categoria) return;

    const validas = this.evidencias().filter((evidencia) => evidencia.estado !== 'error');

    this.enviando.set(true);
    this.errorEnvio.set(null);
    this.progresoEnvio.set({ porcentaje: 2, detalle: 'Preparando tu reporte…' });

    this.evidencias.update((lista) =>
      lista.map((evidencia) =>
        evidencia.estado === 'error'
          ? evidencia
          : { ...evidencia, estado: 'subiendo', progreso: 0 },
      ),
    );

    try {
      const creado = await this.servicio.crearReporte(
        {
          categoria,
          descripcion: this.descripcion().trim(),
          lat,
          lng,
          sector: this.sector().trim(),
          referencia: this.referencia().trim() || undefined,
          nombre: this.nombre().trim() || undefined,
          telefono: this.telefono().trim() || undefined,
          imagenes: validas.map((evidencia) => evidencia.archivo),
        },
        (progreso) => {
          this.progresoEnvio.set(progreso);

          if (progreso.indiceImagen === undefined) return;
          const evidencia = validas[progreso.indiceImagen];
          if (!evidencia) return;

          this.evidencias.update((lista) =>
            lista.map((item) =>
              item.id === evidencia.id ? { ...item, progreso: progreso.porcentaje } : item,
            ),
          );
        },
      );

      this.reporteCreado.set(creado);
      this.vista.set('exito');
      this.progresoEnvio.set(null);
      eliminarBorrador();
      this.borradorDisponible.set(null);

      this.toast.exito('¡Reporte enviado!', `Tu código de seguimiento es ${creado.codigo}.`);

      this.enfocarExito();
    } catch (error) {
      this.errorEnvio.set(this.mensajeDeError(error));
      this.evidencias.update((lista) =>
        lista.map((evidencia) =>
          evidencia.estado === 'subiendo'
            ? { ...evidencia, estado: 'lista', progreso: 100 }
            : evidencia,
        ),
      );
      this.progresoEnvio.set(null);
      this.toast.error(
        'No pudimos enviar tu reporte',
        'Tus datos siguen aquí. Revisa tu conexión e inténtalo de nuevo.',
      );
    } finally {
      this.enviando.set(false);
    }
  }

  restaurarBorrador(): void {
    const borrador = this.borradorDisponible();
    if (!borrador) return;

    this.categoria.set(borrador.categoria);
    this.descripcion.set(borrador.descripcion);
    this.nombre.set(borrador.nombre);
    this.telefono.set(borrador.telefono);
    this.lat.set(borrador.lat);
    this.lng.set(borrador.lng);
    this.sector.set(borrador.sector);
    this.referencia.set(borrador.referencia);

    let destino = Math.min(Math.max(borrador.paso, 0), this.totalPasos - 1);
    if (!this.paso1Valido() && destino > 0) destino = 0;
    else if (!this.paso2Valido() && destino > 1) destino = 1;

    this.paso.set(destino);
    this.mostrarErrores.set(false);
    this.borradorDisponible.set(null);

    this.toast.informacion('Borrador restaurado', 'Puedes continuar donde lo dejaste.');
    this.desplazarAlInicio();
    this.enfocarPaso(destino);
  }

  descartarBorrador(): void {
    eliminarBorrador();
    this.borradorDisponible.set(null);
    this.toast.informacion('Empezaste de nuevo', 'El borrador anterior se descartó.');
  }

  hacerOtroReporte(): void {
    for (const evidencia of this.evidencias()) {
      URL.revokeObjectURL(evidencia.preview);
    }

    this.evidencias.set([]);
    this.categoria.set(null);
    this.descripcion.set('');
    this.nombre.set('');
    this.telefono.set('');
    this.lat.set(null);
    this.lng.set(null);
    this.sector.set('');
    this.referencia.set('');
    this.paso.set(0);
    this.vista.set('wizard');
    this.reporteCreado.set(null);
    this.errorEnvio.set(null);
    this.mostrarErrores.set(false);
    this.progresoEnvio.set(null);
    eliminarBorrador();
    this.desplazarArriba();
    this.enfocarPaso(0);
  }

  verRadar(): void {
    void this.router.navigateByUrl('/radar');
  }

  private pasoValido(paso: number): boolean {
    if (paso === 0) return this.paso1Valido();
    if (paso === 1) return this.paso2Valido();
    if (paso === 2) return !this.hayOptimizando();
    return this.paso1Valido() && this.paso2Valido() && !this.hayOptimizando();
  }

  private validarDescripcion(): string | null {
    const texto = this.descripcion().trim();

    if (!texto) return 'Cuéntanos qué está pasando para poder ayudarte.';
    if (texto.length < MIN_DESCRIPCION) {
      return `Agrega un poco más de detalle (mínimo ${MIN_DESCRIPCION} caracteres).`;
    }
    return null;
  }

  private validarTelefono(): string | null {
    const texto = this.telefono().trim();
    if (!texto) return null;

    const digitos = texto.replace(/[\s()+-]/g, '');
    return /^\d{6,15}$/.test(digitos) ? null : 'Revisa el número: debe tener entre 6 y 15 dígitos.';
  }

  private estaDentroDeAbancay(lat: number, lng: number): boolean {
    return this.geo.estaDentroDeAbancay(lat, lng);
  }

  private mensajeDeError(error: unknown): string {
    const mensaje = error instanceof Error ? error.message : '';
    const texto = mensaje.toLowerCase();

    if (texto.includes('413') || texto.includes('too large') || texto.includes('pesad')) {
      return 'Las fotos pesan demasiado para el servidor. Quita una o vuelve a intentarlo.';
    }
    if (texto.includes('network') || texto.includes('conexión') || texto.includes('conectar')) {
      return 'No pudimos conectar con el servidor. Revisa tu internet y vuelve a intentarlo.';
    }
    return 'El servicio no respondió como esperábamos. Tus datos están a salvo; inténtalo otra vez en un momento.';
  }

  private enfocarPaso(paso: number): void {
    this.cancelarFocoPendiente();
    this.temporizadorFoco = window.setTimeout(() => {
      this.temporizadorFoco = undefined;
      document.getElementById(`titulo-paso-${paso}`)?.focus({ preventScroll: true });
    }, 80);
  }

  private enfocarExito(): void {
    this.cancelarFocoPendiente();
    this.temporizadorFoco = window.setTimeout(() => {
      this.temporizadorFoco = undefined;
      this.desplazarArriba();
      document.getElementById('titulo-exito')?.focus({ preventScroll: true });
    }, 120);
  }

  private cancelarFocoPendiente(): void {
    if (!this.temporizadorFoco) return;
    window.clearTimeout(this.temporizadorFoco);
    this.temporizadorFoco = undefined;
  }

  private desplazarAlInicio(): void {
    const destino = this.anfitrion.nativeElement.querySelector<HTMLElement>('.wizard');
    if (!destino) return;

    destino.scrollIntoView({
      behavior: this.prefiereMovimientoReducido() ? 'auto' : 'smooth',
      block: 'start',
    });
  }

  private desplazarArriba(): void {
    window.scrollTo({
      top: 0,
      behavior: this.prefiereMovimientoReducido() ? 'auto' : 'smooth',
    });
  }

  private prefiereMovimientoReducido(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }
}
