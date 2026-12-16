import { ReporteDetalle } from '../../models/alerta.models';

export function calcularMetricasOperativas(lista: ReporteDetalle[]) {

    const pendientes = lista.filter((r) => r.estado === 'PENDIENTE').length;
    const derivados = lista.filter((r) => r.estado === 'DERIVADO' || r.estado === 'CLASIFICADO').length;
    const enRevision = lista.filter((r) => r.estado === 'EN_REVISION').length;
    const resueltos = lista.filter((r) => r.estado === 'RESUELTO').length;
    const descartados = lista.filter((r) => r.estado === 'DESCARTADO').length;
    const bajaVeracidad = lista.filter((r) => (r.scoreVeracidad ?? 0) < 40).length;
    const altaSeveridad = lista.filter((r) => r.severidad === 'ALTA' && r.estado !== 'RESUELTO').length;
    const whatsapp = lista.filter((r) => r.canal === 'WHATSAPP').length;
    const web = lista.filter((r) => r.canal === 'WEB').length;

    const entidadesBase = [
      'SERENAZGO',
      'PNP',
      'LIMPIEZA_PUBLICA',
      'BOMBEROS',
      'SAMU',
      'CEM_LINEA_100',
      'DEFENSA_CIVIL',
      'POR_REVISAR',
      'MUNICIPALIDAD',
      'SERVICIOS_PUBLICOS'
    ];

    const conteoEntidad = new Map<string, number>();
    for (const r of lista) {
      const key = r.entidadDestino || 'SIN_ASIGNAR';
      conteoEntidad.set(key, (conteoEntidad.get(key) || 0) + 1);
    }

    const total = lista.length || 1;
    const porEntidad = Array.from(conteoEntidad.entries())
      .map(([entidad, cantidad]) => ({
        entidad,
        cantidad,
        porcentaje: Math.round((cantidad / total) * 100)
      }))
      .sort((a, b) => b.cantidad - a.cantidad);

    const detalleEntidades = Array.from(new Set([...entidadesBase, ...conteoEntidad.keys()])).map(
      (entidad) => {
        const deEntidad = lista.filter((r) => (r.entidadDestino || 'SIN_ASIGNAR') === entidad);
        return {
          entidad,
          total: deEntidad.length,
          activos: deEntidad.filter(
            (r) =>
              r.estado === 'PENDIENTE' ||
              r.estado === 'DERIVADO' ||
              r.estado === 'CLASIFICADO' ||
              r.estado === 'EN_REVISION'
          ).length,
          resueltos: deEntidad.filter((r) => r.estado === 'RESUELTO').length,
          descartados: deEntidad.filter((r) => r.estado === 'DESCARTADO').length
        };
      }
    );

    return {
      total: lista.length,
      pendientes,
      derivados,
      enRevision,
      resueltos,
      descartados,
      bajaVeracidad,
      altaSeveridad,
      whatsapp,
      web,
      porEntidad,
      detalleEntidades
    };
  }
