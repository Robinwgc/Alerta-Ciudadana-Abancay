import { GeoAbancayService } from '../../services/geo-abancay.service';
import { ReportePublico } from '../../models/alerta.models';
import { MapaRadar } from './mapa-radar';

describe('Mapa del radar', () => {
  it('muestra marcadores, enfoca un reporte y libera el mapa', async () => {
    const elemento = document.createElement('div');
    document.body.appendChild(elemento);
    const geo = new GeoAbancayService();
    const mapa = new MapaRadar(geo);
    const reporte: ReportePublico = {
      id: 1, categoria: 'INCENDIO', severidad: 'ALTA', entidadDestino: 'BOMBEROS',
      ubicacion: '-13.6339,-72.8814', descripcion: 'Humo', imagenUrl: null,
      canal: 'WEB', scoreVeracidad: 60, estado: 'CLASIFICADO', creadoEn: ''
    };
    mapa.iniciar(elemento);
    mapa.mostrar([reporte]);
    expect(elemento.classList.contains('leaflet-container')).toBe(true);
    await mapa.centrar(reporte, 0);
    mapa.restablecer([reporte]);
    mapa.destruir();
    expect(() => mapa.iniciar(elemento)).not.toThrow();
    mapa.destruir();
    elemento.remove();
  });
});
