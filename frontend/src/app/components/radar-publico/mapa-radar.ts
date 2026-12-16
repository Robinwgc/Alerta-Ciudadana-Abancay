import * as L from 'leaflet';
import { ReportePublico } from '../../models/alerta.models';
import { GeoAbancayService } from '../../services/geo-abancay.service';

/** Administra el mapa público y sus marcadores durante la vida del radar. */
export class MapaRadar {
  private mapa: L.Map | null = null;
  private marcadores: L.LayerGroup | null = null;

  constructor(private readonly geo: GeoAbancayService) {}

  iniciar(elemento: HTMLElement): void {
    if (this.mapa) return;
    this.mapa = L.map(elemento, { center: [-13.6339, -72.8814], zoom: 14 });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap'
    }).addTo(this.mapa);
    this.marcadores = L.layerGroup().addTo(this.mapa);
  }

  mostrar(reportes: ReportePublico[]): void {
    if (!this.marcadores) return;
    this.marcadores.clearLayers();
    reportes.forEach((reporte, index) => {
      const pos = this.geo.resolverCoordenada(reporte, index);
      const color = reporte.severidad === 'ALTA' ? '#e64f55' : reporte.severidad === 'MEDIA' ? '#ef9b34' : '#248ac3';
      const marker = L.circleMarker([pos.lat, pos.lng], {
        radius: 8, color: '#fff', weight: 2, fillColor: color, fillOpacity: .95
      });
      marker.bindPopup(`<strong>#${reporte.id} · ${this.escapar(this.etiqueta(reporte.categoria))}</strong><br/>` +
        `${this.escapar(reporte.descripcion)}<br/><small>Ubicación: ${this.escapar(reporte.ubicacion || 'aproximada')}</small>`);
      marker.addTo(this.marcadores!);
    });
  }

  async centrar(reporte: ReportePublico, index: number): Promise<void> {
    if (!this.mapa || !this.marcadores) return;
    const pos = await this.geo.resolverCoordenadaAsync(reporte, index);
    if (!this.mapa || !this.marcadores) return;
    this.marcadores.clearLayers();
    const color = reporte.severidad === 'ALTA' ? '#ef4444' : reporte.severidad === 'MEDIA' ? '#f59e0b' : '#38bdf8';
    const marker = L.circleMarker([pos.lat, pos.lng], {
      radius: 10, color: '#f8fafc', weight: 2.5, fillColor: color, fillOpacity: 0.95
    });
    marker.bindPopup(`<strong>#${reporte.id} · ${this.escapar(this.etiqueta(reporte.categoria))}</strong><br/>` +
      `${this.escapar(reporte.descripcion)}<br/><small>${this.escapar(reporte.ubicacion || 'Abancay')} · ${this.escapar(this.etiqueta(reporte.entidadDestino))}</small>`);
    marker.addTo(this.marcadores);
    this.mapa.setView([pos.lat, pos.lng], 17, { animate: true });
    marker.openPopup();
  }

  restablecer(reportes: ReportePublico[]): void {
    this.mostrar(reportes);
    this.mapa?.setView([-13.6339, -72.8814], 14, { animate: true });
  }

  destruir(): void {
    this.mapa?.remove();
    this.mapa = null;
    this.marcadores = null;
  }

  private etiqueta(valor: string): string {
    return valor === 'DERIVADO' ? 'CLASIFICADO' : (valor || '').replace(/_/g, ' ');
  }

  private escapar(valor: string): string {
    return (valor || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
}
