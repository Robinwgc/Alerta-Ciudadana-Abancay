import {
  AfterViewChecked,
  Component,
  OnDestroy,
  OnInit,
  computed,
  inject,
  output,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import * as L from 'leaflet';
import { AlertaService } from '../../services/alerta.service';
import { GeoAbancayService } from '../../services/geo-abancay.service';
import { LoginResponse, ReporteDetalle } from '../../models/alerta.models';

type SeccionAdmin = 'BANDEJA' | 'RESUMEN' | 'MAPA' | 'CONTROL_ADMIN';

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
  imports: [CommonModule, FormsModule],
  templateUrl: './panel-operativo.html',
  styleUrl: './panel-operativo.css'
})
export class PanelOperativoComponent implements OnInit, AfterViewChecked, OnDestroy {
  private readonly alertaService = inject(AlertaService);
  private readonly geoService = inject(GeoAbancayService);

  readonly sesionCambiada = output<LoginResponse | null>();
  readonly irRadarPublico = output<void>();

  private map: L.Map | null = null;
  private markersLayer: L.LayerGroup | null = null;
  private mapaNecesitaSync = false;

  readonly sesion = signal<LoginResponse | null>(null);
  readonly loginEmail = signal('admin@alertaabancay.pe');
  readonly loginPassword = signal('Admin2026!');
  readonly errorLogin = signal<string | null>(null);
  readonly cargandoLogin = signal(false);

  readonly seccionActiva = signal<SeccionAdmin>('BANDEJA');
  readonly reportes = signal<ReporteDetalle[]>([]);
  readonly cargandoBandeja = signal(false);
  readonly filtroEntidad = signal('TODAS');
  readonly filtroEstado = signal('TODOS');
  readonly filtroSeveridad = signal('TODAS');
  readonly soloBajaVeracidad = signal(false);
  readonly busquedaTexto = signal('');
  readonly mensajeAccion = signal<string | null>(null);

  readonly paginaActual = signal(1);
  readonly tamanioPagina = 5;

  readonly modalAtencion = signal<ModalAtencionState | null>(null);
  readonly guardandoAtencion = signal(false);
  readonly modalEvidencia = signal<CarruselOperativo | null>(null);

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

  readonly totalPaginas = computed(() => {
    const total = this.reportesFiltrados().length;
    return Math.max(1, Math.ceil(total / this.tamanioPagina));
  });

  readonly reportesPaginados = computed(() => {
    const pag = Math.min(this.paginaActual(), this.totalPaginas());
    const inicio = (pag - 1) * this.tamanioPagina;
    return this.reportesFiltrados().slice(inicio, inicio + this.tamanioPagina);
  });

  readonly metricas = computed(() => {
    const lista = this.reportes();
    const pendientes = lista.filter((r) => r.estado === 'PENDIENTE').length;
    const derivados = lista.filter((r) => r.estado === 'DERIVADO').length;
    const enRevision = lista.filter((r) => r.estado === 'EN_REVISION').length;
    const resueltos = lista.filter((r) => r.estado === 'RESUELTO').length;
    const descartados = lista.filter((r) => r.estado === 'DESCARTADO').length;
    const bajaVeracidad = lista.filter((r) => (r.scoreVeracidad ?? 0) < 40).length;
    const altaSeveridad = lista.filter((r) => r.severidad === 'ALTA' && r.estado !== 'RESUELTO').length;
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

  seleccionarSeccion(sec: SeccionAdmin): void {
    if (sec === 'CONTROL_ADMIN' && this.sesion()?.rol !== 'SUPER_ADMIN') {
      return;
    }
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

  irAPagina(pag: number): void {
    if (pag >= 1 && pag <= this.totalPaginas()) {
      this.paginaActual.set(pag);
    }
  }

  usarCuentaDemo(email: string, password: string): void {
    this.loginEmail.set(email);
    this.loginPassword.set(password);
    this.iniciarSesion();
  }

  iniciarSesion(): void {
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
      },
      error: (err) => {
        this.cargandoLogin.set(false);
        this.errorLogin.set(err?.error?.error || 'Credenciales inválidas');
      }
    });
  }

  cerrarSesion(): void {
    this.destruirMapa();
    this.sesion.set(null);
    this.sesionCambiada.emit(null);
    this.reportes.set([]);
    this.mensajeAccion.set(null);
    this.modalAtencion.set(null);
    this.modalEvidencia.set(null);
    this.soloBajaVeracidad.set(false);
    localStorage.removeItem('alerta_abancay_sesion');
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
          this.cerrarSesion();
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
        this.mensajeAccion.set(
          `Reporte #${idReporte} actualizado a ${this.formatearEtiqueta(estadoFinal)}.`
        );
        this.cargarBandeja();
      },
      error: () => {
        this.guardandoAtencion.set(false);
      }
    });
  }

  obtenerImagenes(imagenUrl: string | null): string[] {
    if (!imagenUrl) return [];
    return imagenUrl
      .split('|')
      .map((u) => u.trim())
      .filter(Boolean);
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
      zoom: 14
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap'
    }).addTo(this.map);

    this.markersLayer = L.layerGroup().addTo(this.map);
  }

  private renderMarcadoresOperativos(): void {
    if (!this.markersLayer) return;
    this.markersLayer.clearLayers();

    this.reportesFiltrados().forEach((r, idx) => {
      const pos = this.geoService.resolverCoordenada(r, idx);
      const color =
        r.severidad === 'ALTA' ? '#ef4444' : r.severidad === 'MEDIA' ? '#f59e0b' : '#38bdf8';

      const marker = L.circleMarker([pos.lat, pos.lng], {
        radius: 8,
        color: '#0f172a',
        weight: 2,
        fillColor: color,
        fillOpacity: 0.92
      });

      marker.bindPopup(
        `<strong>#${r.id} · ${this.formatearEtiqueta(r.categoria)}</strong><br/>` +
          `${(r.descripcion || '').replace(/</g, '&lt;')}<br/>` +
          `<small>Entidad: ${this.formatearEtiqueta(r.entidadDestino)} · Estado: ${this.formatearEtiqueta(r.estado)}</small>`
      );

      marker.addTo(this.markersLayer!);
    });
  }

  private destruirMapa(): void {
    if (this.map) {
      this.map.remove();
      this.map = null;
      this.markersLayer = null;
    }
  }

  formatearEtiqueta(valor: string): string {
    return (valor || '').replace(/_/g, ' ');
  }
}