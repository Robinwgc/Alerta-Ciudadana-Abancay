import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import * as L from 'leaflet';
import { ThemeService } from '../../../../../services/theme.service';
import type { ResumenSectorItem } from '../../models/control-central.models';
import { leerPaletaGrafico } from '../../utils/chart-theme.util';

const CENTRO_ABANCAY: L.LatLngExpression = [-13.6339, -72.8814];

@Component({
  selector: 'app-sector-mapa-calor',
  standalone: true,
  templateUrl: './sector-mapa-calor.html',
  styleUrl: './sector-mapa-calor.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SectorMapaCalorComponent implements AfterViewInit, OnDestroy {
  readonly sectores = input<readonly ResumenSectorItem[]>([]);

  private readonly tema = inject(ThemeService);
  private readonly anfitrion = inject<ElementRef<HTMLElement>>(ElementRef);

  private mapa?: L.Map;
  private capaCirculos?: L.LayerGroup;
  private observador?: ResizeObserver;

  constructor() {
    effect(() => {
      const lista = this.sectores();
      this.tema.tema();
      if (!this.mapa) return;
      untracked(() => this.dibujarSectores(lista));
    });

    effect(() => {
      const oscuro = this.tema.esOscuro();
      this.aplicarClaseOscura(oscuro);
    });
  }

  ngAfterViewInit(): void {
    this.inicializar();
  }

  ngOnDestroy(): void {
    this.observador?.disconnect();
    this.mapa?.remove();
    this.mapa = undefined;
    this.capaCirculos = undefined;
  }

  private inicializar(): void {
    const lienzo = this.anfitrion.nativeElement.querySelector<HTMLElement>('.sector-mapa__lienzo');
    if (!lienzo || this.mapa) return;

    this.mapa = L.map(lienzo, {
      center: CENTRO_ABANCAY,
      zoom: 14,
      zoomControl: false,
      minZoom: 12,
      maxZoom: 17,
      scrollWheelZoom: false,
      attributionControl: true,
      keyboard: true,
    });

    this.mapa.attributionControl.setPrefix('');
    this.mapa.attributionControl.setPosition('bottomright');
    L.control.zoom({ position: 'topright' }).addTo(this.mapa);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      subdomains: 'abc',
      errorTileUrl:
        'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
      attribution: '&copy; OpenStreetMap',
    }).addTo(this.mapa);

    this.capaCirculos = L.layerGroup().addTo(this.mapa);
    this.aplicarClaseOscura(this.tema.esOscuro());
    this.dibujarSectores(this.sectores());

    if (typeof ResizeObserver !== 'undefined') {
      this.observador = new ResizeObserver(() => {
        this.mapa?.invalidateSize({ pan: false });
      });
      this.observador.observe(this.anfitrion.nativeElement);
    }

    window.setTimeout(() => this.mapa?.invalidateSize({ pan: false }), 60);
  }

  private aplicarClaseOscura(oscuro: boolean): void {
    this.anfitrion.nativeElement
      .querySelector<HTMLElement>('.sector-mapa')
      ?.classList.toggle('sector-mapa--oscuro', oscuro);
  }

  private dibujarSectores(lista: readonly ResumenSectorItem[]): void {
    if (!this.capaCirculos) return;
    this.capaCirculos.clearLayers();
    if (!lista.length) return;

    const paleta = leerPaletaGrafico();
    const maxTotal = Math.max(1, ...lista.map((s) => s.total));

    for (const sector of lista) {
      const proporcion = sector.total / maxTotal;
      const radio = 180 + proporcion * 260;
      const color =
        sector.criticos >= 3
          ? paleta.tonos.critical
          : sector.abiertos >= 6
            ? paleta.tonos.warning
            : paleta.tonos.primary;

      const circulo = L.circle([sector.lat, sector.lng], {
        radius: radio,
        color,
        weight: 2,
        opacity: 0.9,
        fillColor: color,
        fillOpacity: 0.28,
      });

      circulo.bindTooltip(
        `<strong>${escapar(sector.sector)}</strong><br/>` +
          `${sector.total} reportes (${sector.abiertos} abiertos · ${sector.criticos} críticos)`,
        { direction: 'top', sticky: true },
      );

      circulo.addTo(this.capaCirculos);
    }
  }
}

function escapar(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
