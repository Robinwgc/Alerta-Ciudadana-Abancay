import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpEventType, type HttpEvent, type HttpResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { filter, tap } from 'rxjs/operators';
import { API_URL } from '../../../../core/api-url';
import type { ReporteDetalle } from '../../../../models/alerta.models';
import type {
  ProgresoEnvio,
  ReporteCiudadanoCreado,
  ReporteCiudadanoPayload,
} from '../models/reporte-ciudadano.models';

/**
 * PUNTO DE CONEXIÓN CON EL BACKEND
 * -------------------------------------------------------------------------
 * 1. Mientras el backend no esté disponible o el contrato multipart no esté
 *    confirmado, deja USAR_MOCK en true. El wizard funciona completo y simula
 *    el envío con un código de seguimiento.
 * 2. Cuando el backend exponga la creación multipart, cambia USAR_MOCK a false
 *    y USAR_CONTRATO_ACTUAL a false. El servicio enviará:
 *
 *      POST {API_URL}/reportes
 *      Content-Type: multipart/form-data
 *      campos: categoria, descripcion, latitud, longitud, sector,
 *              referencia, nombre, telefono, canal=WEB
 *      archivos: imagenes (repetido por cada foto)
 *
 * 3. Si el backend conserva el contrato actual (JSON + /reportes/evidencia),
 *    deja USAR_CONTRATO_ACTUAL en true. El servicio sube cada foto al endpoint
 *    de evidencias y luego crea el reporte con el JSON existente.
 *
 * Para probar el estado de error en modo demo, abre /reportar?demoFallo=1:
 * el primer envío falla y el botón "Reintentar" funciona en el segundo intento.
 */
const USAR_MOCK = false;
const USAR_CONTRATO_ACTUAL = true;

type EventoSubida = HttpEvent<{ url: string }>;

@Injectable({ providedIn: 'root' })
export class ReporteCiudadanoService {
  private readonly http = inject(HttpClient);
  private falloDemoConsumido = false;

  readonly modoDemo = USAR_MOCK;

  async crearReporte(
    payload: ReporteCiudadanoPayload,
    onProgress?: (progreso: ProgresoEnvio) => void,
  ): Promise<ReporteCiudadanoCreado> {
    if (USAR_MOCK) {
      return this.crearReporteDemo(payload, onProgress);
    }

    return USAR_CONTRATO_ACTUAL
      ? this.crearConContratoActual(payload, onProgress)
      : this.crearConMultipart(payload, onProgress);
  }

  private async crearReporteDemo(
    payload: ReporteCiudadanoPayload,
    onProgress?: (progreso: ProgresoEnvio) => void,
  ): Promise<ReporteCiudadanoCreado> {
    const totalPasos = Math.max(1, payload.imagenes.length + 1);
    let completados = 0;

    for (let indice = 0; indice < payload.imagenes.length; indice++) {
      for (const avance of [25, 60, 100]) {
        await esperar(110);
        onProgress?.({
          porcentaje: Math.round(((completados + avance / 100) / totalPasos) * 90),
          detalle: `Subiendo foto ${indice + 1} de ${payload.imagenes.length}…`,
          indiceImagen: indice,
        });
      }
      completados++;
    }

    await esperar(220);
    onProgress?.({ porcentaje: 94, detalle: 'Registrando tu reporte…' });
    await esperar(260);

    if (this.debeFallarDemo()) {
      throw new Error('Fallo de demostración');
    }

    onProgress?.({ porcentaje: 100, detalle: '¡Reporte registrado!' });

    const id = 1000 + Math.floor(Math.random() * 9000);
    const creadoEn = new Date().toISOString();

    return {
      id,
      codigo: this.crearCodigo(id, creadoEn),
      categoria: payload.categoria,
      estado: 'PENDIENTE',
      entidadDestino: this.entidadParaCategoria(payload.categoria),
      creadoEn,
    };
  }

  private async crearConContratoActual(
    payload: ReporteCiudadanoPayload,
    onProgress?: (progreso: ProgresoEnvio) => void,
  ): Promise<ReporteCiudadanoCreado> {
    const urls: string[] = [];
    const total = Math.max(1, payload.imagenes.length + 1);

    for (let indice = 0; indice < payload.imagenes.length; indice++) {
      const archivo = payload.imagenes[indice];
      const formData = new FormData();
      formData.append('archivo', archivo, archivo.name);

      const respuesta = await firstValueFrom(
        this.http
          .post<{ url: string }>(`${API_URL}/reportes/evidencia`, formData, {
            reportProgress: true,
            observe: 'events' as const,
          })
          .pipe(
            tap((evento: EventoSubida) => {
              if (evento.type === HttpEventType.UploadProgress && evento.total) {
                const avance = Math.round((evento.loaded / evento.total) * 100);
                onProgress?.({
                  porcentaje: Math.round(((indice + avance / 100) / total) * 90),
                  detalle: `Subiendo foto ${indice + 1} de ${payload.imagenes.length}…`,
                  indiceImagen: indice,
                });
              }
            }),
            filter(
              (evento: EventoSubida): evento is HttpResponse<{ url: string }> =>
                evento.type === HttpEventType.Response,
            ),
          ),
      );

      if (respuesta.body?.url) {
        urls.push(respuesta.body.url);
      }
    }

    onProgress?.({ porcentaje: 95, detalle: 'Registrando tu reporte…' });

    const ubicacion = [payload.sector, payload.referencia, `${payload.lat}, ${payload.lng}`]
      .filter(Boolean)
      .join(' · ');

    const creado = await firstValueFrom(
      this.http.post<ReporteDetalle>(`${API_URL}/reportes`, {
        descripcion: payload.descripcion,
        ubicacion,
        imagenUrl: urls.length ? urls.join('|') : undefined,
        canal: 'WEB',
        origenContacto: payload.telefono || undefined,
      }),
    );

    onProgress?.({ porcentaje: 100, detalle: '¡Reporte registrado!' });
    return this.mapear(creado);
  }

  private async crearConMultipart(
    payload: ReporteCiudadanoPayload,
    onProgress?: (progreso: ProgresoEnvio) => void,
  ): Promise<ReporteCiudadanoCreado> {
    const formData = new FormData();
    formData.append('categoria', payload.categoria);
    formData.append('descripcion', payload.descripcion);
    formData.append('latitud', String(payload.lat));
    formData.append('longitud', String(payload.lng));
    formData.append('sector', payload.sector);
    formData.append('canal', 'WEB');

    if (payload.referencia) formData.append('referencia', payload.referencia);
    if (payload.nombre) formData.append('nombre', payload.nombre);
    if (payload.telefono) formData.append('telefono', payload.telefono);

    for (const archivo of payload.imagenes) {
      formData.append('imagenes', archivo, archivo.name);
    }

    const respuesta = await firstValueFrom(
      this.http
        .post<ReporteDetalle>(`${API_URL}/reportes`, formData, {
          reportProgress: true,
          observe: 'events' as const,
        })
        .pipe(
          tap((evento) => {
            if (evento.type === HttpEventType.UploadProgress && evento.total) {
              onProgress?.({
                porcentaje: Math.round((evento.loaded / evento.total) * 95),
                detalle: 'Subiendo tu reporte y las fotos…',
              });
            }
          }),
          filter(
            (evento): evento is HttpResponse<ReporteDetalle> =>
              evento.type === HttpEventType.Response,
          ),
        ),
    );

    if (!respuesta.body) {
      throw new Error('El servidor no devolvió el reporte creado');
    }

    onProgress?.({ porcentaje: 100, detalle: '¡Reporte registrado!' });
    return this.mapear(respuesta.body);
  }

  private mapear(reporte: ReporteDetalle): ReporteCiudadanoCreado {
    const fecha = new Date(reporte.creadoEn);
    const creadoEn = Number.isNaN(fecha.getTime()) ? new Date().toISOString() : reporte.creadoEn;
    const id = Number(reporte.id) || 0;

    return {
      id,
      codigo: this.crearCodigo(id, creadoEn),
      categoria: reporte.categoria,
      estado: reporte.estado,
      entidadDestino: reporte.entidadDestino,
      creadoEn,
    };
  }

  private crearCodigo(id: number, fechaIso: string): string {
    const fecha = new Date(fechaIso);
    const anio = Number.isNaN(fecha.getTime()) ? new Date().getFullYear() : fecha.getFullYear();
    return `AC-${anio}-${String(id).padStart(4, '0')}`;
  }

  private entidadParaCategoria(categoria: string): string {
    switch (categoria) {
      case 'SEGURIDAD':
        return 'SERENAZGO';
      case 'LIMPIEZA':
        return 'LIMPIEZA_PUBLICA';
      case 'VIALIDAD':
        return 'MUNICIPALIDAD';
      case 'SERVICIOS':
        return 'SERVICIOS_PUBLICOS';
      default:
        return 'OTRO';
    }
  }

  private debeFallarDemo(): boolean {
    if (typeof window === 'undefined') return false;

    const params = new URLSearchParams(window.location.search);
    if (params.get('demoFallo') !== '1' || this.falloDemoConsumido) return false;

    this.falloDemoConsumido = true;
    return true;
  }
}

function esperar(milisegundos: number): Promise<void> {
  return new Promise((resolver) => {
    window.setTimeout(resolver, milisegundos);
  });
}
