import {
  AfterViewInit,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  effect,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import * as L from 'leaflet';
import { firstValueFrom } from 'rxjs';
import { AlertaService } from '../../services/alerta.service';
import { AlertaModalService } from '../../services/alerta-modal.service';
import { GeoAbancayService } from '../../services/geo-abancay.service';
import { ThemeService } from '../../services/theme.service';
import { ReporteDetalle, ReportePublico } from '../../models/alerta.models';
import { IconComponent } from '../icon/icon';

type TipoMedia = 'IMAGEN' | 'AUDIO' | 'VIDEO';

interface EvidenciaPendiente {
  file: File;
  nombre: string;
  preview: string;
  tipo: TipoMedia;
}

interface CarruselEvidencia {
  urls: string[];
  indice: number;
  descripcion: string;
}

interface CategoriaFiltro {
  valor: string;
  etiqueta: string;
  icono: string;
}

@Component({
  selector: 'app-radar-publico',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  templateUrl: './radar-publico.html',
  styleUrl: './radar-publico.css'
})
export class RadarPublicoComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly alertaService = inject(AlertaService);
  private readonly alertaModal = inject(AlertaModalService);
  private readonly geoService = inject(GeoAbancayService);
  private readonly themeService = inject(ThemeService);

  @ViewChild('fileInputEvidencia')
  private fileInputEvidencia?: ElementRef<HTMLInputElement>;

  private pollingTimer: ReturnType<typeof setInterval> | null = null;
  private map: L.Map | null = null;
  private markersLayer: L.LayerGroup | null = null;
  private tileLayer: L.TileLayer | null = null;
  private readonly markersPorId = new Map<number, L.Marker>();
  private ultimaFirmaMapa = '';

  readonly sectoresAbancay = this.geoService.sectoresAbancay;
  readonly esqueletos = [1, 2, 3];

  readonly categoriasFiltro: CategoriaFiltro[] = [
    { valor: 'TODAS', etiqueta: 'Todas', icono: 'layers' },
    { valor: 'SEGURIDAD', etiqueta: 'Seguridad', icono: 'shield' },
    { valor: 'LIMPIEZA', etiqueta: 'Limpieza', icono: 'trash' },
    { valor: 'VIALIDAD', etiqueta: 'Vialidad', icono: 'navigation' },
    { valor: 'SERVICIOS', etiqueta: 'Servicios', icono: 'activity' },
    { valor: 'OTRO', etiqueta: 'Otros', icono: 'grid' }
  ];

  readonly reportes = signal<ReportePublico[]>([]);
  readonly cargando = signal(false);
  readonly errorCarga = signal(false);
  readonly ultimaActualizacion = signal<Date | null>(null);
  readonly reporteEnfocado = signal<ReportePublico | null>(null);

  readonly filtroCategoria = signal('TODAS');
  readonly filtroEntidad = signal('TODAS');
  readonly filtroSector = signal('TODOS');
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
  readonly evidenciasPendientes = signal<EvidenciaPendiente[]>([]);
  readonly formContacto = signal('');
  readonly aceptaPrivacidadIA = signal(true);
  readonly enviando = signal(false);
  readonly errorEnvio = signal<string | null>(null);
  readonly arrastrandoArchivos = signal(false);

  readonly reportesFiltrados = computed(() => {
    const q = this.textoBusqueda().trim().toLowerCase();
    return this.reportes().filter((r) => {
      const okCat = this.filtroCategoria() === 'TODAS' || r.categoria === this.filtroCategoria();
      const okEnt = this.filtroEntidad() === 'TODAS' || r.entidadDestino === this.filtroEntidad();
      const okEst = this.filtroEstado() === 'TODOS' || r.estado === this.filtroEstado();
      const sector = this.filtroSector();
      const okSec =
        sector === 'TODOS' ||
        (r.ubicacion || '').toLowerCase().includes(sector.split('/')[0].trim().toLowerCase());
      const okTexto =
        !q ||
        (r.descripcion || '').toLowerCase().includes(q) ||
        (r.ubicacion || '').toLowerCase().includes(q) ||
        (r.entidadDestino || '').toLowerCase().includes(q);

      return okCat && okEnt && okEst && okSec && okTexto;
    });
  });

  readonly hayFiltrosActivos = computed(
    () =>
      this.textoBusqueda().trim() !== '' ||
      this.filtroCategoria() !== 'TODAS' ||
      this.filtroEntidad() !== 'TODAS' ||
      this.filtroSector() !== 'TODOS' ||
      this.filtroEstado() !== 'TODOS'
  );

  readonly conteoCategorias = computed(() => {
    const mapa = new Map<string, number>([['TODAS', this.reportes().length]]);
    for (const reporte of this.reportes()) {
      mapa.set(reporte.categoria, (mapa.get(reporte.categoria) || 0) + 1);
    }
    return mapa;
  });

  readonly totalPaginas = computed(() => {
    const total = this.reportesFiltrados().length;
    return Math.max(1, Math.ceil(total / this.tamanioPagina));
  });

  readonly reportesPaginados = computed(() => {
    const pag = Math.min(this.paginaActual(), this.totalPaginas());
    const inicio = (pag - 1) * this.tamanioPagina;
    return this.reportesFiltrados().slice(inicio, inicio + this.tamanioPagina);
  });

  readonly paginasVisibles = computed(() => {
    const total = this.totalPaginas();
    const actual = Math.min(this.paginaActual(), total);
    const inicio = Math.max(1, Math.min(actual - 2, total - 4));
    const fin = Math.min(total, inicio + 4);
    return Array.from({ length: fin - inicio + 1 }, (_, i) => inicio + i);
  });

  readonly stats = computed(() => this.geoService.calcularEstadisticas(this.reportes()));

  readonly tasaResolucion = computed(() => {
    const s = this.stats();
    return s.total ? Math.round((s.resueltas / s.total) * 100) : 0;
  });

  readonly porcentajeWhatsApp = computed(() => {
    const s = this.stats();
    return s.total ? Math.round((s.whatsappCount / s.total) * 100) : 0;
  });

  readonly porcentajeWeb = computed(() => {
    const s = this.stats();
    return s.total ? Math.round((s.webCount / s.total) * 100) : 0;
  });

  constructor() {
    effect(() => {
      this.themeService.tema();
      if (this.map) {
        this.aplicarCapaBase();
      }
    });
  }

  ngOnInit(): void {
    this.cargarReportes();
    this.pollingTimer = setInterval(() => this.cargarReportes(true), 8000);
  }

  ngAfterViewInit(): void {
    this.initMapa();
  }

  ngOnDestroy(): void {
    this.liberarTodasLasPreviews();
    if (this.pollingTimer) {
      clearInterval(this.pollingTimer);
    }
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.modalEvidencia()) {
      this.modalEvidencia.set(null);
      return;
    }
    if (this.mostrarFormulario() && !this.enviando()) {
      this.cerrarModalReporte();
    }
  }

  private initMapa(): void {
    const el = document.getElementById('mapa-abancay');
    if (!el || this.map) return;

    this.map = L.map('mapa-abancay', {
      center: [-13.6339, -72.8814],
      zoom: 14,
      zoomControl: false
    });

    L.control.zoom({ position: 'bottomright' }).addTo(this.map);
    this.aplicarCapaBase();
    this.markersLayer = L.layerGroup().addTo(this.map);
    this.renderSiCambio();
  }

  private aplicarCapaBase(): void {
    if (!this.map) return;

    if (this.tileLayer) {
      this.map.removeLayer(this.tileLayer);
      this.tileLayer = null;
    }

    const oscuro = this.themeService.esOscuro();
    this.tileLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
      maxZoom: 19,
      className: oscuro ? 'map-tiles-dark' : ''
    }).addTo(this.map);
  }

  private renderSiCambio(): void {
    const firma = JSON.stringify(
      this.reportesFiltrados().map((r) => [r.id, r.severidad, r.estado, r.ubicacion, r.categoria])
    );
    if (firma === this.ultimaFirmaMapa) return;
    this.ultimaFirmaMapa = firma;
    this.renderMarcadores();
  }

  private renderMarcadores(): void {
    if (!this.map || !this.markersLayer) return;

    this.markersLayer.clearLayers();
    this.markersPorId.clear();

    this.reportesFiltrados().forEach((reporte, index) => {
      const pos = this.geoService.resolverCoordenada(reporte, index);
      const severidad = (reporte.severidad || 'BAJA').toLowerCase();
      const claseSeveridad = ['alta', 'media', 'baja'].includes(severidad) ? severidad : 'baja';

      const icono = L.divIcon({
        className: 'map-pin-wrap',
        html: `<span class="pin-marker pin-${claseSeveridad}"></span>`,
        iconSize: [22, 22],
        iconAnchor: [11, 22],
        popupAnchor: [0, -22]
      });

      const marcador = L.marker([pos.lat, pos.lng], {
        icon: icono,
        title: `Reporte #${reporte.id} · ${this.formatearEtiqueta(reporte.categoria)}`,
        riseOnHover: true
      });

      marcador.bindPopup(this.construirPopup(reporte));
      marcador.addTo(this.markersLayer!);
      this.markersPorId.set(reporte.id, marcador);
    });
  }

  private construirPopup(reporte: ReportePublico): string {
    const descripcion = reporte.descripcion || '';
    const recortada = descripcion.length > 130 ? `${descripcion.slice(0, 130)}…` : descripcion;
    return `<div class="map-popup">
      <span class="map-popup-id">#${reporte.id} · ${this.escaparHtml(reporte.severidad)}</span>
      <strong>${this.escaparHtml(this.etiquetaCategoria(reporte.categoria))}</strong>
      <p>${this.escaparHtml(recortada)}</p>
      <div class="map-popup-meta">
        <span class="tag">${this.escaparHtml(reporte.ubicacion || 'Abancay')}</span>
        <span class="tag entidad">${this.escaparHtml(this.formatearEtiqueta(reporte.entidadDestino))}</span>
      </div>
    </div>`;
  }

  async centrarEnReporte(reporte: ReportePublico, index: number): Promise<void> {
    if (!this.map) return;

    this.reporteEnfocado.set(reporte);
    const pos = await this.geoService.resolverCoordenadaAsync(reporte, index);
    this.map.setView([pos.lat, pos.lng], 17, { animate: true });

    const marcador = this.markersPorId.get(reporte.id);
    if (marcador) {
      marcador.setLatLng([pos.lat, pos.lng]);
      marcador.openPopup();
    }

    document.getElementById('mapa-incidencias')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  }

  limpiarMapa(): void {
    this.reporteEnfocado.set(null);
    this.map?.closePopup();
    this.map?.setView([-13.6339, -72.8814], 14, { animate: true });
  }

  cambiarFiltro(fn: () => void): void {
    fn();
    this.paginaActual.set(1);
    const enfocado = this.reporteEnfocado();
    if (enfocado && !this.reportesFiltrados().some((r) => r.id === enfocado.id)) {
      this.reporteEnfocado.set(null);
    }
    this.renderSiCambio();
  }

  limpiarFiltros(): void {
    this.textoBusqueda.set('');
    this.filtroCategoria.set('TODAS');
    this.filtroEntidad.set('TODAS');
    this.filtroSector.set('TODOS');
    this.filtroEstado.set('TODOS');
    this.paginaActual.set(1);
    this.reporteEnfocado.set(null);
    this.renderSiCambio();
  }

  contarCategoria(valor: string): number {
    return this.conteoCategorias().get(valor) || 0;
  }

  irAPagina(pag: number): void {
    if (pag >= 1 && pag <= this.totalPaginas()) {
      this.paginaActual.set(pag);
    }
  }

  irAlMapa(): void {
    document.getElementById('mapa-incidencias')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  }

  cargarReportes(silencioso = false): void {
    if (!silencioso) {
      this.cargando.set(true);
    }
    this.alertaService.listarPublicos().subscribe({
      next: (data: ReportePublico[]) => {
        this.reportes.set(data);
        this.ultimaActualizacion.set(new Date());
        this.errorCarga.set(false);
        this.cargando.set(false);
        this.renderSiCambio();
      },
      error: () => {
        this.cargando.set(false);
        this.errorCarga.set(true);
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
    this.mostrarFormulario.set(false);
    this.errorEnvio.set(null);
    this.arrastrandoArchivos.set(false);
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
      },
      (err) => {
        this.obteniendoUbicacion.set(false);
        if (err.code === err.PERMISSION_DENIED) {
          this.estadoUbicacion.set(
            'Permiso de ubicación denegado. Puedes escribir la ubicación manualmente.'
          );
        } else {
          this.estadoUbicacion.set(
            'No se pudo obtener la ubicación actual. Intenta de nuevo o escribe una referencia.'
          );
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  }

  detectarTipoPorMime(mime: string | undefined, nombre: string): TipoMedia {
    const m = (mime || '').toLowerCase();
    const n = (nombre || '').toLowerCase();
    if (
      m.startsWith('audio/') ||
      (/\.(mp3|wav|ogg|m4a|aac|opus|webm)$/.test(n) && m.startsWith('audio'))
    ) {
      return 'AUDIO';
    }
    if (m.startsWith('video/') || /\.(mp4|mov|avi|mkv|webm)$/.test(n)) {
      return 'VIDEO';
    }
    return 'IMAGEN';
  }

  detectarTipoPorUrl(url: string): TipoMedia {
    const limpio = (url || '').split('?')[0].toLowerCase();
    if (/_audio_|\/audio_|\.(mp3|wav|ogg|m4a|aac|opus)$/.test(limpio)) {
      return 'AUDIO';
    }
    if (/_video_|\/video_|\.(mp4|mov|avi|mkv|webm)$/.test(limpio)) {
      return 'VIDEO';
    }
    return 'IMAGEN';
  }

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
    this.agregarArchivos(files);
    input.value = '';
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.arrastrandoArchivos.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.arrastrandoArchivos.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.arrastrandoArchivos.set(false);
    const files = event.dataTransfer?.files ? Array.from(event.dataTransfer.files) : [];
    this.agregarArchivos(files);
  }

  private agregarArchivos(files: File[]): void {
    if (!files.length) return;
    const nuevas: EvidenciaPendiente[] = files.map((file) => ({
      file,
      nombre: file.name,
      preview: URL.createObjectURL(file),
      tipo: this.detectarTipoPorMime(file.type, file.name)
    }));
    this.evidenciasPendientes.update((prev) => [...prev, ...nuevas]);
  }

  quitarImagenEn(index: number): void {
    this.evidenciasPendientes.update((prev) => {
      const target = prev[index];
      if (target) {
        URL.revokeObjectURL(target.preview);
      }
      return prev.filter((_, i) => i !== index);
    });
    if (this.fileInputEvidencia?.nativeElement) {
      this.fileInputEvidencia.nativeElement.value = '';
    }
  }

  private liberarTodasLasPreviews(): void {
    for (const item of this.evidenciasPendientes()) {
      URL.revokeObjectURL(item.preview);
    }
    this.evidenciasPendientes.set([]);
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
      const urlsSubidas: string[] = [];
      for (const item of this.evidenciasPendientes()) {
        const resImg: { url: string } = await firstValueFrom(
          this.alertaService.subirEvidencia(item.file)
        );
        if (resImg?.url) {
          urlsSubidas.push(resImg.url);
        }
      }

      const imagenUrlFinal = urlsSubidas.length > 0 ? urlsSubidas.join('|') : undefined;

      const res: ReporteDetalle = await firstValueFrom(
        this.alertaService.crearReporteWeb({
          descripcion: desc,
          ubicacion: this.formUbicacion().trim() || undefined,
          imagenUrl: imagenUrlFinal,
          canal: 'WEB',
          origenContacto: contactoLimpio || undefined
        })
      );

      this.enviando.set(false);
      this.limpiarFormulario();
      this.mostrarFormulario.set(false);
      this.paginaActual.set(1);
      this.cargarReportes();

      this.alertaModal.mostrarExito(
        '¡Reporte generado con éxito!',
        `Registro #${res.id} clasificado en ${this.formatearEtiqueta(res.categoria)} (${res.severidad}) y derivado a ${this.formatearEtiqueta(res.entidadDestino)}.`,
        contactoLimpio
          ? `Revisa tu WhatsApp (${contactoLimpio}) para ver los datos de contacto de la entidad y el aviso de privacidad y uso de IA.`
          : 'Puedes seguir el estado de tu incidencia en el Radar Público.'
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

  obtenerImagenes(imagenUrl: string | null): string[] {
    if (!imagenUrl) return [];
    return imagenUrl
      .split('|')
      .map((u) => u.trim())
      .filter(Boolean);
  }

  formatearEtiqueta(valor: string): string {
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

  etiquetaCategoriaCorta(categoria: string): string {
    switch (categoria) {
      case 'SEGURIDAD':
        return 'Seguridad';
      case 'VIALIDAD':
        return 'Vialidad';
      case 'LIMPIEZA':
        return 'Limpieza';
      case 'SERVICIOS':
        return 'Servicios';
      default:
        return 'Otros';
    }
  }

  iconoCategoria(categoria: string): string {
    switch (categoria) {
      case 'SEGURIDAD':
        return 'shield';
      case 'VIALIDAD':
        return 'navigation';
      case 'LIMPIEZA':
        return 'trash';
      case 'SERVICIOS':
        return 'activity';
      default:
        return 'grid';
    }
  }

  private escaparHtml(txt: string): string {
    return (txt || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
