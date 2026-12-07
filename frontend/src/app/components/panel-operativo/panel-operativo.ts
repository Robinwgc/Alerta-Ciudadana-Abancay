import {
  AfterViewChecked,
  Component,
  HostListener,
  OnDestroy,
  OnInit,
  computed,
  effect,
  inject,
  output,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import * as L from 'leaflet';
import { AlertaService } from '../../services/alerta.service';
import { AlertaModalService } from '../../services/alerta-modal.service';
import { GeoAbancayService } from '../../services/geo-abancay.service';
import { ThemeService } from '../../services/theme.service';
import { LoginResponse, ReporteDetalle } from '../../models/alerta.models';
import { IconComponent } from '../icon/icon';
import { LogoComponent } from '../logo/logo';

type SeccionAdmin = 'BANDEJA' | 'RESUMEN' | 'MAPA' | 'CONTROL_ADMIN';
type TipoMediaOperativo = 'IMAGEN' | 'AUDIO' | 'VIDEO';

interface ModalAtencionState {
  reporte: ReporteDetalle;
  estadoDestino: 'EN_REVISION' | 'RESUELTO' | 'DESCARTADO';
  nota: string;
}

interface CarruselOperativo {
  urls: string[];
  indice: number;
  descripcion: string;
}

@Component({
  selector: 'app-panel-operativo',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent, LogoComponent],
  templateUrl: './panel-operativo.html',
  styleUrl: './panel-operativo.css'
})
export class PanelOperativoComponent implements OnInit, AfterViewChecked, OnDestroy {
  private readonly alertaService = inject(AlertaService);
  private readonly alertaModal = inject(AlertaModalService);
  private readonly geoService = inject(GeoAbancayService);
  readonly tema = inject(ThemeService);

  readonly sesionCambiada = output<LoginResponse | null>();
  readonly irRadarPublico = output<void>();

  private map: L.Map | null = null;
  private markersLayer: L.LayerGroup | null = null;
  private tileLayer: L.TileLayer | null = null;
  private mapaNecesitaSync = false;

  readonly sesion = signal<LoginResponse | null>(null);
  readonly loginEmail = signal('admin@alertaabancay.pe');
  readonly loginPassword = signal('Admin2026!');
  readonly mostrarPassword = signal(false);
  readonly errorLogin = signal<string | null>(null);
  readonly cargandoLogin = signal(false);

  readonly seccionActiva = signal<SeccionAdmin>('BANDEJA');
  readonly drawerAbierto = signal(false);
  readonly reportes = signal<ReporteDetalle[]>([]);
  readonly cargandoBandeja = signal(false);
  readonly filtroEntidad = signal('TODAS');
  readonly filtroEstado = signal('TODOS');
  readonly filtroSeveridad = signal('TODAS');
  readonly soloBajaVeracidad = signal(false);
  readonly busquedaTexto = signal('');

  readonly paginaActual = signal(1);
  readonly tamanioPagina = 5;

  readonly modalAtencion = signal<ModalAtencionState | null>(null);
  readonly guardandoAtencion = signal(false);
  readonly modalEvidencia = signal<CarruselOperativo | null>(null);

  readonly tituloSeccion = computed(() => {
    switch (this.seccionActiva()) {
      case 'CONTROL_ADMIN':
        return 'Control Central';
      case 'RESUMEN':
        return 'Resumen del sistema';
      case 'MAPA':
        return 'Mapa operativo';
      default:
        return 'Bandeja de incidencias';
    }
  });

  readonly subtituloSeccion = computed(() => {
    switch (this.seccionActiva()) {
      case 'CONTROL_ADMIN':
        return 'Supervisión global, veracidad y clasificación por entidad';
      case 'RESUMEN':
        return 'Indicadores de atención, distribución y canales de ingreso';
      case 'MAPA':
        return 'Geolocalización de incidencias reportadas en Abancay';
      default:
        return 'Seguimiento y auditoría de los reportes ciudadanos';
    }
  });

  readonly iniciales = computed(() => {
    const nombre = (this.sesion()?.nombre || '').trim();
    if (!nombre) return 'AB';
    return nombre
      .split(/\s+/)
      .slice(0, 2)
      .map((parte) => parte.charAt(0).toUpperCase())
      .join('');
  });

  readonly etiquetaRol = computed(() => this.formatearEtiqueta(this.sesion()?.rol || 'ADMIN'));

  readonly reportesFiltrados = computed(() => {
    const q = this.busquedaTexto().trim().toLowerCase();
    const bajaVer = this.soloBajaVeracidad();

    return this.reportes().filter((r) => {
      const okEst = this.filtroEstado() === 'TODOS' || r.estado === this.filtroEstado();
      const okSev = this.filtroSeveridad() === 'TODAS' || r.severidad === this.filtroSeveridad();
      const okVer = !bajaVer || (r.scoreVeracidad ?? 0) < 40 || r.estado === 'DESCARTADO';
      const okTxt =
        !q ||
        (r.descripcion || '').toLowerCase().includes(q) ||
        (r.ubicacion || '').toLowerCase().includes(q) ||
        (r.entidadDestino || '').toLowerCase().includes(q) ||
        String(r.id).includes(q);
      return okEst && okSev && okVer && okTxt;
    });
  });

  readonly hayFiltrosActivos = computed(
    () =>
      this.busquedaTexto().trim() !== '' ||
      this.filtroEstado() !== 'TODOS' ||
      this.filtroSeveridad() !== 'TODAS' ||
      this.soloBajaVeracidad() ||
      (this.sesion()?.rol === 'SUPER_ADMIN' && this.filtroEntidad() !== 'TODAS')
  );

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

  readonly metricas = computed(() => {
    const lista = this.reportes();
    const pendientes = lista.filter((r) => r.estado === 'PENDIENTE').length;
    const derivados = lista.filter((r) => r.estado === 'DERIVADO').length;
    const enRevision = lista.filter((r) => r.estado === 'EN_REVISION').length;
    const resueltos = lista.filter((r) => r.estado === 'RESUELTO').length;
    const descartados = lista.filter((r) => r.estado === 'DESCARTADO').length;
    const bajaVeracidad = lista.filter((r) => (r.scoreVeracidad ?? 0) < 40).length;
    const altaSeveridad = lista.filter(
      (r) => r.severidad === 'ALTA' && r.estado !== 'RESUELTO'
    ).length;
    const whatsapp = lista.filter((r) => r.canal === 'WHATSAPP').length;
    const web = lista.filter((r) => r.canal === 'WEB').length;

    const entidadesBase = [
      'SERENAZGO',
      'PNP',
      'LIMPIEZA_PUBLICA',
      'MUNICIPALIDAD',
      'SERVICIOS_PUBLICOS'
    ];

    const conteoEntidad = new Map<string, number>();
    for (const r of lista) {
      const key = r.entidadDestino || 'SIN_ASIGNAR';
      conteoEntidad.set(key, (conteoEntidad.get(key) || 0) + 1);
    }

    const total = lista.length || 1;
    const porEntidad = Array.from(conteoEntidad.entries())
      .map(([entidad, cantidad]) => ({
        entidad,
        cantidad,
        porcentaje: Math.round((cantidad / total) * 100)
      }))
      .sort((a, b) => b.cantidad - a.cantidad);

    const detalleEntidades = Array.from(new Set([...entidadesBase, ...conteoEntidad.keys()])).map(
      (entidad) => {
        const deEntidad = lista.filter((r) => (r.entidadDestino || 'SIN_ASIGNAR') === entidad);
        return {
          entidad,
          total: deEntidad.length,
          activos: deEntidad.filter(
            (r) =>
              r.estado === 'PENDIENTE' ||
              r.estado === 'DERIVADO' ||
              r.estado === 'EN_REVISION'
          ).length,
          resueltos: deEntidad.filter((r) => r.estado === 'RESUELTO').length,
          descartados: deEntidad.filter((r) => r.estado === 'DESCARTADO').length
        };
      }
    );

    return {
      total: lista.length,
      pendientes,
      derivados,
      enRevision,
      resueltos,
      descartados,
      bajaVeracidad,
      altaSeveridad,
      whatsapp,
      web,
      porEntidad,
      detalleEntidades
    };
  });

  readonly tasaResolucion = computed(() => {
    const m = this.metricas();
    return m.total ? Math.round((m.resueltos / m.total) * 100) : 0;
  });

  readonly porcentajeWhatsApp = computed(() => {
    const m = this.metricas();
    return m.total ? Math.round((m.whatsapp / m.total) * 100) : 0;
  });

  readonly porcentajeWeb = computed(() => {
    const m = this.metricas();
    return m.total ? Math.round((m.web / m.total) * 100) : 0;
  });

  constructor() {
    effect(() => {
      this.tema.tema();
      this.aplicarCapaBase();
    });
  }

  ngOnInit(): void {
    const saved = localStorage.getItem('alerta_abancay_sesion');
    if (saved) {
      try {
        const parsed: LoginResponse = JSON.parse(saved);
        this.sesion.set(parsed);
        this.sesionCambiada.emit(parsed);
        this.cargarBandeja();
      } catch {
        localStorage.removeItem('alerta_abancay_sesion');
      }
    }
  }

  ngAfterViewChecked(): void {
    if (this.seccionActiva() === 'MAPA' && this.sesion()) {
      this.asegurarMapaOperativo();
      if (this.mapaNecesitaSync) {
        this.renderMarcadoresOperativos();
        this.mapaNecesitaSync = false;
      }
    }
  }

  ngOnDestroy(): void {
    this.destruirMapa();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.drawerAbierto()) {
      this.drawerAbierto.set(false);
      return;
    }
    if (this.modalEvidencia()) {
      this.modalEvidencia.set(null);
      return;
    }
    if (this.modalAtencion() && !this.guardandoAtencion()) {
      this.cerrarModalAtencion();
    }
  }

  seleccionarSeccion(sec: SeccionAdmin): void {
    if (sec === 'CONTROL_ADMIN' && this.sesion()?.rol !== 'SUPER_ADMIN') {
      return;
    }
    this.drawerAbierto.set(false);
    this.seccionActiva.set(sec);
    if (sec === 'MAPA') {
      this.mapaNecesitaSync = true;
    } else {
      this.destruirMapa();
    }
  }

  filtrarDesdeControlAdmin(entidad: string, soloBaja = false): void {
    this.filtroEntidad.set(entidad);
    this.soloBajaVeracidad.set(soloBaja);
    this.paginaActual.set(1);
    this.seleccionarSeccion('BANDEJA');
    this.cargarBandeja();
  }

  cambiarFiltro(fn: () => void): void {
    fn();
    this.paginaActual.set(1);
  }

  limpiarFiltros(): void {
    this.busquedaTexto.set('');
    this.filtroEstado.set('TODOS');
    this.filtroSeveridad.set('TODAS');
    this.soloBajaVeracidad.set(false);
    this.filtroEntidad.set('TODAS');
    this.paginaActual.set(1);
    this.cargarBandeja();
  }

  cambiarEntidad(entidad: string): void {
    this.filtroEntidad.set(entidad);
    this.paginaActual.set(1);
    this.cargarBandeja();
  }

  irAPagina(pag: number): void {
    if (pag >= 1 && pag <= this.totalPaginas()) {
      this.paginaActual.set(pag);
    }
  }

  iniciarSesion(): void {
    if (this.cargandoLogin()) return;
    this.cargandoLogin.set(true);
    this.errorLogin.set(null);

    this.alertaService.login(this.loginEmail(), this.loginPassword()).subscribe({
      next: (resp) => {
        this.sesion.set(resp);
        this.sesionCambiada.emit(resp);
        localStorage.setItem('alerta_abancay_sesion', JSON.stringify(resp));
        this.cargandoLogin.set(false);
        this.seccionActiva.set('BANDEJA');
        this.paginaActual.set(1);
        this.cargarBandeja();
        this.alertaModal.mostrarExito(
          'Sesión iniciada',
          `Bienvenido, ${resp.nombre}.`,
          `Rol activo: ${this.formatearEtiqueta(resp.rol)}`
        );
      },
      error: (err) => {
        this.cargandoLogin.set(false);
        const msg = err?.error?.error || 'Credenciales inválidas';
        this.errorLogin.set(msg);
        this.alertaModal.mostrarError('Acceso denegado', msg);
      }
    });
  }

  private limpiarSesionInterna(): void {
    this.destruirMapa();
    this.drawerAbierto.set(false);
    this.sesion.set(null);
    this.sesionCambiada.emit(null);
    this.reportes.set([]);
    this.modalAtencion.set(null);
    this.modalEvidencia.set(null);
    this.soloBajaVeracidad.set(false);
    localStorage.removeItem('alerta_abancay_sesion');
  }

  async cerrarSesion(): Promise<void> {
    if (!this.sesion()) return;

    const confirmado = await this.alertaModal.confirmarAccion(
      '¿Cerrar sesión?',
      'Se cerrará tu sesión actual en el panel administrativo.',
      'Sí, cerrar sesión'
    );

    if (!confirmado) return;

    this.limpiarSesionInterna();
    this.alertaModal.mostrarExito('Sesión cerrada', 'Cerraste sesión correctamente.');
  }

  cargarBandeja(): void {
    const s = this.sesion();
    if (!s) return;

    this.cargandoBandeja.set(true);
    const entidad = s.rol === 'SUPER_ADMIN' ? this.filtroEntidad() : undefined;
    this.alertaService.listarOperativos(s.token, entidad).subscribe({
      next: (lista) => {
        this.reportes.set(lista);
        this.cargandoBandeja.set(false);

        if (this.seccionActiva() === 'MAPA') {
          this.mapaNecesitaSync = true;
        }
      },
      error: (err) => {
        this.cargandoBandeja.set(false);
        if (err?.status === 401) {
          this.limpiarSesionInterna();
          this.alertaModal.mostrarError(
            'Sesión expirada',
            'Tu sesión venció. Vuelve a iniciar sesión para continuar.'
          );
        }
      }
    });
  }

  puedeGestionar(estado: string): boolean {
    const est = (estado || '').toUpperCase();
    return est === 'PENDIENTE' || est === 'DERIVADO' || est === 'EN_REVISION';
  }

  puedeMarcarEnRevision(estado: string): boolean {
    const est = (estado || '').toUpperCase();
    return est === 'PENDIENTE' || est === 'DERIVADO';
  }

  abrirModalAtencion(
    reporte: ReporteDetalle,
    estadoInicial?: 'EN_REVISION' | 'RESUELTO' | 'DESCARTADO'
  ): void {
    if (!this.puedeGestionar(reporte.estado)) return;
    const estActual = (reporte.estado || '').toUpperCase();
    const destino: 'EN_REVISION' | 'RESUELTO' | 'DESCARTADO' =
      estadoInicial ??
      (estActual === 'PENDIENTE' || estActual === 'DERIVADO' ? 'EN_REVISION' : 'RESUELTO');

    this.modalAtencion.set({
      reporte,
      estadoDestino: destino,
      nota: reporte.notaAtencion || ''
    });
  }

  cerrarModalAtencion(): void {
    if (this.guardandoAtencion()) return;
    this.modalAtencion.set(null);
  }

  actualizarNotaModal(texto: string): void {
    this.modalAtencion.update((prev) => (prev ? { ...prev, nota: texto } : null));
  }

  actualizarEstadoModal(estadoDestino: 'EN_REVISION' | 'RESUELTO' | 'DESCARTADO'): void {
    this.modalAtencion.update((prev) => (prev ? { ...prev, estadoDestino } : null));
  }

  confirmarAtencion(): void {
    const s = this.sesion();
    const modal = this.modalAtencion();
    if (!s || !modal || this.guardandoAtencion()) return;

    this.guardandoAtencion.set(true);
    const notaLimpia = modal.nota.trim();
    const idReporte = modal.reporte.id;
    const estadoFinal = modal.estadoDestino;

    this.alertaService.actualizarEstado(s.token, idReporte, estadoFinal, notaLimpia).subscribe({
      next: () => {
        this.guardandoAtencion.set(false);
        this.modalAtencion.set(null);
        this.cargarBandeja();
        this.alertaModal.mostrarExito(
          'Reporte actualizado',
          `El reporte #${idReporte} pasó a estado ${this.formatearEtiqueta(estadoFinal)}.`,
          notaLimpia ? `Comentario registrado: ${notaLimpia}` : undefined
        );
      },
      error: () => {
        this.guardandoAtencion.set(false);
        this.alertaModal.mostrarError(
          'Error al actualizar',
          `No se pudo cambiar el estado del reporte #${idReporte}.`
        );
      }
    });
  }

  async alternarVisibilidad(reporte: ReporteDetalle): Promise<void> {
    const s = this.sesion();
    if (!s || s.rol !== 'SUPER_ADMIN') return;

    const nuevoEstadoPublico = !reporte.publico;
    const confirmado = await this.alertaModal.confirmarAccion(
      nuevoEstadoPublico ? '¿Publicar reporte en el Radar?' : '¿Marcar reporte como Privado?',
      nuevoEstadoPublico
        ? `El reporte #${reporte.id} volverá a ser visible para todos los ciudadanos.`
        : `El reporte #${reporte.id} dejará de mostrarse en el Radar Público.`,
      nuevoEstadoPublico ? 'Sí, publicar' : 'Sí, ocultar'
    );

    if (!confirmado) return;

    this.alertaService.actualizarVisibilidad(s.token, reporte.id, nuevoEstadoPublico).subscribe({
      next: (actualizado) => {
        const esPublicoFinal = Boolean(actualizado?.publico ?? nuevoEstadoPublico);
        this.cargarBandeja();
        this.alertaModal.mostrarExito(
          esPublicoFinal ? 'Reporte publicado' : 'Reporte marcado como privado',
          esPublicoFinal
            ? `El reporte #${reporte.id} ya es visible en el Radar Público.`
            : `El reporte #${reporte.id} fue ocultado del Radar Público.`
        );
      },
      error: () => {
        this.alertaModal.mostrarError(
          'Error de visibilidad',
          `No se pudo actualizar la visibilidad del reporte #${reporte.id}.`
        );
      }
    });
  }

  detectarTipoPorUrl(url: string): TipoMediaOperativo {
    const limpio = (url || '').split('?')[0].toLowerCase();
    if (/_audio_|\/audio_|\.(mp3|wav|ogg|m4a|aac|opus)$/.test(limpio)) {
      return 'AUDIO';
    }
    if (/_video_|\/video_|\.(mp4|mov|avi|mkv|webm)$/.test(limpio)) {
      return 'VIDEO';
    }
    return 'IMAGEN';
  }

  obtenerImagenes(imagenUrl: string | null): string[] {
    if (!imagenUrl) return [];
    return imagenUrl
      .split('|')
      .map((u) => u.trim())
      .filter(Boolean);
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

  abrirEvidenciaOperativa(urls: string[], indice: number, descripcion: string): void {
    if (!urls.length) return;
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

  enfocarEnMapa(reporte: ReporteDetalle, idx: number): void {
    this.seleccionarSeccion('MAPA');
    setTimeout(() => {
      if (!this.map) return;
      const pos = this.geoService.resolverCoordenada(reporte, idx);
      this.map.setView([pos.lat, pos.lng], 16, { animate: true });
    }, 60);
  }

  private asegurarMapaOperativo(): void {
    const el = document.getElementById('mapa-operativo-abancay');
    if (!el || this.map) return;

    this.map = L.map('mapa-operativo-abancay', {
      center: [-13.6339, -72.8814],
      zoom: 14,
      zoomControl: false
    });

    L.control.zoom({ position: 'bottomright' }).addTo(this.map);
    this.aplicarCapaBase();
    this.markersLayer = L.layerGroup().addTo(this.map);
  }

  private aplicarCapaBase(): void {
    if (!this.map) return;

    if (this.tileLayer) {
      this.map.removeLayer(this.tileLayer);
      this.tileLayer = null;
    }

    const oscuro = this.tema.esOscuro();
    this.tileLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
      maxZoom: 19,
      className: oscuro ? 'map-tiles-dark' : ''
    }).addTo(this.map);
  }

  private renderMarcadoresOperativos(): void {
    if (!this.markersLayer) return;
    this.markersLayer.clearLayers();

    this.reportesFiltrados().forEach((r, idx) => {
      const pos = this.geoService.resolverCoordenada(r, idx);
      const severidad = (r.severidad || 'BAJA').toLowerCase();
      const claseSeveridad = ['alta', 'media', 'baja'].includes(severidad) ? severidad : 'baja';

      const marker = L.marker([pos.lat, pos.lng], {
        icon: L.divIcon({
          className: 'map-pin-wrap',
          html: `<span class="pin-marker pin-${claseSeveridad}"></span>`,
          iconSize: [22, 22],
          iconAnchor: [11, 22],
          popupAnchor: [0, -22]
        }),
        title: `Reporte #${r.id} · ${this.formatearEtiqueta(r.categoria)}`,
        riseOnHover: true
      });

      marker.bindPopup(this.construirPopupOperativo(r));
      marker.addTo(this.markersLayer!);
    });
  }

  private construirPopupOperativo(reporte: ReporteDetalle): string {
    const descripcion = reporte.descripcion || '';
    const recortada = descripcion.length > 120 ? `${descripcion.slice(0, 120)}…` : descripcion;
    return `<div class="map-popup">
      <span class="map-popup-id">#${reporte.id} · ${this.escaparHtml(reporte.severidad)}</span>
      <strong>${this.escaparHtml(this.formatearEtiqueta(reporte.categoria))}</strong>
      <p>${this.escaparHtml(recortada)}</p>
      <div class="map-popup-meta">
        <span class="tag">${this.escaparHtml(reporte.ubicacion || 'Abancay')}</span>
        <span class="tag entidad">${this.escaparHtml(
          this.formatearEtiqueta(reporte.entidadDestino)
        )}</span>
        <span class="tag">${this.escaparHtml(this.formatearEtiqueta(reporte.estado))}</span>
      </div>
    </div>`;
  }

  private destruirMapa(): void {
    if (this.map) {
      this.map.remove();
      this.map = null;
      this.markersLayer = null;
      this.tileLayer = null;
    }
  }

  private escaparHtml(txt: string): string {
    return (txt || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  formatearEtiqueta(valor: string): string {
    return (valor || '').replace(/_/g, ' ');
  }
}
