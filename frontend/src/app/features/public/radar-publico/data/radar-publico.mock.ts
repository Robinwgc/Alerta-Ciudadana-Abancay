import type { ReporteRadar } from '../models/radar-publico.models';

const HORA_MS = 60 * 60 * 1000;

const haceHoras = (horas: number): string =>
  new Date(Date.now() - horas * HORA_MS).toISOString();

const foto = (id: string, ancho = 900): string =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${ancho}&q=72`;

const FOTOS = {
  noche: foto('photo-1519501025264-65ba15a82390'),
  basura: foto('photo-1532996122724-e3c354a0b15b'),
  pista: foto('photo-1515162816999-a0c47dc192f7'),
  calle: foto('photo-1449824913935-59a10b8d2000'),
  obra: foto('photo-1541888946425-d81bb19240f5'),
  agua: foto('photo-1541544741938-0af808871cc0'),
  parque: foto('photo-1519331379826-f10be5486c6f'),
  poste: foto('photo-1519608487953-e999c86e7455'),
  mercado: foto('photo-1488459716781-31db52582fe9'),
  edificio: foto('photo-1486406146926-c627a92ad1ab')
} as const;

type DemoBase = Omit<ReporteRadar, 'imagenUrl' | 'publico' | 'notaAtencion'> &
  Partial<Pick<ReporteRadar, 'publico' | 'notaAtencion'>>;

function demo(datos: DemoBase): ReporteRadar {
  return {
    ...datos,
    publico: datos.publico ?? true,
    notaAtencion: datos.notaAtencion ?? null,
    imagenUrl: datos.evidencias.length ? datos.evidencias.join('|') : null
  };
}

/**
 * Datos de demostración con coordenadas reales aproximadas de Abancay.
 * Se usan solo cuando la API pública no responde o cuando FORZAR_DEMO está activo.
 */
export const REPORTES_RADAR_DEMO: readonly ReporteRadar[] = [
  demo({
    id: 1024,
    categoria: 'SEGURIDAD',
    severidad: 'ALTA',
    entidadDestino: 'SERENAZGO',
    ubicacion: 'Av. Díaz Bárcenas, Centro',
    descripcion:
      'Personas sospechosas merodeando cerca del colegio en horario nocturno. Vecinos piden patrullaje preventivo.',
    evidencias: [FOTOS.noche],
    canal: 'WHATSAPP',
    scoreVeracidad: 92,
    estado: 'PENDIENTE',
    creadoEn: haceHoras(2),
    actualizadoEn: null,
    resueltoEn: null,
    sector: 'Centro / Díaz Bárcenas',
    lat: -13.6345,
    lng: -72.8825
  }),
  demo({
    id: 1023,
    categoria: 'LIMPIEZA',
    severidad: 'MEDIA',
    entidadDestino: 'LIMPIEZA_PUBLICA',
    ubicacion: 'Jr. Arequipa, Centro',
    descripcion:
      'Acumulación de bolsas de basura en la esquina del mercado. El camión recolector no pasó en dos días.',
    evidencias: [FOTOS.basura, FOTOS.mercado],
    canal: 'WEB',
    scoreVeracidad: 84,
    estado: 'EN_REVISION',
    creadoEn: haceHoras(5),
    actualizadoEn: haceHoras(3),
    resueltoEn: null,
    sector: 'Centro / Díaz Bárcenas',
    lat: -13.6332,
    lng: -72.8808
  }),
  demo({
    id: 1022,
    categoria: 'VIALIDAD',
    severidad: 'ALTA',
    entidadDestino: 'MUNICIPALIDAD',
    ubicacion: 'Av. Garcilaso, Tamburco',
    descripcion:
      'Hueco profundo en la pista que ya dañó la llanta de dos vehículos. Necesita señalización urgente.',
    evidencias: [FOTOS.pista],
    canal: 'WEB',
    scoreVeracidad: 96,
    estado: 'DERIVADO',
    creadoEn: haceHoras(9),
    actualizadoEn: haceHoras(6),
    resueltoEn: null,
    sector: 'Tamburco',
    lat: -13.6222,
    lng: -72.869,
    notaAtencion:
      'La cuadrilla de Obras Públicas verificó el punto y programó el bacheo para el viernes. Mientras tanto se colocará señalización.'
  }),
  demo({
    id: 1021,
    categoria: 'SEGURIDAD',
    severidad: 'MEDIA',
    entidadDestino: 'SERENAZGO',
    ubicacion: 'Calle Los Nogales, Condebamba',
    descripcion:
      'Ruidos molestos y reuniones nocturnas que impiden descansar a las familias del barrio.',
    evidencias: [FOTOS.calle],
    canal: 'WHATSAPP',
    scoreVeracidad: 78,
    estado: 'RESUELTO',
    creadoEn: haceHoras(28),
    actualizadoEn: haceHoras(20),
    resueltoEn: haceHoras(20),
    sector: 'Condebamba',
    lat: -13.6401,
    lng: -72.8942,
    notaAtencion:
      'Serenazgo conversó con los responsables y coordinó con la junta vecinal. Se acordó respetar el horario de descanso.'
  }),
  demo({
    id: 1020,
    categoria: 'SERVICIOS',
    severidad: 'BAJA',
    entidadDestino: 'SERVICIOS_PUBLICOS',
    ubicacion: ' Jr. Los Álamos, Patibamba',
    descripcion:
      'Dos postes de alumbrado público están apagados y el pasaje queda completamente oscuro desde las 18:00.',
    evidencias: [FOTOS.poste],
    canal: 'WEB',
    scoreVeracidad: 88,
    estado: 'PENDIENTE',
    creadoEn: haceHoras(14),
    actualizadoEn: null,
    resueltoEn: null,
    sector: 'Patibamba',
    lat: -13.6427,
    lng: -72.8741
  }),
  demo({
    id: 1019,
    categoria: 'LIMPIEZA',
    severidad: 'MEDIA',
    entidadDestino: 'LIMPIEZA_PUBLICA',
    ubicacion: 'Av. Las Américas, Las Américas',
    descripcion:
      'Desmonte y escombros abandonados en la vereda. Los peatones tienen que bajar a la pista para pasar.',
    evidencias: [FOTOS.obra, FOTOS.basura],
    canal: 'WEB',
    scoreVeracidad: 90,
    estado: 'DERIVADO',
    creadoEn: haceHoras(31),
    actualizadoEn: haceHoras(22),
    resueltoEn: null,
    sector: 'Las Américas',
    lat: -13.6301,
    lng: -72.8882,
    notaAtencion: 'La unidad de Limpieza Pública coordinó el retiro del desmonte para el turno de la mañana.'
  }),
  demo({
    id: 1018,
    categoria: 'SEGURIDAD',
    severidad: 'ALTA',
    entidadDestino: 'PNP',
    ubicacion: 'Jr. Junín, Centro',
    descripcion:
      'Intento de robo a transeúntes reportado por comerciantes. Se solicita mayor presencia policial.',
    evidencias: [FOTOS.noche],
    canal: 'WHATSAPP',
    scoreVeracidad: 94,
    estado: 'RESUELTO',
    creadoEn: haceHoras(48),
    actualizadoEn: haceHoras(6),
    resueltoEn: haceHoras(6),
    sector: 'Centro / Díaz Bárcenas',
    lat: -13.6349,
    lng: -72.8819,
    notaAtencion:
      'La comisaría PNP incrementó el patrullaje en la zona y atendió la denuncia de los comerciantes afectados.'
  }),
  demo({
    id: 1017,
    categoria: 'OTRO',
    severidad: 'BAJA',
    entidadDestino: 'MUNICIPALIDAD',
    ubicacion: 'Parque San Martín, Tamburco',
    descripcion:
      'Los juegos infantiles del parque están deteriorados y tienen bordes metálicos expuestos.',
    evidencias: [FOTOS.parque],
    canal: 'WEB',
    scoreVeracidad: 72,
    estado: 'EN_REVISION',
    creadoEn: haceHoras(22),
    actualizadoEn: haceHoras(10),
    resueltoEn: null,
    sector: 'Tamburco',
    lat: -13.6208,
    lng: -72.8674
  }),
  demo({
    id: 1016,
    categoria: 'VIALIDAD',
    severidad: 'MEDIA',
    entidadDestino: 'MUNICIPALIDAD',
    ubicacion: 'Jr. Cusco, Condebamba',
    descripcion:
      'Vereda levantada por filtraciones de agua. Una persona mayor tropezó y cayó la semana pasada.',
    evidencias: [FOTOS.calle, FOTOS.agua],
    canal: 'WEB',
    scoreVeracidad: 86,
    estado: 'RESUELTO',
    creadoEn: haceHoras(72),
    actualizadoEn: haceHoras(30),
    resueltoEn: haceHoras(30),
    sector: 'Condebamba',
    lat: -13.6388,
    lng: -72.8928,
    notaAtencion:
      'Se reparó la vereda y se selló la filtración con apoyo de la empresa prestadora de agua. La zona quedó habilitada para el tránsito peatonal.'
  }),
  demo({
    id: 1015,
    categoria: 'LIMPIEZA',
    severidad: 'ALTA',
    entidadDestino: 'LIMPIEZA_PUBLICA',
    ubicacion: 'Camino a Patibamba, Patibamba',
    descripcion:
      'Punto crítico de arrojo de basura a la orilla del camino. Hay malos olores y presencia de roedores.',
    evidencias: [FOTOS.basura, FOTOS.calle],
    canal: 'WHATSAPP',
    scoreVeracidad: 91,
    estado: 'PENDIENTE',
    creadoEn: haceHoras(4),
    actualizadoEn: null,
    resueltoEn: null,
    sector: 'Patibamba',
    lat: -13.6439,
    lng: -72.8726
  }),
  demo({
    id: 1014,
    categoria: 'SERVICIOS',
    severidad: 'BAJA',
    entidadDestino: 'SERVICIOS_PUBLICOS',
    ubicacion: 'Av. Perú, Centro',
    descripcion:
      'Fuga de agua en la acera frente a la institución educativa. El chorro constante moja el paso peatonal.',
    evidencias: [FOTOS.agua],
    canal: 'WEB',
    scoreVeracidad: 82,
    estado: 'DERIVADO',
    creadoEn: haceHoras(36),
    actualizadoEn: haceHoras(28),
    resueltoEn: null,
    sector: 'Centro / Díaz Bárcenas',
    lat: -13.6356,
    lng: -72.8831,
    notaAtencion: 'El equipo técnico de Servicios Públicos inspeccionó la fuga y solicitó el corte programado para repararla.'
  }),
  demo({
    id: 1013,
    categoria: 'OTRO',
    severidad: 'BAJA',
    entidadDestino: 'MUNICIPALIDAD',
    ubicacion: 'Pasaje Los Sauces, Las Américas',
    descripcion:
      'Área verde descuidada con maleza alta. El espacio se usa como refugio de vectores y no recibe mantenimiento.',
    evidencias: [FOTOS.parque],
    canal: 'WEB',
    scoreVeracidad: 70,
    estado: 'RESUELTO',
    creadoEn: haceHoras(96),
    actualizadoEn: haceHoras(40),
    resueltoEn: haceHoras(40),
    sector: 'Las Américas',
    lat: -13.6288,
    lng: -72.8868,
    notaAtencion: 'El área verde fue despejada y sembrada con grass. Se coordinó con los vecinos un cronograma de riego.'
  }),
  demo({
    id: 1012,
    categoria: 'LIMPIEZA',
    severidad: 'MEDIA',
    entidadDestino: 'LIMPIEZA_PUBLICA',
    ubicacion: 'Mercado de Tamburco, Tamburco',
    descripcion:
      'Contenedores desbordados y residuos alrededor del mercado. La situación empeora durante los fines de semana.',
    evidencias: [FOTOS.mercado, FOTOS.basura],
    canal: 'WHATSAPP',
    scoreVeracidad: 87,
    estado: 'RESUELTO',
    creadoEn: haceHoras(60),
    actualizadoEn: haceHoras(24),
    resueltoEn: haceHoras(24),
    sector: 'Tamburco',
    lat: -13.6211,
    lng: -72.8696,
    notaAtencion:
      'Se incrementó la frecuencia de recolección y se colocaron dos contenedores adicionales en el ingreso del mercado.'
  }),
  demo({
    id: 1011,
    categoria: 'VIALIDAD',
    severidad: 'ALTA',
    entidadDestino: 'MUNICIPALIDAD',
    ubicacion: 'Crucero Av. Zapata, Centro',
    descripcion:
      'Semáforo intermitente fuera de servicio. Conductores y peatones cruzan sin coordinación en una intersección concurrida.',
    evidencias: [FOTOS.pista],
    canal: 'WEB',
    scoreVeracidad: 93,
    estado: 'EN_REVISION',
    creadoEn: haceHoras(12),
    actualizadoEn: haceHoras(8),
    resueltoEn: null,
    sector: 'Centro / Díaz Bárcenas',
    lat: -13.6362,
    lng: -72.8799
  }),
  demo({
    id: 1010,
    categoria: 'SERVICIOS',
    severidad: 'MEDIA',
    entidadDestino: 'SERVICIOS_PUBLICOS',
    ubicacion: 'Calle Las Begonias, Patibamba',
    descripcion:
      'Cable de alumbrado público caído sobre el muro de una vivienda. Los vecinos temen un cortocircuito.',
    evidencias: [FOTOS.poste, FOTOS.calle],
    canal: 'WHATSAPP',
    scoreVeracidad: 89,
    estado: 'RESUELTO',
    creadoEn: haceHoras(80),
    actualizadoEn: haceHoras(36),
    resueltoEn: haceHoras(36),
    sector: 'Patibamba',
    lat: -13.6417,
    lng: -72.8753,
    notaAtencion:
      'El cable fue asegurado y el poste recibió mantenimiento preventivo. La cuadrilla verificó que no hubiera riesgo eléctrico.'
  }),
  demo({
    id: 1009,
    categoria: 'SEGURIDAD',
    severidad: 'MEDIA',
    entidadDestino: 'PNP',
    ubicacion: 'Parque Las Américas, Las Américas',
    descripcion:
      'Grupos de jóvenes consumiendo alcohol en el parque por las noches. Los vecinos solicitan control y cámaras.',
    evidencias: [FOTOS.calle],
    canal: 'WEB',
    scoreVeracidad: 76,
    estado: 'PENDIENTE',
    creadoEn: haceHoras(7),
    actualizadoEn: null,
    resueltoEn: null,
    sector: 'Las Américas',
    lat: -13.6307,
    lng: -72.8891
  })
];
