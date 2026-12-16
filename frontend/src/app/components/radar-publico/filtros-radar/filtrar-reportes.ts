import { ReportePublico } from '../../../models/alerta.models';

export interface FiltrosRadar {
  texto: string;
  sector: string;
  categoria: string;
  entidad: string;
  estado: string;
}

export function filtrarReportes(reportes: ReportePublico[], filtros: FiltrosRadar): ReportePublico[] {
  const texto = filtros.texto.trim().toLowerCase();
  const normalizar = (valor: string) => valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const sector = normalizar(filtros.sector.trim());

  return reportes.filter(r => {
    const categoria = filtros.categoria === 'TODAS' || r.categoria === filtros.categoria;
    const entidad = filtros.entidad === 'TODAS' || r.entidadDestino === filtros.entidad;
    const estado = filtros.estado === 'TODOS' || r.estado === filtros.estado ||
      (filtros.estado === 'CLASIFICADO' && r.estado === 'DERIVADO');
    const zona = !sector || normalizar(r.ubicacion || '').includes(sector);
    const busqueda = !texto || (r.descripcion || '').toLowerCase().includes(texto) ||
      (r.ubicacion || '').toLowerCase().includes(texto) || (r.entidadDestino || '').toLowerCase().includes(texto);
    return categoria && entidad && estado && zona && busqueda;
  });
}
