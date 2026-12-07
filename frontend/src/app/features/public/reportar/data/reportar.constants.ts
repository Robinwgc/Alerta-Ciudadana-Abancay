import { Camera, ClipboardCheck, MapPin, MessageSquare, ShieldAlert } from 'lucide-angular';
import type { LucideIconData } from 'lucide-angular';
import {
  CATEGORIAS_REPORTE,
  type DefinicionSemantica,
} from '../../../../shared/constants/report.constants';
import type { CategoriaCiudadana, DefinicionCategoria } from '../models/reporte-ciudadano.models';

const EJEMPLOS: Record<CategoriaCiudadana, string> = {
  SEGURIDAD: 'Peleas, robos, consumo de alcohol en la calle…',
  LIMPIEZA: 'Basura acumulada, desmonte, malos olores…',
  VIALIDAD: 'Huecos, veredas rotas, semáforos o señalización…',
  SERVICIOS: 'Postes sin luz, fugas de agua, desagüe…',
  OTRO: 'Cualquier otra situación que afecte al barrio.',
};

const CLAVES: readonly CategoriaCiudadana[] = [
  'SEGURIDAD',
  'LIMPIEZA',
  'VIALIDAD',
  'SERVICIOS',
  'OTRO',
];

export const CATEGORIAS_CIUDADANAS: readonly DefinicionCategoria[] = CLAVES.map((clave) => {
  const definicion: DefinicionSemantica = CATEGORIAS_REPORTE[clave];
  return {
    clave,
    etiqueta: definicion.etiqueta,
    descripcion: definicion.descripcion,
    icono: definicion.icono,
    tono: definicion.tono,
    ejemplo: EJEMPLOS[clave],
  };
});

export interface PasoWizard {
  indice: number;
  titulo: string;
  corto: string;
  descripcion: string;
  icono: LucideIconData;
}

export const PASOS_WIZARD: readonly PasoWizard[] = [
  {
    indice: 0,
    titulo: '¿Qué pasó?',
    corto: 'Qué pasó',
    descripcion: 'Categoría y detalles',
    icono: MessageSquare,
  },
  {
    indice: 1,
    titulo: '¿Dónde?',
    corto: 'Dónde',
    descripcion: 'El punto en el mapa',
    icono: MapPin,
  },
  {
    indice: 2,
    titulo: 'Evidencias',
    corto: 'Evidencias',
    descripcion: 'Fotos que ayudan',
    icono: Camera,
  },
  {
    indice: 3,
    titulo: 'Revisar y enviar',
    corto: 'Revisar',
    descripcion: 'Todo listo para enviar',
    icono: ClipboardCheck,
  },
];

export const MAX_DESCRIPCION = 500;
export const MIN_DESCRIPCION = 20;
export const MAX_REFERENCIA = 160;
export const MAX_IMAGENES = 5;
export const MAX_BYTES_IMAGEN = 5 * 1024 * 1024;

export const AVISO_EMERGENCIA = {
  titulo: '¿Hay peligro ahora?',
  texto:
    'Este formulario no reemplaza una emergencia. Si hay riesgo para alguien, llama al 105 (PNP).',
  telefono: '105',
  icono: ShieldAlert,
} as const;

export const CLAVE_BORRADOR = 'alerta_abancay_borrador_reporte_v1';
