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
import * as L from 'leaflet';
import { firstValueFrom } from 'rxjs';
import { AlertaService } from '../../services/alerta.service';
import { AlertaModalService } from '../../services/alerta-modal.service';
import { GeoAbancayService } from '../../services/geo-abancay.service';
import { ReporteDetalle, ReportePublico } from '../../models/alerta.models';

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

@Component({
  selector: 'app-radar-publico',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './radar-publico.html',
  styleUrl: './radar-publico.css'
})
export class RadarPublicoComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly alertaService = inject(AlertaService);
  private readonly alertaModal = inject(AlertaModalService);
  private readonly geoService = inject(GeoAbancayService);

  @ViewChild('fileInputEvidencia')
  private fileInputEvidencia?: ElementRef<HTMLInputElement>;

  private pollingTimer: ReturnType<typeof setInterval> | null = null;
  private map: L.Map | null = null;
  private mapaSelector: L.Map | null = null;
  private marcadorSelector: L.CircleMarker | null = null;
  private markersLayer: L.LayerGroup | null = null;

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
  readonly evidenciasPendientes = signal<EvidenciaPendiente[]>([]);
  readonly formContacto = signal('');
  readonly aceptaPrivacidadIA = signal(true);
  readonly enviando = signal(false);
  readonly errorEnvio = signal<string | null>(null);

  readonly reportesFiltrados = computed(() => {
    const q = this.textoBusqueda().trim().toLowerCase();
    return this.reportes().filter((r) => {
      const okCat = this.filtroCategoria() === 'TODAS' || r.categoria === this.filtroCategoria();
      const okEnt = this.filtroEntidad() === 'TODAS' || r.entidadDestino === this.filtroEntidad();
      const estado = this.filtroEstado();
      const okEst = estado === 'TODOS' || r.estado === estado ||
        (estado === 'CLASIFICADO' && r.estado === 'DERIVADO');
      const normalizar = (valor: string) => valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      const sector = normalizar(this.filtroSector().trim());
      const okSec = !sector || normalizar(r.ubicacion || '').includes(sector);
      const okTexto =
        !q ||
        (r.descripcion || '').toLowerCase().includes(q) ||
        (r.ubicacion || '').toLowerCase().includes(q) ||
        (r.entidadDestino || '').toLowerCase().includes(q);

      return okCat && okEnt && okEst && okSec && okTexto;
    });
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

  readonly stats = computed(() => this.geoService.calcularEstadisticas(this.reportes()));

  ngOnInit(): void {
    this.cargarReportes();
    this.pollingTimer = setInterval(() => this.cargarReportes(true), 8000);
  }

  ngAfterViewInit(): void {
    this.initMapa();
  }

  ngOnDestroy(): void {
    this.destruirMapaSelector();
    this.liberarTodasLasPreviews();
    if (this.pollingTimer) {
      clearInterval(this.pollingTimer);
    }
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
  }

  private initMapa(): void {
    const el = document.getElementById('mapa-abancay');
    if (!el || this.map) return;

    this.map = L.map('mapa-abancay', {
      center: [-13.6339, -72.8814],
      zoom: 14
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap'
    }).addTo(this.map);

    this.markersLayer = L.layerGroup().addTo(this.map);
    this.renderizarMarcadores();
  }

  private renderizarMarcadores(): void {
    if (!this.markersLayer) return;
    this.markersLayer.clearLayers();
    this.reportesFiltrados().forEach((reporte, index) => {
      const pos = this.geoService.resolverCoordenada(reporte, index);
      const color = reporte.severidad === 'ALTA' ? '#e64f55' : reporte.severidad === 'MEDIA' ? '#ef9b34' : '#248ac3';
      const marker = L.circleMarker([pos.lat, pos.lng], {
        radius: 8, color: '#fff', weight: 2, fillColor: color, fillOpacity: .95
      });
      marker.bindPopup(`<strong>#${reporte.id} · ${this.escaparHtml(this.formatearEtiqueta(reporte.categoria))}</strong><br/>` +
        `${this.escaparHtml(reporte.descripcion)}<br/><small>Ubicación: ${this.escaparHtml(reporte.ubicacion || 'aproximada')}</small>`);
      marker.addTo(this.markersLayer!);
    });
  }

  async centrarEnReporte(reporte: ReportePublico, index: number): Promise<void> {
    if (!this.map || !this.markersLayer) return;

    this.reporteEnfocado.set(reporte);
    const pos = await this.geoService.resolverCoordenadaAsync(reporte, index);

    this.markersLayer.clearLayers();
    const color =
      reporte.severidad === 'ALTA' ? '#ef4444' : reporte.severidad === 'MEDIA' ? '#f59e0b' : '#38bdf8';

    const marker = L.circleMarker([pos.lat, pos.lng], {
      radius: 10,
      color: '#f8fafc',
      weight: 2.5,
      fillColor: color,
      fillOpacity: 0.95
    });

    marker.bindPopup(
      `<strong>#${reporte.id} · ${this.formatearEtiqueta(reporte.categoria)}</strong><br/>` +
        `${this.escaparHtml(reporte.descripcion)}<br/>` +
        `<small>${this.escaparHtml(reporte.ubicacion || 'Abancay')} · ${this.formatearEtiqueta(reporte.entidadDestino)}</small>`
    );

    marker.addTo(this.markersLayer);
    this.map.setView([pos.lat, pos.lng], 17, { animate: true });
    marker.openPopup();
  }

  limpiarMapa(): void {
    this.reporteEnfocado.set(null);
    this.renderizarMarcadores();
    if (this.map) {
      this.map.setView([-13.6339, -72.8814], 14, { animate: true });
    }
  }

  cambiarFiltro(fn: () => void): void {
    fn();
    this.paginaActual.set(1);
    this.reporteEnfocado.set(null);
    this.renderizarMarcadores();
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
      const actual = this.formUbicacion().match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
      const centro: L.LatLngExpression = actual ? [Number(actual[1]), Number(actual[2])] : [-13.6339, -72.8814];
      this.mapaSelector = L.map(elemento, { center: centro, zoom: actual ? 17 : 14 });
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap'
      }).addTo(this.mapaSelector);
      if (actual) this.marcarUbicacion(Number(actual[1]), Number(actual[2]));
      this.mapaSelector.on('click', (evento: L.LeafletMouseEvent) => this.marcarUbicacion(evento.latlng.lat, evento.latlng.lng));
      this.mapaSelector.invalidateSize();
    });
  }

  private marcarUbicacion(lat: number, lng: number): void {
    if (!this.mapaSelector) return;
    const punto: L.LatLngExpression = [lat, lng];
    if (this.marcadorSelector) this.marcadorSelector.setLatLng(punto);
    else this.marcadorSelector = L.circleMarker(punto, { radius: 9, color: '#fff', weight: 3, fillColor: '#ef4444', fillOpacity: 1 }).addTo(this.mapaSelector);
    this.formUbicacion.set(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
    this.estadoUbicacion.set('Ubicación seleccionada en el mapa. Puedes añadir una referencia al texto.');
  }

  private destruirMapaSelector(): void {
    this.mapaSelector?.remove();
    this.mapaSelector = null;
    this.marcadorSelector = null;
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
        if (this.mapaSelector) {
          this.mapaSelector.setView([lat, lng], 17);
          if (this.marcadorSelector) this.marcadorSelector.setLatLng([lat, lng]);
          else this.marcadorSelector = L.circleMarker([lat, lng], { radius: 9, color: '#fff', weight: 3, fillColor: '#ef4444', fillOpacity: 1 }).addTo(this.mapaSelector);
        }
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

  detectarTipoPorMime(mime: string | undefined, nombre: string): TipoMedia {
    const m = (mime || '').toLowerCase();
    const n = (nombre || '').toLowerCase();
    if (m.startsWith('audio/') || (/\.(mp3|wav|ogg|m4a|aac|opus|webm)$/.test(n) && m.startsWith('audio'))) {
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
    if (!files.length) return;

    const nuevas: EvidenciaPendiente[] = files.map((file) => ({
      file,
      nombre: file.name,
      preview: URL.createObjectURL(file),
      tipo: this.detectarTipoPorMime(file.type, file.name)
    }));

    this.evidenciasPendientes.update((prev) => [...prev, ...nuevas]);
    input.value = '';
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

  obtenerImagenes(imagenUrl: string | null): string[] {
    if (!imagenUrl) return [];
    return imagenUrl
      .split('|')
      .map((u) => u.trim())
      .filter(Boolean);
  }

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

  private escaparHtml(txt: string): string {
    return (txt || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}
