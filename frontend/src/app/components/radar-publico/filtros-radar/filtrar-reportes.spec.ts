import { ReportePublico } from '../../../models/alerta.models';
import { filtrarReportes, FiltrosRadar } from './filtrar-reportes';

describe('Filtrado de reportes', () => {
  const filtros: FiltrosRadar = { texto: '', sector: '', categoria: 'TODAS', entidad: 'TODAS', estado: 'TODOS' };
  const reporte: ReportePublico = {
    id: 1, categoria: 'INCENDIO', severidad: 'ALTA', entidadDestino: 'BOMBEROS',
    ubicacion: 'Av. Díaz Bárcenas', descripcion: 'Humo visible', imagenUrl: null,
    canal: 'WEB', scoreVeracidad: 60, estado: 'DERIVADO', creadoEn: ''
  };

  it('incluye estados anteriores y compara sectores sin depender de tildes', () => {
    expect(filtrarReportes([reporte], { ...filtros, sector: 'Diaz Barcenas', estado: 'CLASIFICADO' })).toEqual([reporte]);
    expect(filtrarReportes([reporte], { ...filtros, sector: 'Tamburco' })).toEqual([]);
  });

  it('combina los filtros y la búsqueda de descripción o entidad', () => {
    expect(filtrarReportes([reporte], { ...filtros, texto: 'bomberos', categoria: 'INCENDIO' })).toEqual([reporte]);
    expect(filtrarReportes([reporte], { ...filtros, texto: 'humo', categoria: 'SEGURIDAD' })).toEqual([]);
  });
});
