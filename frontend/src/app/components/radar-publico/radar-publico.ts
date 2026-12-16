import { detectarTipoPorUrl, obtenerImagenes } from '../../services/evidencia-utils';
import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AlertaService } from '../../services/alerta.service';
import { AlertaModalService } from '../../services/alerta-modal.service';
import { GeoAbancayService } from '../../services/geo-abancay.service';
import { ReportePublico } from '../../models/alerta.models';
import { EnvioReporteWebService } from '../../services/envio-reporte-web.service';
import { CampoFiltroRadar, FiltrosRadarComponent } from './filtros-radar/filtros-radar';
import { filtrarReportes } from './filtros-radar/filtrar-reportes';
import { MapaRadar } from './mapa-radar';
import { MapaSelectorUbicacion } from './mapa-selector-ubicacion';
import { EvidenciasPendientes } from './evidencias-pendientes';


interface CarruselEvidencia {
  urls: string[];
  indice: number;
  descripcion: string;
}

@Component({
  selector: 'app-radar-publico',
  standalone: true,
  imports: [CommonModule, FormsModule, FiltrosRadarComponent],
  templateUrl: './radar-publico.html',
  styleUrl: './radar-publico.css'
})
export class RadarPublicoComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly alertaService = inject(AlertaService);
  private readonly envioReporte = inject(EnvioReporteWebService);
  private readonly alertaModal = inject(AlertaModalService);
  private readonly geoService = inject(GeoAbancayService);

  @ViewChild('fileInputEvidencia')
  private fileInputEvidencia?: ElementRef<HTMLInputElement>;

  private pollingTimer: ReturnType<typeof setInterval> | null = null;
  private readonly mapaRadar = new MapaRadar(this.geoService);
  private readonly mapaSelector = new MapaSelectorUbicacion();
  private readonly gestorEvidencias = new EvidenciasPendientes();

  readonly sectoresAbancay = this.geoService.sectoresAbancay;

  readonly reportes = signal<ReportePublico[]>([]);
  readonly cargando = signal(false);
  readonly ultimaActualizacion = signal<Date | null>(null);
  readonly reporteEnfocado = signal<ReportePublico | null>(null);

  readonly filtroCategoria = signal('TODAS');
  readonly filtroEntidad = signal('TODAS');
  readonly filtroSector = signal('');
  readonly filtroEstado = signal('TODOS');
  readonly textoBusqueda = signal('');

  readonly paginaActual = signal(1);
  readonly tamanioPagina = 5;

  readonly modalEvidencia = signal<CarruselEvidencia | null>(null);

  readonly mostrarFormulario = signal(false);
  readonly formDescripcion = signal('');
  readonly formUbicacion = signal('');
  readonly obteniendoUbicacion = signal(false);
  readonly estadoUbicacion = signal<string | null>(null);
  readonly mostrarMapaSelector = signal(false);
  readonly evidenciasPendientes = this.gestorEvidencias.elementos;
  readonly formContacto = signal('');
  readonly aceptaPrivacidadIA = signal(true);
  readonly enviando = signal(false);
  readonly errorEnvio = signal<string | null>(null);

  readonly reportesFiltrados = computed(() => filtrarReportes(this.reportes(), {
    texto: this.textoBusqueda(), sector: this.filtroSector(), categoria: this.filtroCategoria(),
    entidad: this.filtroEntidad(), estado: this.filtroEstado()
  }));

  readonly totalPaginas = computed(() => {
    const total = this.reportesFiltrados().length;
    return Math.max(1, Math.ceil(total / this.tamanioPagina));
  });

  readonly reportesPaginados = computed(() => {
    const pag = Math.min(this.paginaActual(), this.totalPaginas());
    const inicio = (pag - 1) * this.tamanioPagina;
    return this.reportesFiltrados().slice(inicio, inicio + this.tamanioPagina);
  });

  readonly stats = computed(() => this.geoService.calcularEstadisticas(this.reportes()));

  ngOnInit(): void {
    this.cargarReportes();
    this.pollingTimer = setInterval(() => this.cargarReportes(true), 8000);
  }

  ngAfterViewInit(): void {
    const elemento = document.getElementById('mapa-abancay');
    if (elemento) {
      this.mapaRadar.iniciar(elemento);
      this.renderizarMarcadores();
    }
  }

  ngOnDestroy(): void {
    this.destruirMapaSelector();
    this.liberarTodasLasPreviews();
    if (this.pollingTimer) clearInterval(this.pollingTimer);
    this.mapaRadar.destruir();
  }

  private renderizarMarcadores(): void {
    this.mapaRadar.mostrar(this.reportesFiltrados());
  }

  async centrarEnReporte(reporte: ReportePublico, index: number): Promise<void> {
    this.reporteEnfocado.set(reporte);
    await this.mapaRadar.centrar(reporte, index);
  }

  limpiarMapa(): void {
    this.reporteEnfocado.set(null);
    this.mapaRadar.restablecer(this.reportesFiltrados());
  }
  cambiarFiltro(fn: () => void): void {
    fn();
    this.paginaActual.set(1);
    this.reporteEnfocado.set(null);
    this.renderizarMarcadores();
  }

  actualizarFiltro(evento: { campo: CampoFiltroRadar; valor: string }): void {
    const filtros = {
      texto: this.textoBusqueda,
      sector: this.filtroSector,
      categoria: this.filtroCategoria,
      entidad: this.filtroEntidad,
      estado: this.filtroEstado
    };
    this.cambiarFiltro(() => filtros[evento.campo].set(evento.valor));
  }

  irAPagina(pag: number): void {
    if (pag >= 1 && pag <= this.totalPaginas()) {
      this.paginaActual.set(pag);
    }
  }

  cargarReportes(silencioso = false): void {
    if (!silencioso) {
      this.cargando.set(true);
    }
    this.alertaService.listarPublicos().subscribe({
      next: (data: ReportePublico[]) => {
        this.reportes.set(data);
        if (!this.reporteEnfocado()) this.renderizarMarcadores();
        this.ultimaActualizacion.set(new Date());
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
      }
    });
  }

  abrirModalReporte(): void {
    this.errorEnvio.set(null);
    this.estadoUbicacion.set(null);
    this.mostrarFormulario.set(true);
  }

  cerrarModalReporte(): void {
    if (this.enviando()) return;
    this.destruirMapaSelector();
    this.mostrarFormulario.set(false);
    this.errorEnvio.set(null);
  }

  alternarMapaSelector(): void {
    if (this.mostrarMapaSelector()) { this.destruirMapaSelector(); return; }
    this.mostrarMapaSelector.set(true);
    setTimeout(() => {
      const elemento = document.getElementById('mapa-selector-reporte');
      if (!elemento || !this.mostrarMapaSelector()) return;
      this.mapaSelector.iniciar(elemento, this.formUbicacion(), (lat, lng) => this.marcarUbicacion(lat, lng));
    });
  }

  private marcarUbicacion(lat: number, lng: number): void {
    this.formUbicacion.set(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
    this.estadoUbicacion.set('Ubicación seleccionada en el mapa. Puedes añadir una referencia al texto.');
  }

  private destruirMapaSelector(): void {
    this.mapaSelector.destruir();
    this.mostrarMapaSelector.set(false);
  }

  usarUbicacionActual(): void {
    if (this.obteniendoUbicacion() || this.enviando()) return;

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this.estadoUbicacion.set('Tu navegador no soporta geolocalización.');
      return;
    }

    this.obteniendoUbicacion.set(true);
    this.estadoUbicacion.set('Activando y obteniendo ubicación actual...');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const coordsTexto = `${lat}, ${lng}`;
        const actual = this.formUbicacion().trim();

        if (!actual || /^-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?/.test(actual)) {
          this.formUbicacion.set(coordsTexto);
        } else {
          this.formUbicacion.set(`${actual} (${coordsTexto})`);
        }

        this.obteniendoUbicacion.set(false);
        this.estadoUbicacion.set('Ubicación actual activada y registrada.');
        this.mapaSelector.centrarEnUbicacion(lat, lng);
      },
      (err) => {
        this.obteniendoUbicacion.set(false);
        if (err.code === err.PERMISSION_DENIED) {
          this.estadoUbicacion.set('Permiso de ubicación denegado. Puedes escribir la ubicación manualmente.');
        } else {
          this.estadoUbicacion.set('No se pudo obtener la ubicación actual. Intenta de nuevo o escribe una referencia.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  }

  readonly detectarTipoPorUrl = detectarTipoPorUrl;

  abrirImagenAmpliada(urls: string[], indice: number, descripcion: string): void {
    if (!urls || urls.length === 0) return;
    const safeIdx = Math.max(0, Math.min(indice, urls.length - 1));
    this.modalEvidencia.set({ urls, indice: safeIdx, descripcion });
  }

  imagenAnterior(): void {
    const actual = this.modalEvidencia();
    if (!actual || actual.urls.length <= 1) return;
    const prevIdx = (actual.indice - 1 + actual.urls.length) % actual.urls.length;
    this.modalEvidencia.set({ ...actual, indice: prevIdx });
  }

  imagenSiguiente(): void {
    const actual = this.modalEvidencia();
    if (!actual || actual.urls.length <= 1) return;
    const nextIdx = (actual.indice + 1) % actual.urls.length;
    this.modalEvidencia.set({ ...actual, indice: nextIdx });
  }

  onArchivoSeleccionado(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = input.files ? Array.from(input.files) : [];
    if (!files.length) return;

    this.gestorEvidencias.agregar(files);
    input.value = '';
  }

  quitarImagenEn(index: number): void {
    this.gestorEvidencias.quitar(index);
    if (this.fileInputEvidencia?.nativeElement) {
      this.fileInputEvidencia.nativeElement.value = '';
    }
  }

  private liberarTodasLasPreviews(): void {
    this.gestorEvidencias.limpiar();
  }

  async enviarReporte(): Promise<void> {
    const desc = this.formDescripcion().trim();
    if (!desc || this.enviando()) return;

    if (!this.aceptaPrivacidadIA()) {
      this.errorEnvio.set('Debes aceptar el aviso de privacidad y uso de IA para enviar el reporte.');
      return;
    }

    const contactoLimpio = this.formContacto().replace(/\D+/g, '').trim();
    if (this.formContacto().trim() && contactoLimpio.length < 7) {
      this.errorEnvio.set('Ingresa un número de celular válido (ej. 987654321 o 51987654321).');
      return;
    }

    this.enviando.set(true);
    this.errorEnvio.set(null);

    try {
      const res = await this.envioReporte.enviar({
        descripcion: desc,
        ubicacion: this.formUbicacion().trim() || undefined,
        contacto: contactoLimpio || undefined,
        archivos: this.evidenciasPendientes().map(item => item.file)
      });

      this.enviando.set(false);
      this.limpiarFormulario();
      this.destruirMapaSelector();
      this.mostrarFormulario.set(false);
      this.paginaActual.set(1);
      this.cargarReportes();

      this.alertaModal.mostrarExito(
        '¡Reporte generado con éxito!',
        `Registro #${res.id}: ${this.formatearEtiqueta(res.categoria)} (${res.severidad}). Entidad sugerida: ${this.formatearEtiqueta(res.entidadDestino)}. No se envió aviso a la entidad.`,
        res.entidadDestino === 'CEM_LINEA_100'
          ? 'Si puedes hacerlo de forma segura, llama a la Línea 100. Si hay peligro inmediato, llama al 105; si hay heridos, al 106. El reporte es privado y el sistema no ha avisado a estas entidades.'
          : res.entidadDestino === 'SAMU'
          ? 'Si hay heridos, llama al 106; en un accidente vial llama también al 105. El sistema no realiza estas llamadas.'
          : res.entidadDestino === 'BOMBEROS'
          ? 'Ante un incendio o humo peligroso, aléjate y llama directamente a Bomberos al 116. El sistema no realiza esa llamada.'
          : contactoLimpio
          ? `Revisa tu WhatsApp (${contactoLimpio}) para ver los datos de contacto de la entidad y el aviso de privacidad y uso de IA.`
          : res.publico ? 'Puedes seguir el estado de tu incidencia en el Radar Público.' : 'El reporte quedó privado para revisión.'
      );
    } catch {
      this.enviando.set(false);
      this.errorEnvio.set('No se pudo enviar el reporte o subir alguna evidencia.');
      this.alertaModal.mostrarError(
        'No se pudo enviar el reporte',
        'Ocurrió un problema al subir alguna evidencia o registrar la incidencia.',
        'Verifica tu conexión e inténtalo nuevamente.'
      );
    }
  }

  private limpiarFormulario(): void {
    this.formDescripcion.set('');
    this.formUbicacion.set('');
    this.obteniendoUbicacion.set(false);
    this.estadoUbicacion.set(null);
    this.liberarTodasLasPreviews();
    this.formContacto.set('');
    this.aceptaPrivacidadIA.set(true);
    if (this.fileInputEvidencia?.nativeElement) {
      this.fileInputEvidencia.nativeElement.value = '';
    }
  }

  readonly obtenerImagenes = obtenerImagenes;

  formatearEtiqueta(valor: string): string {
    if (valor === 'DERIVADO') return 'CLASIFICADO';
    return (valor || '').replace(/_/g, ' ');
  }

  etiquetaCategoria(categoria: string): string {
    switch (categoria) {
      case 'SEGURIDAD':
        return 'Seguridad Ciudadana';
      case 'VIALIDAD':
        return 'Vía y Tránsito';
      case 'LIMPIEZA':
        return 'Limpieza / Residuos';
      case 'SERVICIOS':
        return 'Servicios Básicos';
      default:
        return 'Incidencia General';
    }
  }

}
