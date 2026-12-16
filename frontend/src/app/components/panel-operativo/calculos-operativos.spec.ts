import { ReporteDetalle } from '../../models/alerta.models';
import { filtrarOperativos } from './filtros-operativos';
import { calcularMetricasOperativas } from './metricas-operativas';

describe('Cálculos del panel operativo', () => {
  const reporte: ReporteDetalle = {
    id: 12, categoria: 'INCENDIO', severidad: 'ALTA', entidadDestino: 'BOMBEROS',
    ubicacion: 'Centro', descripcion: 'Humo', imagenUrl: null, canal: 'WHATSAPP',
    scoreVeracidad: 70, estado: 'CLASIFICADO', creadoEn: '', publico: true,
    origenContacto: null, notaAtencion: null
  };

  it('combina búsqueda por ID, estado y severidad', () => {
    const filtros = { texto: '12', estado: 'CLASIFICADO', severidad: 'ALTA', soloBajaVeracidad: false };
    expect(filtrarOperativos([reporte], filtros)).toEqual([reporte]);
    expect(filtrarOperativos([reporte], { ...filtros, estado: 'RESUELTO' })).toEqual([]);
    expect(filtrarOperativos([reporte], { ...filtros, soloBajaVeracidad: true })).toEqual([]);
  });

  it('incluye un reporte clasificado en el total y los activos de su entidad', () => {
    const resultado = calcularMetricasOperativas([reporte]);
    expect(resultado.total).toBe(1);
    expect(resultado.derivados).toBe(1);
    expect(resultado.whatsapp).toBe(1);
    expect(resultado.detalleEntidades.find(e => e.entidad === 'BOMBEROS')?.activos).toBe(1);
  });
});
