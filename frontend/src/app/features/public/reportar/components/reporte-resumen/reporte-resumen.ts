import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  inject,
  input,
  output,
  untracked,
} from '@angular/core';
import {
  CircleAlert,
  Images,
  LucideAngularModule,
  MapPin,
  Pencil,
  Phone,
  RotateCw,
  User,
} from 'lucide-angular';
import * as L from 'leaflet';
import { ThemeService } from '../../../../../services/theme.service';
import { formatearBytes } from '../../utils/imagen.utils';
import type {
  DefinicionCategoria,
  EvidenciaCiudadana,
} from '../../models/reporte-ciudadano.models';

const ZOOM_MINI = 16;

@Component({
  selector: 'app-reporte-resumen',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './reporte-resumen.html',
  styleUrl: './reporte-resumen.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReporteResumenComponent implements AfterViewInit, OnDestroy {
  private readonly tema = inject(ThemeService);
  private readonly anfitrion = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly categoria = input<DefinicionCategoria | null>(null);
  readonly descripcion = input('');
  readonly nombre = input('');
  readonly telefono = input('');
  readonly lat = input<number | null>(null);
  readonly lng = input<number | null>(null);
  readonly sector = input('');
  readonly referencia = input('');
  readonly evidencias = input<readonly EvidenciaCiudadana[]>([]);
  readonly errorEnvio = input<string | null>(null);
  readonly enviando = input(false);

  readonly editar = output<number>();
  readonly reintentar = output<void>();

  readonly CircleAlert = CircleAlert;
  readonly Images = Images;
  readonly MapPin = MapPin;
  readonly Pencil = Pencil;
  readonly Phone = Phone;
  readonly RotateCw = RotateCw;
  readonly User = User;
  readonly formatearBytes = formatearBytes;

  readonly tieneUbicacion = computed(() => this.lat() !== null && this.lng() !== null);
  readonly imagenesListas = computed(() =>
    this.evidencias().filter((evidencia) => evidencia.estado !== 'error'),
  );
  readonly pesoImagenes = computed(() =>
    this.imagenesListas().reduce((total, evidencia) => total + evidencia.tamanoOptimizado, 0),
  );
  readonly coordenadas = computed(() => {
    const lat = this.lat();
    const lng = this.lng();
    if (lat === null || lng === null) return null;
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  });

  private mapa?: L.Map;
  private marcador?: L.Marker;

  constructor() {
    effect(() => {
      const tema = this.tema.tema();
      if (!this.mapa) return;
      untracked(() => this.aplicarTema(tema));
    });
  }

  ngAfterViewInit(): void {
    const lat = this.lat();
    const lng = this.lng();
    if (lat === null || lng === null) return;

    const lienzo = this.anfitrion.nativeElement.querySelector<HTMLElement>('.resumen__mini-mapa');
    if (!lienzo) return;

    this.mapa = L.map(lienzo, {
      center: [lat, lng],
      zoom: ZOOM_MINI,
      zoomControl: false,
      attributionControl: true,
      dragging: false,
      touchZoom: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      boxZoom: false,
      keyboard: false,
      zoomSnap: 1,
    });

    this.mapa.attributionControl.setPrefix('');
    this.mapa.attributionControl.setPosition('bottomright');

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      subdomains: 'abc',
      attribution: '&copy; OpenStreetMap',
    }).addTo(this.mapa);

    this.marcador = L.marker([lat, lng], {
      interactive: false,
      icon: this.crearIconoPin(),
    }).addTo(this.mapa);

    this.aplicarTema(this.tema.tema());

    window.setTimeout(() => this.mapa?.invalidateSize({ pan: false }), 0);
  }

  ngOnDestroy(): void {
    this.mapa?.remove();
    this.mapa = undefined;
    this.marcador = undefined;
  }

  private aplicarTema(tema: 'claro' | 'oscuro'): void {
    this.mapa?.getPane('tilePane')?.classList.toggle('map-tiles-dark', tema === 'oscuro');
  }

  private crearIconoPin(): L.DivIcon {
    const html =
      `<span style="display:block;width:28px;height:28px;transform:rotate(-45deg);` +
      `border-radius:50% 50% 50% 5px;background:var(--ac-primary);` +
      `border:3px solid var(--ac-surface);box-shadow:0 4px 12px rgba(0,0,0,.35);">` +
      `<span style="display:grid;place-items:center;width:100%;height:100%;transform:rotate(45deg);">` +
      `<span style="display:block;width:8px;height:8px;border-radius:50%;background:var(--ac-on-primary);"></span>` +
      `</span></span>`;

    return L.divIcon({
      className: 'resumen__pin-host',
      html,
      iconSize: [32, 36],
      iconAnchor: [16, 32],
    });
  }
}
