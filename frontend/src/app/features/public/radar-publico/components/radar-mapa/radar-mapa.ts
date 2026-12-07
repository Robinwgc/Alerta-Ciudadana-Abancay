/// <reference types="leaflet.markercluster" />
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  ViewEncapsulation,
  computed,
  effect,
  inject,
  input,
  output,
  untracked
} from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { LocateFixed } from 'lucide-angular';
import * as L from 'leaflet';
import 'leaflet.markercluster';
import type { DefinicionSemantica } from '../../../../../shared/constants/report.constants';
import {
  obtenerCategoria,
  obtenerEntidad,
  obtenerEstado
} from '../../../../../shared/constants/report.constants';
import { formatearFechaHora } from '../../../../../shared/utils/formato.utils';
import { ThemeService } from '../../../../../services/theme.service';
import type { ReporteRadar } from '../../models/radar-publico.models';
import {
  escaparHtml,
  iconoSvg,
  primerImagen,
  prefiereMenosMovimiento
} from '../../utils/radar-publico.utils';

const CENTRO_ABANCAY: L.LatLngExpression = [-13.6339, -72.8814];
const ZOOM_INICIAL = 14;
const ZOOM_DETALLE = 16;

interface MarcadorRadar extends L.Marker {
  radarSeveridad?: string;
}

@Component({
  selector: 'app-radar-mapa',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './radar-mapa.html',
  styleUrl: './radar-mapa.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RadarMapaComponent implements AfterViewInit, OnDestroy {
  readonly reportes = input<readonly ReporteRadar[]>([]);
  readonly resaltado = input<number | null>(null);
  readonly cargando = input(false);

  readonly resaltar = output<number | null>();
  readonly seleccionar = output<number>();
  readonly verDetalle = output<ReporteRadar>();

  readonly LocateFixed = LocateFixed;

  private readonly anfitrion = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly tema = inject(ThemeService);

  private mapa?: L.Map;
  private cluster?: L.MarkerClusterGroup;
  private capaTiles?: L.TileLayer;
  private observador?: ResizeObserver;
  private readonly marcadores = new Map<number, MarcadorRadar>();
  private readonly alClicMapa = (evento: Event): void => this.gestionarClic(evento);

  readonly resumen = computed(() => {
    const total = this.reportes().length;
    return `${total} ${total === 1 ? 'reporte visible' : 'reportes visibles'} en el mapa de Abancay.`;
  });

  constructor() {
    effect(() => {
      const reportes = this.reportes();
      if (!this.mapa) return;
      untracked(() => this.dibujarMarcadores(reportes));
    });

    effect(() => {
      const id = this.resaltado();
      if (!this.mapa) return;
      this.aplicarResaltado(id);
    });

    effect(() => {
      const tema = this.tema.tema();
      if (!this.mapa) return;
      this.aplicarTiles(tema);
    });
  }

  ngAfterViewInit(): void {
    this.inicializarMapa();
  }

  ngOnDestroy(): void {
    this.observador?.disconnect();
    this.anfitrion.nativeElement.removeEventListener('click', this.alClicMapa);
    this.mapa?.remove();
    this.mapa = undefined;
    this.cluster = undefined;
    this.marcadores.clear();
  }

  centrarAbancay(): void {
    this.mapa?.flyTo(CENTRO_ABANCAY, ZOOM_INICIAL, {
      animate: !prefiereMenosMovimiento(),
      duration: 0.7
    });
  }

  enfocarReporte(id: number): void {
    const marcador = this.marcadores.get(id);
    if (!marcador || !this.mapa) return;

    const mapa = this.mapa;
    const destino = marcador.getLatLng();
    const zoom = Math.max(mapa.getZoom(), ZOOM_DETALLE);
    const abrir = (): void => {
      if (this.mapa !== mapa) return;
      if (mapa.hasLayer(marcador)) {
        marcador.openPopup();
      }
    };

    if (
      mapa.getZoom() >= ZOOM_DETALLE &&
      mapa.getBounds().contains(destino) &&
      marcador.getElement()
    ) {
      marcador.openPopup();
      return;
    }

    mapa.closePopup();
    mapa.once('moveend', abrir);
    mapa.flyTo(destino, zoom, {
      animate: !prefiereMenosMovimiento(),
      duration: 0.65
    });
  }

  private inicializarMapa(): void {
    const lienzo = this.anfitrion.nativeElement.querySelector<HTMLElement>(
      '.radar-mapa__lienzo'
    );
    if (!lienzo || this.mapa) return;

    this.mapa = L.map(lienzo, {
      zoomControl: false,
      minZoom: 11,
      maxZoom: 19,
      zoomSnap: 1,
      attributionControl: true,
      keyboard: true
    });

    this.mapa.setView(CENTRO_ABANCAY, ZOOM_INICIAL);
    this.mapa.attributionControl.setPosition('bottomright');
    this.mapa.attributionControl.setPrefix('');

    L.control.zoom({ position: 'topright' }).addTo(this.mapa);
    this.aplicarTiles(this.tema.tema());

    this.cluster = L.markerClusterGroup({
      showCoverageOnHover: false,
      spiderfyOnMaxZoom: true,
      removeOutsideVisibleBounds: true,
      animate: false,
      chunkedLoading: true,
      maxClusterRadius: 52,
      disableClusteringAtZoom: ZOOM_DETALLE,
      iconCreateFunction: (cluster) => this.crearCluster(cluster)
    });

    this.mapa.addLayer(this.cluster);
    this.dibujarMarcadores(this.reportes());
    this.aplicarResaltado(this.resaltado());

    this.mapa.on('zoomend moveend', () => {
      this.aplicarResaltado(this.resaltado());
    });

    this.anfitrion.nativeElement.addEventListener('click', this.alClicMapa);

    if (typeof ResizeObserver !== 'undefined') {
      this.observador = new ResizeObserver(() => {
        this.mapa?.invalidateSize({ pan: false });
      });
      this.observador.observe(this.anfitrion.nativeElement);
    }

    window.setTimeout(() => this.mapa?.invalidateSize({ pan: false }), 0);
  }

  private aplicarTiles(tema: 'claro' | 'oscuro'): void {
    if (!this.mapa) return;

    if (this.capaTiles) {
      this.mapa.removeLayer(this.capaTiles);
    }

    const oscuro = tema === 'oscuro';
    this.anfitrion.nativeElement
      .querySelector<HTMLElement>('.radar-mapa')
      ?.classList.toggle('radar-mapa--oscuro', oscuro);

    this.capaTiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      subdomains: 'abc',
      errorTileUrl:
        'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
      attribution: '&copy; OpenStreetMap contributors'
    });

    this.capaTiles.addTo(this.mapa);
  }

  private dibujarMarcadores(reportes: readonly ReporteRadar[]): void {
    if (!this.cluster || !this.mapa) return;

    this.mapa.closePopup();
    this.cluster.clearLayers();
    this.marcadores.clear();

    const nuevos: MarcadorRadar[] = [];

    for (const reporte of reportes) {
      const categoria = obtenerCategoria(reporte.categoria);
      const estado = obtenerEstado(reporte.estado);
      const marcador = L.marker([reporte.lat, reporte.lng], {
        icon: this.crearIcono(reporte, categoria, estado),
        title: `${categoria.etiqueta} · ${estado.etiqueta} · ${reporte.ubicacion}`,
        riseOnHover: true,
        keyboard: true
      }) as MarcadorRadar;

      marcador.radarSeveridad = reporte.severidad;

      marcador.bindPopup(() => this.crearPopup(reporte), {
        className: 'radar-popup',
        maxWidth: 310,
        minWidth: 280,
        closeButton: true,
        autoPanPadding: [28, 28]
      });

      marcador.on('mouseover', () => this.resaltar.emit(reporte.id));
      marcador.on('mouseout', () => this.resaltar.emit(null));
      marcador.on('click', () => this.seleccionar.emit(reporte.id));

      this.marcadores.set(reporte.id, marcador);
      nuevos.push(marcador);
    }

    this.cluster.addLayers(nuevos);
    this.aplicarResaltado(this.resaltado());
  }

  private aplicarResaltado(id: number | null): void {
    const activo = id !== null ? this.marcadores.get(id) : undefined;
    const visibleActivo =
      activo && this.cluster ? this.cluster.getVisibleParent(activo) : activo;

    for (const marcador of this.marcadores.values()) {
      const visible = this.cluster?.getVisibleParent(marcador) ?? marcador;
      const elemento = visible.getElement();
      const esActivo = visible === visibleActivo;
      const esCluster = visible !== marcador;

      elemento?.classList.toggle(
        esCluster ? 'radar-cluster-host--activo' : 'radar-marker-host--activo',
        esActivo
      );

      if (esCluster) {
        marcador.getElement()?.classList.remove('radar-marker-host--activo');
      }
    }

    if (activo) {
      activo.setZIndexOffset(1200);
    }
    for (const marcador of this.marcadores.values()) {
      if (marcador !== activo) marcador.setZIndexOffset(0);
    }
  }

  private crearIcono(
    reporte: ReporteRadar,
    categoria: DefinicionSemantica,
    estado: DefinicionSemantica
  ): L.DivIcon {
    const html =
      `<span class="radar-marker" data-tone="${categoria.tono}">` +
      `<span class="radar-marker__pin">` +
      `<span class="radar-marker__icono">${iconoSvg(categoria.icono, 17, 2.2)}</span>` +
      `</span>` +
      `<span class="radar-marker__estado" data-estado-tone="${estado.tono}">` +
      `${iconoSvg(estado.icono, 10, 2.4)}` +
      `</span>` +
      `</span>`;

    return L.divIcon({
      className: 'radar-marker-host',
      html,
      iconSize: [44, 52],
      iconAnchor: [22, 46],
      popupAnchor: [0, -44]
    });
  }

  private crearCluster(cluster: L.MarkerCluster): L.DivIcon {
    const total = cluster.getChildCount();
    const marcadores = cluster.getAllChildMarkers() as MarcadorRadar[];
    const critico = marcadores.some(
      (marcador) => (marcador.radarSeveridad ?? '').toUpperCase() === 'ALTA'
    );
    const tamano = total < 10 ? 44 : total < 40 ? 50 : 56;

    return L.divIcon({
      className: 'radar-cluster-host',
      html:
        `<span class="radar-cluster" data-critico="${critico}">` +
        `<span class="radar-cluster__numero">${total}</span>` +
        `</span>`,
      iconSize: L.point(tamano, tamano),
      iconAnchor: L.point(tamano / 2, tamano / 2)
    });
  }

  private crearPopup(reporte: ReporteRadar): string {
    const categoria = obtenerCategoria(reporte.categoria);
    const estado = obtenerEstado(reporte.estado);
    const entidad = obtenerEntidad(reporte.entidadDestino);
    const imagen = primerImagen(reporte);
    const descripcion = escaparHtml(reporte.descripcion);
    const ubicacion = escaparHtml(reporte.ubicacion || 'Ubicación por confirmar');

    const portada =
      `<span class="radar-popup__sin-imagen" data-tone="${categoria.tono}" aria-hidden="true">${iconoSvg(categoria.icono, 34, 1.7)}</span>` +
      (imagen
        ? `<img class="radar-popup__imagen" src="${escaparHtml(imagen)}" alt="Evidencia: ${descripcion}" loading="lazy" decoding="async" onerror="this.remove()" />`
        : '');

    return (
      `<article class="radar-popup__card">` +
      `<div class="radar-popup__media">${portada}` +
      `<span class="radar-popup__categoria" data-tone="${categoria.tono}">` +
      `${iconoSvg(categoria.icono, 12, 2.2)}<span>${escaparHtml(categoria.etiqueta)}</span></span>` +
      `</div>` +
      `<div class="radar-popup__cuerpo">` +
      `<span class="radar-popup__estado" data-estado-tone="${estado.tono}">` +
      `${iconoSvg(estado.icono, 12, 2.2)}<span>${escaparHtml(estado.etiqueta)}</span></span>` +
      `<h3 class="radar-popup__titulo">${descripcion}</h3>` +
      `<p class="radar-popup__meta">${ubicacion}</p>` +
      `<p class="radar-popup__fecha">${escaparHtml(formatearFechaHora(reporte.creadoEn))}</p>` +
      `<footer class="radar-popup__pie">` +
      `<span class="radar-popup__entidad" data-tone="${entidad.tono}">${escaparHtml(entidad.etiqueta)}</span>` +
      `<button type="button" class="radar-popup__detalle" data-radar-detalle="${reporte.id}">` +
      `Ver detalle <span aria-hidden="true">→</span>` +
      `</button>` +
      `</footer>` +
      `</div>` +
      `</article>`
    );
  }

  private gestionarClic(evento: Event): void {
    const objetivo = evento.target as HTMLElement | null;
    const boton = objetivo?.closest<HTMLElement>('[data-radar-detalle]');
    if (!boton) return;

    evento.stopPropagation();

    const id = Number(boton.dataset['radarDetalle']);
    if (!Number.isFinite(id)) return;

    const reporte = this.reportes().find((item) => item.id === id);
    if (!reporte) return;

    this.verDetalle.emit(reporte);
    this.mapa?.closePopup();
  }
}
