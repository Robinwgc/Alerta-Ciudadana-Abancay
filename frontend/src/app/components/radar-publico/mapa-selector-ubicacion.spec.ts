import * as L from 'leaflet';
import { MapaSelectorUbicacion } from './mapa-selector-ubicacion';

describe('Mapa selector de ubicación', () => {
  it('notifica el punto seleccionado y permite actualizar el marcador por GPS', () => {
    const elemento = document.createElement('div');
    document.body.appendChild(elemento);
    const selector = new MapaSelectorUbicacion();
    const puntos: number[][] = [];
    try {
      selector.iniciar(elemento, '', (lat, lng) => puntos.push([lat, lng]));
      const mapa = (selector as unknown as { mapa: L.Map }).mapa;
      mapa.fire('click', { latlng: L.latLng(-13.63, -72.88) });
      expect(puntos).toEqual([[-13.63, -72.88]]);
      selector.centrarEnUbicacion(-13.64, -72.89);
      expect(mapa.getCenter().lat).toBeCloseTo(-13.64);
      expect(puntos).toHaveLength(1);
    } finally {
      selector.destruir();
      elemento.remove();
    }
  });
});
