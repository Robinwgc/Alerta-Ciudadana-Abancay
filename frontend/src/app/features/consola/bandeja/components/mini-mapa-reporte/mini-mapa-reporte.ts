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
  untracked,
} from '@angular/core';
import * as L from 'leaflet';
import { LocateFixed, LucideAngularModule, MapPin } from 'lucide-angular';
import { prefiereMenosMovimiento } from '../../../../public/radar-publico/utils/radar-publico.utils';
import { ThemeService } from '../../../../../services/theme.service';
import { obtenerCategoria } from '../../../../../shared/constants/report.constants';

const ZOOM_MINIMAPA = 16;

@Component({
  selector: 'app-mini-mapa-reporte',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './mini-mapa-reporte.html',
  styleUrl: './mini-mapa-reporte.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MiniMapaReporteComponent implements AfterViewInit, OnDestroy {
  readonly lat = input.required<number>();
  readonly lng = input.required<number>();
  readonly sector = input<string>('Abancay');
  readonly categoria = input<string>('OTRO');

  readonly LocateFixed = LocateFixed;
  readonly MapPin = MapPin;

  readonly tema = inject(ThemeService);
  private readonly anfitrion = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly coordenadasTexto = computed(
    () => `${Math.abs(this.lat()).toFixed(5)}° S, ${Math.abs(this.lng()).toFixed(5)}° O`,
  );

  private mapa?: L.Map;
  private marcador?: L.Marker;
  private observador?: ResizeObserver;

  constructor() {
    effect(() => {
      const lat = this.lat();
      const lng = this.lng();
      const cat = this.categoria();
      if (!this.mapa) return;
      untracked(() => this.actualizarPosicion(lat, lng, cat));
    });

    effect(() => {
      const oscuro = this.tema.esOscuro();
      this.aplicarClaseOscura(oscuro);
    });
  }

  ngAfterViewInit(): void {
    this.inicializarMapa();
  }

  ngOnDestroy(): void {
    this.observador?.disconnect();
    this.mapa?.remove();
    this.mapa = undefined;
    this.marcador = undefined;
  }

  centrar(): void {
    if (!this.mapa) return;
    this.mapa.flyTo([this.lat(), this.lng()], ZOOM_MINIMAPA, {
      animate: !prefiereMenosMovimiento(),
      duration: 0.45,
    });
  }

  private inicializarMapa(): void {
    const lienzo = this.anfitrion.nativeElement.querySelector<HTMLElement>('.mini-mapa__lienzo');
    if (!lienzo || this.mapa) return;

    this.mapa = L.map(lienzo, {
      center: [this.lat(), this.lng()],
      zoom: ZOOM_MINIMAPA,
      zoomControl: false,
      minZoom: 12,
      maxZoom: 19,
      scrollWheelZoom: false,
      attributionControl: true,
      keyboard: true,
    });

    this.mapa.attributionControl.setPrefix('');
    this.mapa.attributionControl.setPosition('bottomright');
    L.control.zoom({ position: 'topright' }).addTo(this.mapa);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      subdomains: 'abc',
      errorTileUrl:
        'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
      attribution: '&copy; OpenStreetMap',
    }).addTo(this.mapa);

    this.aplicarClaseOscura(this.tema.esOscuro());
    this.actualizarPosicion(this.lat(), this.lng(), this.categoria());

    if (typeof ResizeObserver !== 'undefined') {
      this.observador = new ResizeObserver(() => {
        this.mapa?.invalidateSize({ pan: false });
      });
      this.observador.observe(this.anfitrion.nativeElement);
    }

    window.setTimeout(() => this.mapa?.invalidateSize({ pan: false }), 50);
  }

  private aplicarClaseOscura(oscuro: boolean): void {
    this.anfitrion.nativeElement
      .querySelector<HTMLElement>('.mini-mapa')
      ?.classList.toggle('mini-mapa--oscuro', oscuro);
  }

  private actualizarPosicion(lat: number, lng: number, categoria: string): void {
    if (!this.mapa) return;

    const tono = obtenerCategoria(categoria).tono;
    const icono = this.crearIcono(tono);

    if (!this.marcador) {
      this.marcador = L.marker([lat, lng], {
        icon: icono,
        title: `Ubicación del reporte en ${this.sector()}`,
        keyboard: false,
      }).addTo(this.mapa);
    } else {
      this.marcador.setLatLng([lat, lng]);
      this.marcador.setIcon(icono);
    }

    this.mapa.setView([lat, lng], ZOOM_MINIMAPA, { animate: false });
  }

  private crearIcono(tono: string): L.DivIcon {
    return L.divIcon({
      className: 'mini-mapa__pin-host',
      html:
        `<span class="mini-mapa__pin" data-tone="${tono}">` +
        `<span class="mini-mapa__pin-centro"></span>` +
        `</span>`,
      iconSize: [30, 36],
      iconAnchor: [15, 34],
    });
  }
}
