import { ReporteDetalle } from '../../models/alerta.models';

export interface FiltrosOperativos {
  texto: string;
  estado: string;
  severidad: string;
  soloBajaVeracidad: boolean;
}

export function filtrarOperativos(reportes: ReporteDetalle[], filtros: FiltrosOperativos): ReporteDetalle[] {
  const q = filtros.texto.trim().toLowerCase();
  return reportes.filter(r => {
    const estado = filtros.estado === 'TODOS' || r.estado === filtros.estado;
    const severidad = filtros.severidad === 'TODAS' || r.severidad === filtros.severidad;
    const veracidad = !filtros.soloBajaVeracidad || (r.scoreVeracidad ?? 0) < 40 || r.estado === 'DESCARTADO';
    const texto = !q || (r.descripcion || '').toLowerCase().includes(q) ||
      (r.ubicacion || '').toLowerCase().includes(q) || (r.entidadDestino || '').toLowerCase().includes(q) || String(r.id).includes(q);
    return estado && severidad && veracidad && texto;
  });
}
