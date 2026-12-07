import type {
  EstadoConsola,
  OperadorConsola,
  ReporteBandeja,
  SeveridadConsola,
} from '../models/consola.models';

const HORA_MS = 60 * 60 * 1000;
const ANIO_ACTUAL = new Date().getFullYear();
const AHORA = Date.now();

export interface CredencialMock {
  usuario: string;
  password: string;
  operador: OperadorConsola;
}

export const OPERADORES_MOCK: readonly OperadorConsola[] = [
  {
    id: 1,
    nombre: 'Lucía Ramos Cárdenas',
    email: 'admin@alertaabancay.pe',
    rol: 'SUPER_ADMIN',
    entidadAsignada: 'MUNICIPALIDAD',
  },
  {
    id: 2,
    nombre: 'Renzo Quispe Huamán',
    email: 'operador@alertaabancay.pe',
    rol: 'OPERADOR_ENTIDAD',
    entidadAsignada: 'MUNICIPALIDAD',
  },
];

export const CREDENCIALES_MOCK: readonly CredencialMock[] = [
  {
    usuario: 'admin@alertaabancay.pe',
    password: 'Admin2026!',
    operador: OPERADORES_MOCK[0],
  },
  {
    usuario: 'operador@alertaabancay.pe',
    password: 'Operador2026!',
    operador: OPERADORES_MOCK[1],
  },
];

const COORDENADAS: Record<string, { lat: number; lng: number }> = {
  'Centro / Díaz Bárcenas': { lat: -13.6339, lng: -72.8814 },
  Tamburco: { lat: -13.6215, lng: -72.8685 },
  Condebamba: { lat: -13.6395, lng: -72.8935 },
  Patibamba: { lat: -13.6425, lng: -72.8735 },
  'Las Américas': { lat: -13.6295, lng: -72.8862 },
};

const FOTO = (id: string): string =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=76`;

const FOTOS = {
  noche: FOTO('photo-1519501025264-65ba15a82390'),
  basura: FOTO('photo-1532996122724-e3c354a0b15b'),
  pista: FOTO('photo-1515162816999-a0c47dc192f7'),
  calle: FOTO('photo-1449824913935-59a10b8d2000'),
  obra: FOTO('photo-1541888946425-d81bb19240f5'),
  agua: FOTO('photo-1541544741938-0af808871cc0'),
  parque: FOTO('photo-1519331379826-f10be5486c6f'),
  poste: FOTO('photo-1519608487953-e999c86e7455'),
  mercado: FOTO('photo-1488459716781-31db52582fe9'),
  edificio: FOTO('photo-1486406146926-c627a92ad1ab'),
} as const;

interface DatosReporte {
  id: number;
  categoria: string;
  severidad: SeveridadConsola;
  entidadDestino: string;
  sector: string;
  descripcion: string;
  estado: EstadoConsola;
  horas: number;
  horasActualizacion?: number;
  score: number;
  clasificacion: string;
  fotos: readonly string[];
  nota?: string;
  canal?: 'WEB' | 'WHATSAPP';
}

function reporte(datos: DatosReporte): ReporteBandeja {
  const coordenada = COORDENADAS[datos.sector] ?? COORDENADAS['Centro / Díaz Bárcenas'];
  const creado = new Date(AHORA - datos.horas * HORA_MS);
  const actualizado = new Date(
    AHORA - (datos.horasActualizacion ?? Math.max(0.5, datos.horas - 2)) * HORA_MS,
  );

  return {
    id: datos.id,
    codigo: `AC-${ANIO_ACTUAL}-${String(datos.id).padStart(4, '0')}`,
    categoria: datos.categoria,
    descripcion: datos.descripcion,
    sector: datos.sector,
    entidadDestino: datos.entidadDestino,
    estado: datos.estado,
    severidad: datos.severidad,
    creadoEn: creado.toISOString(),
    actualizadoEn: actualizado.toISOString(),
    lat: coordenada.lat + (datos.id % 7) * 0.00035,
    lng: coordenada.lng + (datos.id % 5) * 0.00032,
    evidencias: [...datos.fotos],
    scoreVeracidad: datos.score,
    clasificacionIa: datos.clasificacion,
    canal: datos.canal ?? (datos.id % 3 === 0 ? 'WHATSAPP' : 'WEB'),
    notaAtencion: datos.nota ?? null,
    publico: datos.id % 9 !== 0,
  };
}

const REPORTES_BASE: readonly ReporteBandeja[] = [
  reporte({
    id: 1042,
    categoria: 'SEGURIDAD',
    severidad: 'ALTA',
    entidadDestino: 'SERENAZGO',
    sector: 'Centro / Díaz Bárcenas',
    descripcion:
      'Grupo de personas consume alcohol en la vereda frente al mercado y obstruye el paso peatonal. La situación se repite desde las 21:00 y genera discusiones entre vecinos.',
    estado: 'PENDIENTE',
    horas: 0.6,
    score: 92,
    clasificacion: 'Seguridad ciudadana · espacio público',
    fotos: [FOTOS.noche, FOTOS.calle, FOTOS.mercado],
  }),
  reporte({
    id: 1041,
    categoria: 'LIMPIEZA',
    severidad: 'MEDIA',
    entidadDestino: 'LIMPIEZA_PUBLICA',
    sector: 'Condebamba',
    descripcion:
      'Acumulación de bolsas de basura junto al muro de la institución educativa. Hay presencia de moscas y olores fuertes; los vecinos piden el recojo antes del fin de semana.',
    estado: 'PENDIENTE',
    horas: 1.2,
    score: 88,
    clasificacion: 'Residuos sólidos · punto crítico',
    fotos: [FOTOS.basura, FOTOS.calle],
  }),
  reporte({
    id: 1040,
    categoria: 'VIALIDAD',
    severidad: 'ALTA',
    entidadDestino: 'MUNICIPALIDAD',
    sector: 'Tamburco',
    descripcion:
      'Pista con hueco profundo en la curva de ingreso. Los vehículos frenan de golpe y ya se registró un choque menor contra el sardinel. Requiere señalización inmediata.',
    estado: 'PENDIENTE',
    horas: 2.1,
    score: 81,
    clasificacion: 'Infraestructura vial · riesgo moderado',
    fotos: [FOTOS.pista, FOTOS.obra],
  }),
  reporte({
    id: 1039,
    categoria: 'SERVICIOS',
    severidad: 'MEDIA',
    entidadDestino: 'SERVICIOS_PUBLICOS',
    sector: 'Patibamba',
    descripcion:
      'Fuga de agua en la esquina de la segunda cuadra. El chorro constante moja la vereda y podría deteriorar el muro de contención de la vivienda contigua.',
    estado: 'PENDIENTE',
    horas: 3.4,
    score: 67,
    clasificacion: 'Servicios básicos · agua potable',
    fotos: [FOTOS.agua, FOTOS.calle],
  }),
  reporte({
    id: 1038,
    categoria: 'SEGURIDAD',
    severidad: 'MEDIA',
    entidadDestino: 'SERENAZGO',
    sector: 'Las Américas',
    descripcion:
      'Poste de alumbrado apagado en una zona usada como ruta peatonal nocturna. Vecinos reportan intentos de robo en los últimos días.',
    estado: 'PENDIENTE',
    horas: 5.2,
    score: 73,
    clasificacion: 'Seguridad ciudadana · iluminación',
    fotos: [FOTOS.poste, FOTOS.noche],
  }),
  reporte({
    id: 1037,
    categoria: 'LIMPIEZA',
    severidad: 'BAJA',
    entidadDestino: 'LIMPIEZA_PUBLICA',
    sector: 'Centro / Díaz Bárcenas',
    descripcion:
      'Punto de acopio informal de cartones y plásticos sobre la calzada. No bloquea el tránsito, pero se dispersa con el viento.',
    estado: 'PENDIENTE',
    horas: 7,
    score: 61,
    clasificacion: 'Residuos sólidos · reciclaje informal',
    fotos: [FOTOS.basura],
  }),
  reporte({
    id: 1036,
    categoria: 'VIALIDAD',
    severidad: 'ALTA',
    entidadDestino: 'MUNICIPALIDAD',
    sector: 'Condebamba',
    descripcion:
      'Semáforo del cruce principal no funciona desde ayer. Peatones y mototaxis cruzan sin señal y se generan conflictos en hora punta.',
    estado: 'PENDIENTE',
    horas: 8.5,
    score: 86,
    clasificacion: 'Infraestructura vial · señalización',
    fotos: [FOTOS.calle, FOTOS.pista],
  }),
  reporte({
    id: 1035,
    categoria: 'SERVICIOS',
    severidad: 'BAJA',
    entidadDestino: 'SERVICIOS_PUBLICOS',
    sector: 'Tamburco',
    descripcion:
      'Drenaje pluvial tapado por hojas y piedras. En las últimas lluvias el agua llegó hasta la puerta de dos viviendas.',
    estado: 'PENDIENTE',
    horas: 11,
    score: 54,
    clasificacion: 'Servicios públicos · drenaje',
    fotos: [FOTOS.calle, FOTOS.agua],
  }),
  reporte({
    id: 1034,
    categoria: 'SEGURIDAD',
    severidad: 'ALTA',
    entidadDestino: 'SERENAZGO',
    sector: 'Patibamba',
    descripcion:
      'Motociclista sin placa realiza maniobras peligrosas cerca del parque. Los vecinos indican que el ruido se prolonga hasta la madrugada.',
    estado: 'DERIVADO',
    horas: 9,
    horasActualizacion: 2,
    score: 79,
    clasificacion: 'Seguridad ciudadana · tránsito riesgoso',
    fotos: [FOTOS.calle, FOTOS.noche],
    nota: 'Derivado a Serenazgo para patrullaje en la zona.',
  }),
  reporte({
    id: 1033,
    categoria: 'LIMPIEZA',
    severidad: 'MEDIA',
    entidadDestino: 'LIMPIEZA_PUBLICA',
    sector: 'Las Américas',
    descripcion:
      'Contenedor municipal rebosante desde hace tres días. La basura está siendo arrastrada hacia la berma central.',
    estado: 'DERIVADO',
    horas: 12,
    horasActualizacion: 4,
    score: 90,
    clasificacion: 'Residuos sólidos · contenedor saturado',
    fotos: [FOTOS.basura, FOTOS.parque],
    nota: 'Se coordinó con el equipo de barrido para el recojo.',
  }),
  reporte({
    id: 1032,
    categoria: 'VIALIDAD',
    severidad: 'MEDIA',
    entidadDestino: 'MUNICIPALIDAD',
    sector: 'Centro / Díaz Bárcenas',
    descripcion:
      'Vereda levantada por raíces de árbol antiguo. Una persona adulta mayor tropezó y requiere evaluación del nivel del piso.',
    estado: 'DERIVADO',
    horas: 15,
    horasActualizacion: 6,
    score: 83,
    clasificacion: 'Accesibilidad urbana · vereda',
    fotos: [FOTOS.calle, FOTOS.parque],
    nota: 'Inspección solicitada a Obras Públicas.',
  }),
  reporte({
    id: 1031,
    categoria: 'SERVICIOS',
    severidad: 'ALTA',
    entidadDestino: 'SERVICIOS_PUBLICOS',
    sector: 'Condebamba',
    descripcion:
      'Cable de alumbrado colgando a la altura de la cabeza sobre la vereda. Se encuentra visiblemente pelado y produce chispas intermitentes.',
    estado: 'DERIVADO',
    horas: 18,
    horasActualizacion: 7,
    score: 96,
    clasificacion: 'Riesgo eléctrico · alumbrado público',
    fotos: [FOTOS.poste, FOTOS.noche],
    nota: 'Derivado con prioridad alta a Servicios Públicos.',
  }),
  reporte({
    id: 1030,
    categoria: 'LIMPIEZA',
    severidad: 'BAJA',
    entidadDestino: 'LIMPIEZA_PUBLICA',
    sector: 'Patibamba',
    descripcion:
      'Pintas con residuos de obra en el frontis de la losa deportiva. Se solicita limpieza y una campaña de cuidado del espacio.',
    estado: 'DERIVADO',
    horas: 22,
    horasActualizacion: 9,
    score: 58,
    clasificacion: 'Espacio público · limpieza',
    fotos: [FOTOS.parque, FOTOS.basura],
    nota: 'Programado para la jornada de limpieza del sábado.',
  }),
  reporte({
    id: 1029,
    categoria: 'SEGURIDAD',
    severidad: 'MEDIA',
    entidadDestino: 'SERENAZGO',
    sector: 'Tamburco',
    descripcion:
      'Grupo de transeúntes duerme en el atrio de la capilla y deja residuos. Se requiere abordaje social y control preventivo.',
    estado: 'DERIVADO',
    horas: 26,
    horasActualizacion: 11,
    score: 64,
    clasificacion: 'Convivencia ciudadana · espacio público',
    fotos: [FOTOS.noche, FOTOS.mercado],
    nota: 'Coordinado con la oficina de desarrollo social.',
  }),
  reporte({
    id: 1028,
    categoria: 'VIALIDAD',
    severidad: 'ALTA',
    entidadDestino: 'MUNICIPALIDAD',
    sector: 'Las Américas',
    descripcion:
      'Muro de contención con grieta visible después de las lluvias. Hay viviendas en la parte baja y los vecinos temen un deslizamiento.',
    estado: 'EN_REVISION',
    horas: 30,
    horasActualizacion: 3,
    score: 71,
    clasificacion: 'Gestión de riesgo · infraestructura',
    fotos: [FOTOS.obra, FOTOS.calle],
    nota: 'En revisión por Defensa Civil y Obras Públicas.',
  }),
  reporte({
    id: 1027,
    categoria: 'SERVICIOS',
    severidad: 'MEDIA',
    entidadDestino: 'SERVICIOS_PUBLICOS',
    sector: 'Centro / Díaz Bárcenas',
    descripcion:
      'Medidor de agua comunitario presenta fuga y presión irregular. Los vecinos de la cuadra llevan dos días sin servicio continuo.',
    estado: 'EN_REVISION',
    horas: 34,
    horasActualizacion: 8,
    score: 76,
    clasificacion: 'Servicios básicos · agua potable',
    fotos: [FOTOS.agua],
    nota: 'Se solicitó el informe técnico de la concesionaria.',
  }),
  reporte({
    id: 1026,
    categoria: 'LIMPIEZA',
    severidad: 'MEDIA',
    entidadDestino: 'LIMPIEZA_PUBLICA',
    sector: 'Condebamba',
    descripcion:
      'Quema de residuos en un lote vacío. El humo afecta a las viviendas cercanas y a un centro de salud infantil.',
    estado: 'EN_REVISION',
    horas: 38,
    horasActualizacion: 14,
    score: 87,
    clasificacion: 'Calidad ambiental · residuos',
    fotos: [FOTOS.basura, FOTOS.edificio],
    nota: 'Verificando el punto exacto con la junta vecinal.',
  }),
  reporte({
    id: 1025,
    categoria: 'SEGURIDAD',
    severidad: 'BAJA',
    entidadDestino: 'SERENAZGO',
    sector: 'Patibamba',
    descripcion:
      'Ruidos molestos de un local comercial después del horario permitido. La actividad se repite los fines de semana.',
    estado: 'EN_REVISION',
    horas: 44,
    horasActualizacion: 16,
    score: 52,
    clasificacion: 'Convivencia ciudadana · ruido',
    fotos: [FOTOS.noche],
    nota: 'En revisión de licencias y horario de atención.',
  }),
  reporte({
    id: 1024,
    categoria: 'VIALIDAD',
    severidad: 'MEDIA',
    entidadDestino: 'MUNICIPALIDAD',
    sector: 'Tamburco',
    descripcion:
      'Señal de tránsito caída sobre la berma. Los escolares cruzan por un paso que ya no es visible para los conductores.',
    estado: 'EN_REVISION',
    horas: 50,
    horasActualizacion: 18,
    score: 68,
    clasificacion: 'Infraestructura vial · señalización',
    fotos: [FOTOS.pista, FOTOS.calle],
    nota: 'Pendiente la confirmación de la cuadrilla de señalización.',
  }),
  reporte({
    id: 1023,
    categoria: 'LIMPIEZA',
    severidad: 'ALTA',
    entidadDestino: 'LIMPIEZA_PUBLICA',
    sector: 'Centro / Díaz Bárcenas',
    descripcion:
      'Desmonte y escombros ocupan media calzada en una vía de doble sentido. Los vehículos invaden el carril contrario para pasar.',
    estado: 'RESUELTO',
    horas: 70,
    horasActualizacion: 5,
    score: 94,
    clasificacion: 'Residuos de construcción · vía pública',
    fotos: [FOTOS.obra, FOTOS.calle],
    nota: 'Retirado el desmonte y señalizado el tramo. Vecinos confirmaron la limpieza.',
  }),
  reporte({
    id: 1022,
    categoria: 'SERVICIOS',
    severidad: 'MEDIA',
    entidadDestino: 'SERVICIOS_PUBLICOS',
    sector: 'Las Américas',
    descripcion:
      'Luminaria parpadeante frente a la institución educativa. Genera molestias visuales y deja tramos oscuros al salir de clases.',
    estado: 'RESUELTO',
    horas: 78,
    horasActualizacion: 12,
    score: 82,
    clasificacion: 'Alumbrado público · luminaria',
    fotos: [FOTOS.poste, FOTOS.noche],
    nota: 'Luminaria reemplazada y verificada en campo.',
  }),
  reporte({
    id: 1021,
    categoria: 'SEGURIDAD',
    severidad: 'MEDIA',
    entidadDestino: 'SERENAZGO',
    sector: 'Condebamba',
    descripcion:
      'Pandillaje juvenil se reúne en la esquina del parque por las tardes. No se reportaron agresiones, pero los vecinos evitan la zona.',
    estado: 'RESUELTO',
    horas: 90,
    horasActualizacion: 20,
    score: 63,
    clasificacion: 'Seguridad ciudadana · prevención',
    fotos: [FOTOS.parque, FOTOS.calle],
    nota: 'Se implementó patrullaje preventivo y taller con jóvenes de la zona.',
  }),
  reporte({
    id: 1020,
    categoria: 'VIALIDAD',
    severidad: 'BAJA',
    entidadDestino: 'MUNICIPALIDAD',
    sector: 'Patibamba',
    descripcion:
      'Bache pequeño en la entrada del pasaje. Se llena de agua y genera salpicaduras al paso de vehículos.',
    estado: 'RESUELTO',
    horas: 110,
    horasActualizacion: 24,
    score: 57,
    clasificacion: 'Infraestructura vial · bache',
    fotos: [FOTOS.pista],
    nota: 'Bache rellenado y compactado. Se programó inspección final.',
  }),
  reporte({
    id: 1019,
    categoria: 'SERVICIOS',
    severidad: 'BAJA',
    entidadDestino: 'SERVICIOS_PUBLICOS',
    sector: 'Tamburco',
    descripcion:
      'Tapa de buzón de desagüe suelta en la vereda. Genera ruido al pisarla y representa riesgo de caída.',
    estado: 'RESUELTO',
    horas: 130,
    horasActualizacion: 30,
    score: 49,
    clasificacion: 'Servicios públicos · saneamiento',
    fotos: [FOTOS.calle, FOTOS.agua],
    nota: 'Tapa asegurada con marco nuevo y prueba de carga.',
  }),
];

export function crearReportesMock(): ReporteBandeja[] {
  return REPORTES_BASE.map((item) => ({
    ...item,
    evidencias: [...item.evidencias],
  }));
}

export function crearReporteNuevoMock(id = 1043): ReporteBandeja {
  return reporte({
    id,
    categoria: 'VIALIDAD',
    severidad: 'ALTA',
    entidadDestino: 'MUNICIPALIDAD',
    sector: 'Centro / Díaz Bárcenas',
    descripcion:
      'Nuevo reporte ciudadano: rejilla de desagüe sin tapa en el cruce peatonal. Varias personas cruzan a diario y el hueco queda oculto con el agua de lluvia.',
    estado: 'PENDIENTE',
    horas: 0.05,
    score: 74,
    clasificacion: 'Infraestructura vial · riesgo peatonal',
    fotos: [FOTOS.calle, FOTOS.pista],
  });
}

/** Coordenadas usadas por el mapa del modal cuando el reporte no las trae. */
export function coordenadaDeSector(sector: string): { lat: number; lng: number } {
  return COORDENADAS[sector] ?? COORDENADAS['Centro / Díaz Bárcenas'];
}
