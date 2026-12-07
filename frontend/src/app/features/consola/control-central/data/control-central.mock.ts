import { coordenadaDeSector } from '../../data/consola.mock';
import { calcularNivelSaturacion } from '../constants/control-central.constants';
import type {
  CargaEntidadItem,
  ModoClasificacionIa,
  ReporteAuditoria,
  ReporteDescartado,
  ResumenSectorItem,
  SerieTendenciaDia,
  TipoActorDescarte,
} from '../models/control-central.models';

const HORA_MS = 60 * 60 * 1000;
const DIA_MS = 24 * HORA_MS;
const AHORA = Date.now();
const ANIO = new Date().getFullYear();

const FOTO = (id: string): string =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=75`;

export const CARGA_ENTIDADES_BASE: readonly Omit<CargaEntidadItem, 'abiertos' | 'total' | 'saturacion'>[] =
  [
    {
      entidad: 'SERENAZGO',
      pendiente: 5,
      derivado: 4,
      enRevision: 3,
      resuelto: 14,
      tiempoPromedioHoras: 19.4,
    },
    {
      entidad: 'MUNICIPALIDAD',
      pendiente: 3,
      derivado: 2,
      enRevision: 2,
      resuelto: 11,
      tiempoPromedioHoras: 11.8,
    },
    {
      entidad: 'LIMPIEZA_PUBLICA',
      pendiente: 2,
      derivado: 1,
      enRevision: 1,
      resuelto: 16,
      tiempoPromedioHoras: 5.2,
    },
    {
      entidad: 'SERVICIOS_PUBLICOS',
      pendiente: 2,
      derivado: 2,
      enRevision: 1,
      resuelto: 9,
      tiempoPromedioHoras: 8.6,
    },
    {
      entidad: 'PNP',
      pendiente: 1,
      derivado: 1,
      enRevision: 1,
      resuelto: 7,
      tiempoPromedioHoras: 6.4,
    },
  ];

export function construirCargaEntidadesMock(factorEscala = 1): CargaEntidadItem[] {
  return CARGA_ENTIDADES_BASE.map((item) => {
    const pendiente = Math.max(0, Math.round(item.pendiente * factorEscala));
    const derivado = Math.max(0, Math.round(item.derivado * factorEscala));
    const enRevision = Math.max(0, Math.round(item.enRevision * factorEscala));
    const resuelto = Math.max(0, Math.round(item.resuelto * factorEscala));
    const abiertos = pendiente + derivado + enRevision;
    const total = abiertos + resuelto;

    return {
      entidad: item.entidad,
      pendiente,
      derivado,
      enRevision,
      resuelto,
      abiertos,
      total,
      tiempoPromedioHoras: item.tiempoPromedioHoras,
      saturacion: calcularNivelSaturacion(abiertos, item.tiempoPromedioHoras),
    };
  });
}

export function construirTendenciaMock(dias: number): SerieTendenciaDia[] {
  const totalDias = Math.max(1, Math.min(dias, 30));
  const formato = new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: 'short' });
  const resultado: SerieTendenciaDia[] = [];

  for (let i = totalDias - 1; i >= 0; i--) {
    const fecha = new Date(AHORA - i * DIA_MS);
    const semilla = (totalDias - i) * 3;
    const recibidos = 5 + (semilla % 6) + (i % 2);
    const resueltos = Math.max(2, recibidos - ((i + 1) % 3));
    resultado.push({
      fecha: fecha.toISOString().slice(0, 10),
      etiqueta: formato.format(fecha),
      recibidos,
      resueltos,
    });
  }

  return resultado;
}

export function construirSectoresMock(factorEscala = 1): ResumenSectorItem[] {
  const base = [
    { sector: 'Centro / Díaz Bárcenas', total: 28, abiertos: 10, criticos: 4 },
    { sector: 'Tamburco', total: 21, abiertos: 7, criticos: 2 },
    { sector: 'Condebamba', total: 18, abiertos: 6, criticos: 2 },
    { sector: 'Las Américas', total: 16, abiertos: 5, criticos: 1 },
    { sector: 'Patibamba', total: 12, abiertos: 3, criticos: 1 },
  ];

  const escalados = base.map((item) => {
    const total = Math.max(1, Math.round(item.total * factorEscala));
    const abiertos = Math.min(total, Math.max(0, Math.round(item.abiertos * factorEscala)));
    const resueltos = Math.max(0, total - abiertos);
    const criticos = Math.min(abiertos, Math.round(item.criticos * factorEscala));
    const coord = coordenadaDeSector(item.sector);

    return {
      sector: item.sector,
      lat: coord.lat,
      lng: coord.lng,
      total,
      abiertos,
      resueltos,
      criticos,
    };
  });

  const suma = escalados.reduce((acc, s) => acc + s.total, 0) || 1;
  return escalados.map((s) => ({
    ...s,
    porcentaje: Math.round((s.total / suma) * 100),
  }));
}

interface DatosAuditoriaMock {
  id: number;
  categoria: string;
  severidad: 'ALTA' | 'MEDIA' | 'BAJA';
  sector: string;
  entidadDestino: string;
  entidadSugerida: string;
  estado: 'PENDIENTE' | 'EN_REVISION' | 'DERIVADO';
  score: number;
  modo: ModoClasificacionIa;
  motivo: string;
  descripcion: string;
  diasAtras: number;
  fotos: string[];
}

function crearAuditoria(d: DatosAuditoriaMock): ReporteAuditoria {
  const coord = coordenadaDeSector(d.sector);
  const creado = new Date(AHORA - d.diasAtras * DIA_MS);
  const actualizado = new Date(AHORA - Math.max(2, d.diasAtras * 12) * HORA_MS);

  return {
    id: d.id,
    codigo: `AC-${ANIO}-${String(d.id).padStart(4, '0')}`,
    categoria: d.categoria,
    descripcion: d.descripcion,
    sector: d.sector,
    entidadDestino: d.entidadDestino,
    entidadSugerida: d.entidadSugerida,
    estado: d.estado,
    severidad: d.severidad,
    creadoEn: creado.toISOString(),
    actualizadoEn: actualizado.toISOString(),
    lat: coord.lat + (d.id % 5) * 0.00025,
    lng: coord.lng - (d.id % 4) * 0.00022,
    evidencias: d.fotos,
    scoreVeracidad: d.score,
    clasificacionIa: `${d.modo === 'GEMINI' ? 'Gemini' : 'Respaldo determinista'} · ${d.motivo}`,
    modoClasificacion: d.modo,
    nivelVeracidad: d.score < 25 ? 'MUY_BAJA' : 'BAJA',
    motivoBajaVeracidad: d.motivo,
    canal: d.id % 2 === 0 ? 'WHATSAPP' : 'WEB',
    notaAtencion: null,
    publico: false,
  };
}

export function crearAuditoriaMock(): ReporteAuditoria[] {
  return [
    crearAuditoria({
      id: 1091,
      categoria: 'SEGURIDAD',
      severidad: 'MEDIA',
      sector: 'Centro / Díaz Bárcenas',
      entidadDestino: 'SERENAZGO',
      entidadSugerida: 'SERENAZGO',
      estado: 'PENDIENTE',
      score: 18,
      modo: 'GEMINI',
      motivo: 'Texto genérico sin referencia de calle ni evidencia consistente',
      descripcion: 'Hay problema urgente por el centro pero no puedo mandar foto ahorita.',
      diasAtras: 0.4,
      fotos: [],
    }),
    crearAuditoria({
      id: 1088,
      categoria: 'LIMPIEZA',
      severidad: 'BAJA',
      sector: 'Tamburco',
      entidadDestino: 'LIMPIEZA_PUBLICA',
      entidadSugerida: 'LIMPIEZA_PUBLICA',
      estado: 'EN_REVISION',
      score: 31,
      modo: 'FALLBACK',
      motivo: 'Regla heurística por descripción corta (< 35 caracteres)',
      descripcion: 'Basura en esquina cerca del parque.',
      diasAtras: 1.3,
      fotos: [FOTO('photo-1532996122724-e3c354a0b15b')],
    }),
    crearAuditoria({
      id: 1084,
      categoria: 'VIALIDAD',
      severidad: 'ALTA',
      sector: 'Las Américas',
      entidadDestino: 'MUNICIPALIDAD',
      entidadSugerida: 'PNP',
      estado: 'PENDIENTE',
      score: 24,
      modo: 'GEMINI',
      motivo: 'Posible duplicado de reporte AC-2026-1040 en el mismo cuadrante',
      descripcion: 'Hueco grande en pista principal, ya lo reportaron ayer pero sigue abierto.',
      diasAtras: 2.1,
      fotos: [FOTO('photo-1515162816999-a0c47dc192f7')],
    }),
    crearAuditoria({
      id: 1079,
      categoria: 'SERVICIOS',
      severidad: 'MEDIA',
      sector: 'Condebamba',
      entidadDestino: 'SERVICIOS_PUBLICOS',
      entidadSugerida: 'SERVICIOS_PUBLICOS',
      estado: 'DERIVADO',
      score: 34,
      modo: 'FALLBACK',
      motivo: 'Cuota de IA agotada; clasificado por palabras clave locales',
      descripcion: 'Sin luz en tres postes del pasaje desde anoche.',
      diasAtras: 3.6,
      fotos: [FOTO('photo-1519608487953-e999c86e7455')],
    }),
    crearAuditoria({
      id: 1074,
      categoria: 'SEGURIDAD',
      severidad: 'ALTA',
      sector: 'Patibamba',
      entidadDestino: 'PNP',
      entidadSugerida: 'PNP',
      estado: 'PENDIENTE',
      score: 21,
      modo: 'GEMINI',
      motivo: 'Imagen adjunta no coincide con incidente urbano descrito',
      descripcion: 'Persona sospechosa merodeando frente a colegio desde temprano.',
      diasAtras: 4.8,
      fotos: [FOTO('photo-1449824913935-59a10b8d2000')],
    }),
    crearAuditoria({
      id: 1068,
      categoria: 'OTRO',
      severidad: 'BAJA',
      sector: 'Centro / Díaz Bárcenas',
      entidadDestino: 'MUNICIPALIDAD',
      entidadSugerida: 'MUNICIPALIDAD',
      estado: 'PENDIENTE',
      score: 14,
      modo: 'FALLBACK',
      motivo: 'Mensaje ambiguo con baja densidad informativa',
      descripcion: 'Prueba de sistema municipal Abancay 123.',
      diasAtras: 8.2,
      fotos: [],
    }),
    crearAuditoria({
      id: 1061,
      categoria: 'LIMPIEZA',
      severidad: 'MEDIA',
      sector: 'Condebamba',
      entidadDestino: 'LIMPIEZA_PUBLICA',
      entidadSugerida: 'LIMPIEZA_PUBLICA',
      estado: 'EN_REVISION',
      score: 36,
      modo: 'GEMINI',
      motivo: 'Coordenadas alejadas del sector mencionado en el texto',
      descripcion: 'Desmonte arrojado en la quebrada detrás del estadio de Condebamba.',
      diasAtras: 12.5,
      fotos: [FOTO('photo-1541888946425-d81bb19240f5')],
    }),
  ];
}

interface DatosDescartadoMock {
  id: number;
  categoria: string;
  severidad: 'ALTA' | 'MEDIA' | 'BAJA';
  sector: string;
  entidadDestino: string;
  motivo: string;
  actorTipo: TipoActorDescarte;
  actorNombre: string;
  modo: ModoClasificacionIa;
  comentario: string;
  descripcion: string;
  diasAtras: number;
  score: number;
  fotos: string[];
}

function crearDescartado(d: DatosDescartadoMock): ReporteDescartado {
  const coord = coordenadaDeSector(d.sector);
  const creado = new Date(AHORA - (d.diasAtras + 0.5) * DIA_MS);
  const descartado = new Date(AHORA - d.diasAtras * DIA_MS);

  return {
    id: d.id,
    codigo: `AC-${ANIO}-${String(d.id).padStart(4, '0')}`,
    categoria: d.categoria,
    descripcion: d.descripcion,
    sector: d.sector,
    entidadDestino: d.entidadDestino,
    estado: 'DESCARTADO',
    severidad: d.severidad,
    creadoEn: creado.toISOString(),
    actualizadoEn: descartado.toISOString(),
    lat: coord.lat,
    lng: coord.lng,
    evidencias: d.fotos,
    scoreVeracidad: d.score,
    clasificacionIa: `${d.modo === 'GEMINI' ? 'Gemini' : 'Respaldo determinista'} · ${d.motivo}`,
    modoClasificacion: d.modo,
    canal: d.id % 2 === 0 ? 'WEB' : 'WHATSAPP',
    notaAtencion: d.comentario,
    publico: false,
    motivoDescarte: d.motivo,
    descartadoPorTipo: d.actorTipo,
    descartadoPorNombre: d.actorNombre,
    fechaDescarte: descartado.toISOString(),
    comentarioDescarte: d.comentario,
  };
}

export function crearDescartadosMock(): ReporteDescartado[] {
  return [
    crearDescartado({
      id: 1058,
      categoria: 'OTRO',
      severidad: 'BAJA',
      sector: 'Centro / Díaz Bárcenas',
      entidadDestino: 'MUNICIPALIDAD',
      motivo: 'Mensaje de prueba / spam',
      actorTipo: 'IA',
      actorNombre: 'Filtro automático Gemini',
      modo: 'GEMINI',
      comentario: 'Descartado automáticamente por patrón repetitivo de prueba sin ubicación válida.',
      descripcion: 'Hola hola probando si funciona el bot de alertas.',
      diasAtras: 0.8,
      score: 9,
      fotos: [],
    }),
    crearDescartado({
      id: 1052,
      categoria: 'VIALIDAD',
      severidad: 'MEDIA',
      sector: 'Tamburco',
      entidadDestino: 'MUNICIPALIDAD',
      motivo: 'Reporte duplicado',
      actorTipo: 'USUARIO',
      actorNombre: 'Lucía Ramos Cárdenas',
      modo: 'GEMINI',
      comentario: 'Duplicado del ticket AC-2026-1040 ya asignado a cuadrilla vial.',
      descripcion: 'Bache profundo en la curva de entrada a Tamburco.',
      diasAtras: 2.2,
      score: 76,
      fotos: [FOTO('photo-1515162816999-a0c47dc192f7')],
    }),
    crearDescartado({
      id: 1049,
      categoria: 'SEGURIDAD',
      severidad: 'MEDIA',
      sector: 'Las Américas',
      entidadDestino: 'SERENAZGO',
      motivo: 'Fuera de jurisdicción',
      actorTipo: 'USUARIO',
      actorNombre: 'Renzo Quispe Huamán',
      modo: 'FALLBACK',
      comentario: 'El hecho ocurrió en carretera interprovincial fuera del ámbito urbano.',
      descripcion: 'Vehículo estacionado bloqueando salida en ruta hacia Curahuasi.',
      diasAtras: 4.5,
      score: 48,
      fotos: [FOTO('photo-1449824913935-59a10b8d2000')],
    }),
    crearDescartado({
      id: 1045,
      categoria: 'SERVICIOS',
      severidad: 'BAJA',
      sector: 'Patibamba',
      entidadDestino: 'SERVICIOS_PUBLICOS',
      motivo: 'Evidencia insuficiente',
      actorTipo: 'IA',
      actorNombre: 'Respaldo determinista (FALLBACK)',
      modo: 'FALLBACK',
      comentario: 'No incluye referencia geográfica ni archivo adjunto verificable.',
      descripcion: 'Corte de agua.',
      diasAtras: 6.4,
      score: 16,
      fotos: [],
    }),
    crearDescartado({
      id: 1043,
      categoria: 'LIMPIEZA',
      severidad: 'BAJA',
      sector: 'Condebamba',
      entidadDestino: 'LIMPIEZA_PUBLICA',
      motivo: 'Incidencia ya subsanada antes de inspección',
      actorTipo: 'USUARIO',
      actorNombre: 'Lucía Ramos Cárdenas',
      modo: 'GEMINI',
      comentario: 'Personal de barrido confirmó que la vía ya estaba limpia al momento de verificar.',
      descripcion: 'Residuos de poda en berma de Av. Condebamba.',
      diasAtras: 11.0,
      score: 65,
      fotos: [FOTO('photo-1532996122724-e3c354a0b15b')],
    }),
  ];
}
