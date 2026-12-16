import * as L from 'leaflet';

/** Gestiona el mapa del formulario; el formulario conserva el texto de ubicación. */
export class MapaSelectorUbicacion {
  private mapa: L.Map | null = null;
  private marcador: L.CircleMarker | null = null;

  iniciar(elemento: HTMLElement, ubicacion: string, seleccionar: (lat: number, lng: number) => void): void {
    const actual = ubicacion.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
    const centro: L.LatLngExpression = actual ? [Number(actual[1]), Number(actual[2])] : [-13.6339, -72.8814];
    this.mapa = L.map(elemento, { center: centro, zoom: actual ? 17 : 14 });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap'
    }).addTo(this.mapa);
    if (actual) {
      this.marcar(Number(actual[1]), Number(actual[2]));
      seleccionar(Number(actual[1]), Number(actual[2]));
    }
    this.mapa.on('click', (evento: L.LeafletMouseEvent) => {
      this.marcar(evento.latlng.lat, evento.latlng.lng);
      seleccionar(evento.latlng.lat, evento.latlng.lng);
    });
    this.mapa.invalidateSize();
  }

  centrarEnUbicacion(lat: number, lng: number): void {
    if (!this.mapa) return;
    this.mapa.setView([lat, lng], 17);
    this.marcar(lat, lng);
  }

  private marcar(lat: number, lng: number): void {
    if (!this.mapa) return;
    const punto: L.LatLngExpression = [lat, lng];
    if (this.marcador) this.marcador.setLatLng(punto);
    else this.marcador = L.circleMarker(punto, {
      radius: 9, color: '#fff', weight: 3, fillColor: '#ef4444', fillOpacity: 1
    }).addTo(this.mapa);
  }

  destruir(): void {
    this.mapa?.remove();
    this.mapa = null;
    this.marcador = null;
  }
}
