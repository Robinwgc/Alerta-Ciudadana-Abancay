import {
  AfterViewInit,
  Component,
  OnDestroy,
  OnInit,
  computed,
  effect,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import * as L from 'leaflet';
import { AlertaService } from '../../services/alerta.service';
import { GeoAbancayService } from '../../services/geo-abancay.service';
import { EvidenciaModal, ReportePublico } from '../../models/alerta.models';

@Component({
  selector: 'app-radar-publico',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './radar-publico.html',
  styleUrl: './radar-publico.css'
})
export class RadarPublicoComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly alertaService = inject(AlertaService);
  private readonly geoService = inject(GeoAbancayService);

  private pollingTimer: ReturnType<typeof setInterval> | null = null;
  private map: L.Map | null = null;
  private markersLayer: L.LayerGroup | null = null;

  readonly sectoresAbancay = this.geoService.sectoresAbancay;

  readonly reportes = signal<ReportePublico[]>([]);
  readonly cargando = signal(false);
  readonly ultimaActualizacion = signal<Date | null>(null);

  readonly filtroCategoria = signal('TODAS');
  readonly filtroEntidad = signal('TODAS');
  readonly filtroSector = signal('TODOS');
  readonly filtroEstado = signal('TODOS');
  readonly textoBusqueda = signal('');

  readonly paginaActual = signal(1);
  readonly tamanioPagina = 5;

  readonly imagenAmpliada = signal<EvidenciaModal | null>(null);

  readonly mostrarFormulario = signal(false);
  readonly canalEnvio = signal<'WHATSAPP' | 'WEB'>('WHATSAPP');
  readonly formDescripcion = signal('');
  readonly formUbicacion = signal('');
  readonly formImagenUrl = signal('');
  readonly formContacto = signal('51983111222');
  readonly enviando = signal(false);
  readonly mensajeEnvio = signal<string | null>(null);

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

  constructor() {
    effect(() => {
      const lista = this.reportesFiltrados();
      if (this.map && this.markersLayer) {
        this.renderMarcadores(lista);
      }
    });
  }

  ngOnInit(): void {
    this.cargarReportes();
    this.pollingTimer = setInterval(() => this.cargarReportes(true), 8000);
  }

  ngAfterViewInit(): void {
    this.initMapa();
    this.renderMarcadores(this.reportesFiltrados());
  }

  ngOnDestroy(): void {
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
  }

  private renderMarcadores(lista: ReportePublico[]): void {
    if (!this.markersLayer) return;
    this.markersLayer.clearLayers();

    lista.forEach((r, idx) => {
      const pos = this.geoService.resolverCoordenada(r, idx);
      const color =
        r.severidad === 'ALTA' ? '#ef4444' : r.severidad === 'MEDIA' ? '#f59e0b' : '#38bdf8';

      const marker = L.circleMarker([pos.lat, pos.lng], {
        radius: 8,
        color: '#0f172a',
        weight: 2,
        fillColor: color,
        fillOpacity: 0.9
      });

      marker.bindPopup(
        `<strong>#${r.id} · ${this.formatearEtiqueta(r.categoria)}</strong><br/>` +
          `${this.escaparHtml(r.descripcion)}<br/>` +
          `<small>Entidad: ${this.formatearEtiqueta(r.entidadDestino)} · ${this.formatearEtiqueta(r.estado)}</small>`
      );

      marker.addTo(this.markersLayer!);
    });
  }

  centrarEnReporte(reporte: ReportePublico, index: number): void {
    if (!this.map) return;
    const pos = this.geoService.resolverCoordenada(reporte, index);
    this.map.setView([pos.lat, pos.lng], 16, { animate: true });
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

  cargarReportes(silencioso = false): void {
    if (!silencioso) {
      this.cargando.set(true);
    }
    this.alertaService.listarPublicos().subscribe({
      next: (data) => {
        this.reportes.set(data);
        this.ultimaActualizacion.set(new Date());
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
      }
    });
  }

  enviarReporte(): void {
    const desc = this.formDescripcion().trim();
    if (!desc) return;

    this.enviando.set(true);
    this.mensajeEnvio.set(null);

    if (this.canalEnvio() === 'WHATSAPP') {
      this.alertaService
        .simularWhatsapp(
          desc,
          this.formContacto().trim(),
          this.formUbicacion().trim(),
          this.formImagenUrl().trim()
        )
        .subscribe({
          next: (res) => {
            this.enviando.set(false);
            this.mensajeEnvio.set(
              `Clasificado -> ${res.categoria} (${res.severidad}) · Entidad: ${res.entidadDestino}`
            );
            this.limpiarFormulario();
            this.paginaActual.set(1);
            this.cargarReportes();
          },
          error: () => {
            this.enviando.set(false);
            this.mensajeEnvio.set('Error al procesar el mensaje.');
          }
        });
    } else {
      this.alertaService
        .crearReporteWeb({
          descripcion: desc,
          ubicacion: this.formUbicacion().trim() || undefined,
          imagenUrl: this.formImagenUrl().trim() || undefined,
          canal: 'WEB',
          origenContacto: this.formContacto().trim() || undefined
        })
        .subscribe({
          next: (res) => {
            this.enviando.set(false);
            this.mensajeEnvio.set(
              `Reporte #${res.id} guardado -> ${res.categoria} (${res.severidad}) · Entidad: ${res.entidadDestino}`
            );
            this.limpiarFormulario();
            this.paginaActual.set(1);
            this.cargarReportes();
          },
          error: () => {
            this.enviando.set(false);
            this.mensajeEnvio.set('Error al enviar el reporte.');
          }
        });
    }
  }

  private limpiarFormulario(): void {
    this.formDescripcion.set('');
    this.formUbicacion.set('');
    this.formImagenUrl.set('');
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

  private escaparHtml(txt: string): string {
    return (txt || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}