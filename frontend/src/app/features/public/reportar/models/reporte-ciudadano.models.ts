import type { LucideIconData } from 'lucide-angular';
import type { DefinicionSemantica } from '../../../../shared/constants/report.constants';

/** Categorías que puede elegir la ciudadanía en el wizard. */
export type CategoriaCiudadana = 'SEGURIDAD' | 'LIMPIEZA' | 'VIALIDAD' | 'SERVICIOS' | 'OTRO';

export interface OpcionSector {
  valor: string;
  etiqueta: string;
}

export interface DefinicionCategoria {
  clave: CategoriaCiudadana;
  etiqueta: string;
  descripcion: string;
  icono: LucideIconData;
  tono: DefinicionSemantica['tono'];
  ejemplo: string;
}

export type EstadoEvidencia = 'optimizando' | 'lista' | 'subiendo' | 'enviada' | 'error';

export interface EvidenciaCiudadana {
  id: string;
  archivo: File;
  nombre: string;
  preview: string;
  tamanoOriginal: number;
  tamanoOptimizado: number;
  progreso: number;
  estado: EstadoEvidencia;
  error?: string;
}

export interface BorradorReporteCiudadano {
  version: 1;
  actualizadoEn: string;
  paso: number;
  categoria: CategoriaCiudadana | null;
  descripcion: string;
  nombre: string;
  telefono: string;
  lat: number | null;
  lng: number | null;
  sector: string;
  referencia: string;
}

export interface ReporteCiudadanoPayload {
  categoria: CategoriaCiudadana;
  descripcion: string;
  lat: number;
  lng: number;
  sector: string;
  referencia?: string;
  nombre?: string;
  telefono?: string;
  imagenes: readonly File[];
}

export interface ReporteCiudadanoCreado {
  id: number;
  codigo: string;
  categoria: string;
  estado: string;
  entidadDestino: string;
  creadoEn: string;
}

export interface ProgresoEnvio {
  porcentaje: number;
  detalle: string;
  indiceImagen?: number;
}

export interface ErroresPaso1 {
  categoria: string | null;
  descripcion: string | null;
  telefono: string | null;
}

export interface ErroresPaso2 {
  ubicacion: string | null;
  sector: string | null;
}
