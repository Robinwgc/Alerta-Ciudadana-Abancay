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
  model,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Check, CircleAlert, Info, LocateFixed, LucideAngularModule, MapPin } from 'lucide-angular';
import * as L from 'leaflet';
import { Select } from 'primeng/select';
import { GeoAbancayService } from '../../../../../services/geo-abancay.service';
import { ThemeService } from '../../../../../services/theme.service';
import { MAX_REFERENCIA } from '../../data/reportar.constants';
import type { ErroresPaso2, OpcionSector } from '../../models/reporte-ciudadano.models';

const CENTRO_ABANCAY: L.LatLngExpression = [-13.6339, -72.8814];
const ZOOM_CIUDAD = 14;
const ZOOM_PIN = 17;

interface MensajeGeo {
  tipo: 'ok' | 'error' | 'info';
  texto: string;
}

@Component({
  selector: 'app-ubicacion-selector',
  standalone: true,
  imports: [FormsModule, LucideAngularModule, Select],
  templateUrl: './ubicacion-selector.html',
  styleUrl: './ubicacion-selector.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UbicacionSelectorComponent implements AfterViewInit, OnDestroy {
  private readonly geo = inject(GeoAbancayService);
  private readonly tema = inject(ThemeService);
  private readonly anfitrion = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly lat = model<number | null>(null);
  readonly lng = model<number | null>(null);
  readonly sector = model('');
  readonly referencia = model('');
  readonly mostrarErrores = input(false);
  readonly errores = input<ErroresPaso2>({ ubicacion: null, sector: null });

  readonly Check = Check;
  readonly CircleAlert = CircleAlert;
  readonly Info = Info;
  readonly LocateFixed = LocateFixed;
  readonly MapPin = MapPin;
  readonly maxReferencia = MAX_REFERENCIA;

  readonly opcionesSectores: OpcionSector[] = this.geo.sectoresAbancay
    .filter((sector) => sector !== 'TODOS')
    .map((sector) => ({ valor: sector, etiqueta: sector }));

  readonly geolocalizando = signal(false);
  readonly mensajeGeo = signal<MensajeGeo | null>(null);

  readonly tienePin = computed(() => this.lat() !== null && this.lng() !== null);

  readonly pinFuera = computed(() => {
    const lat = this.lat();
    const lng = this.lng();
    return lat !== null && lng !== null && !this.geo.estaDentroDeAbancay(lat, lng);
  });

  readonly coordenadasTexto = computed(() => {
    const lat = this.lat();
    const lng = this.lng();
    if (lat === null || lng === null) return null;
    return `${Math.abs(lat).toFixed(5)}° S, ${Math.abs(lng).toFixed(5)}° O`;
  });

  readonly sectorDetectado = computed(() => {
    const lat = this.lat();
    const lng = this.lng();
    if (lat === null || lng === null) return null;
    return this.geo.detectarSector(lat, lng);
  });

  readonly sugerenciaSector = computed(() => {
    const detectado = this.sectorDetectado();
    return detectado && detectado !== this.sector() ? detectado : null;
  });

  readonly mapaDescrito = computed(
    () =>
      `ayuda-mapa${this.mostrarErrores() && this.errores().ubicacion ? ' error-ubicacion' : ''}`,
  );

  readonly iconoMensaje = computed(() => {
    const mensaje = this.mensajeGeo();
    if (mensaje?.tipo === 'error') return CircleAlert;
    if (mensaje?.tipo === 'ok') return Check;
    return Info;
  });

  private mapa?: L.Map;
  private marcador?: L.Marker;
  private capaTiles?: L.TileLayer;
  private observador?: ResizeObserver;

  constructor() {
    effect(() => {
      const lat = this.lat();
      const lng = this.lng();
      if (!this.mapa) return;
      untracked(() => this.sincronizarMarcador(lat, lng, false));
    });

    effect(() => {
      const tema = this.tema.tema();
      if (!this.mapa) return;
      untracked(() => this.aplicarTema(tema));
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
    this.capaTiles = undefined;
  }

  usarUbicacionActual(): void {
    if (this.geolocalizando()) return;

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this.mensajeGeo.set({
        tipo: 'error',
        texto:
          'Tu navegador no permite obtener la ubicación. Marca el punto directamente en el mapa.',
      });
      return;
    }

    this.geolocalizando.set(true);
    this.mensajeGeo.set({ tipo: 'info', texto: 'Buscando tu ubicación…' });

    navigator.geolocation.getCurrentPosition(
      (posicion) => {
        this.geolocalizando.set(false);
        const lat = Number(posicion.coords.latitude.toFixed(6));
        const lng = Number(posicion.coords.longitude.toFixed(6));
        const dentro = this.geo.estaDentroDeAbancay(lat, lng);

        this.colocarPin(lat, lng);
        this.centrarEn(lat, lng);

        if (!dentro) {
          this.mensajeGeo.set({
            tipo: 'error',
            texto:
              'Tu ubicación parece estar fuera del área urbana de Abancay. Puedes mover el pin manualmente.',
          });
          return;
        }

        this.mensajeGeo.set({
          tipo: 'ok',
          texto: 'Ubicación detectada. Ajusta el pin si el punto exacto está un poco más allá.',
        });
      },
      (error) => {
        this.geolocalizando.set(false);
        const denegado = error.code === error.PERMISSION_DENIED;
        this.mensajeGeo.set({
          tipo: 'error',
          texto: denegado
            ? 'No tenemos permiso para usar tu ubicación. Puedes mover el pin en el mapa o elegir tu sector abajo.'
            : 'No pudimos obtener tu ubicación. Revisa tu conexión o marca el punto directamente en el mapa.',
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  }

  alCambiarSector(valor: string): void {
    this.sector.set(valor);

    const coordenada = this.geo.coordenadaDeSector(valor);
    if (!coordenada) return;

    if (!this.tienePin()) {
      this.colocarPin(coordenada.lat, coordenada.lng);
      this.mensajeGeo.set({
        tipo: 'info',
        texto: `Colocamos el pin en ${valor}. Puedes ajustarlo en el mapa.`,
      });
    }

    this.centrarEn(coordenada.lat, coordenada.lng);
  }

  usarSectorDetectado(): void {
    const detectado = this.sectorDetectado();
    if (detectado) this.sector.set(detectado);
  }

  private inicializarMapa(): void {
    const lienzo = this.anfitrion.nativeElement.querySelector<HTMLElement>('.ubicacion__lienzo');
    if (!lienzo || this.mapa) return;

    const lat = this.lat();
    const lng = this.lng();
    const tienePin = lat !== null && lng !== null;

    this.mapa = L.map(lienzo, {
      center: tienePin ? [lat, lng] : CENTRO_ABANCAY,
      zoom: tienePin ? ZOOM_PIN : ZOOM_CIUDAD,
      zoomControl: false,
      minZoom: 12,
      maxZoom: 19,
      zoomSnap: 1,
      scrollWheelZoom: false,
      attributionControl: true,
      keyboard: true,
    });

    this.mapa.attributionControl.setPrefix('');
    this.mapa.attributionControl.setPosition('bottomright');
    L.control.zoom({ position: 'topright' }).addTo(this.mapa);

    this.capaTiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      subdomains: 'abc',
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(this.mapa);

    this.aplicarTema(this.tema.tema());
    this.dibujarLimites();

    this.mapa.on('click', (evento: L.LeafletMouseEvent) => {
      this.colocarPin(evento.latlng.lat, evento.latlng.lng);
    });

    this.sincronizarMarcador(lat, lng, false);

    if (typeof ResizeObserver !== 'undefined') {
      this.observador = new ResizeObserver(() => {
        this.mapa?.invalidateSize({ pan: false });
      });
      this.observador.observe(this.anfitrion.nativeElement);
    }

    window.setTimeout(() => this.mapa?.invalidateSize({ pan: false }), 0);
  }

  private aplicarTema(tema: 'claro' | 'oscuro'): void {
    this.mapa?.getPane('tilePane')?.classList.toggle('map-tiles-dark', tema === 'oscuro');
  }

  private dibujarLimites(): void {
    if (!this.mapa) return;

    const { sur, norte, oeste, este } = this.geo.limitesAbancay;
    L.rectangle(
      [
        [sur, oeste],
        [norte, este],
      ],
      {
        color: '#2c8477',
        weight: 1,
        opacity: 0.6,
        fillColor: '#2c8477',
        fillOpacity: 0.04,
        dashArray: '5 5',
        interactive: false,
      },
    ).addTo(this.mapa);
  }

  private sincronizarMarcador(lat: number | null, lng: number | null, centrar: boolean): void {
    if (!this.mapa) return;

    if (lat === null || lng === null) {
      this.marcador?.remove();
      this.marcador = undefined;
      return;
    }

    if (!this.marcador) {
      this.marcador = L.marker([lat, lng], {
        draggable: true,
        autoPan: true,
        keyboard: true,
        icon: this.crearIconoPin(),
        title: 'Ubicación del reporte',
        alt: 'Pin de ubicación',
      }).addTo(this.mapa);

      this.marcador.on('dragend', () => {
        const posicion = this.marcador?.getLatLng();
        if (posicion) this.colocarPin(posicion.lat, posicion.lng);
      });

      const elemento = this.marcador.getElement();
      if (elemento) {
        elemento.setAttribute('role', 'button');
        elemento.setAttribute(
          'aria-label',
          'Pin de ubicación. Usa las flechas para moverlo; con Shift se mueve más rápido.',
        );
        elemento.addEventListener('keydown', this.manejarTeclasPin);
      }

      this.marcador.bindTooltip('Arrastra el pin para ajustar', {
        direction: 'top',
        offset: [0, -32],
        opacity: 0.95,
      });
    } else {
      const actual = this.marcador.getLatLng();
      if (actual.lat !== lat || actual.lng !== lng) {
        this.marcador.setLatLng([lat, lng]);
      }
    }

    if (centrar) this.centrarEn(lat, lng);
  }

  private readonly manejarTeclasPin = (evento: KeyboardEvent): void => {
    if (!this.marcador) return;

    const paso = evento.shiftKey ? 0.0005 : 0.0001;
    const actual = this.marcador.getLatLng();
    let lat = actual.lat;
    let lng = actual.lng;

    switch (evento.key) {
      case 'ArrowUp':
        lat += paso;
        break;
      case 'ArrowDown':
        lat -= paso;
        break;
      case 'ArrowLeft':
        lng -= paso;
        break;
      case 'ArrowRight':
        lng += paso;
        break;
      default:
        return;
    }

    evento.preventDefault();
    evento.stopPropagation();
    this.colocarPin(lat, lng);
  };

  private colocarPin(lat: number, lng: number): void {
    const latRedondeada = Number(lat.toFixed(6));
    const lngRedondeada = Number(lng.toFixed(6));

    this.lat.set(latRedondeada);
    this.lng.set(lngRedondeada);
    this.mensajeGeo.set(null);

    if (!this.geo.estaDentroDeAbancay(latRedondeada, lngRedondeada)) {
      this.mensajeGeo.set({
        tipo: 'error',
        texto: 'Ese punto está fuera del área urbana de Abancay. Mueve el pin dentro de la ciudad.',
      });
      return;
    }

    const detectado = this.geo.detectarSector(latRedondeada, lngRedondeada);
    if (detectado) this.sector.set(detectado);
  }

  private centrarEn(lat: number, lng: number): void {
    this.mapa?.flyTo([lat, lng], Math.max(this.mapa.getZoom(), ZOOM_PIN), {
      animate: !prefiereMenosMovimiento(),
      duration: 0.6,
    });
  }

  private crearIconoPin(): L.DivIcon {
    const html =
      `<span style="display:block;width:34px;height:34px;transform:rotate(-45deg);` +
      `border-radius:50% 50% 50% 6px;background:var(--ac-primary);` +
      `border:3px solid var(--ac-surface);box-shadow:0 5px 14px rgba(0,0,0,.35);">` +
      `<span style="display:grid;place-items:center;width:100%;height:100%;transform:rotate(45deg);">` +
      `<span style="display:block;width:10px;height:10px;border-radius:50%;background:var(--ac-on-primary);"></span>` +
      `</span></span>`;

    return L.divIcon({
      className: 'ubicacion__pin-host',
      html,
      iconSize: [38, 42],
      iconAnchor: [19, 38],
      tooltipAnchor: [0, -34],
    });
  }
}

function prefiereMenosMovimiento(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}
