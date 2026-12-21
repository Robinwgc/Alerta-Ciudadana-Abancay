import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api-url';
import {
  LoginResponse,
  ReporteDetalle,
  ReportePublico,
  ReporteRequest
} from '../models/alerta.models';

@Injectable({
  providedIn: 'root'
})
export class AlertaService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = API_URL;

  listarPublicos(): Observable<ReportePublico[]> {
    return this.http.get<ReportePublico[]>(`${this.apiUrl}/reportes/publicos`);
  }

  subirEvidencia(archivo: File): Observable<{ url: string }> {
    const formData = new FormData();
    formData.append('archivo', archivo);
    return this.http.post<{ url: string }>(`${this.apiUrl}/reportes/evidencia`, formData);
  }

  crearReporteWeb(payload: ReporteRequest): Observable<ReporteDetalle> {
    return this.http.post<ReporteDetalle>(`${this.apiUrl}/reportes`, payload);
  }

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/auth/login`, { email, password });
  }

  cambiarPassword(token: string, actual: string, nueva: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/auth/cambiar-password`, { actual, nueva }, {
      headers: this.buildAuthHeaders(token)
    });
  }

  cerrarSesion(token: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/auth/logout`, {}, { headers: this.buildAuthHeaders(token) });
  }

  listarOperativos(token: string, entidad?: string): Observable<ReporteDetalle[]> {
    let params = new HttpParams();
    if (entidad && entidad !== 'TODAS') {
      params = params.set('entidad', entidad);
    }
    return this.http.get<ReporteDetalle[]>(`${this.apiUrl}/reportes`, {
      headers: this.buildAuthHeaders(token),
      params
    });
  }

  actualizarEstado(
    token: string,
    id: number,
    estado: string,
    notaAtencion: string
  ): Observable<ReporteDetalle> {
    return this.http.patch<ReporteDetalle>(
      `${this.apiUrl}/reportes/${id}/estado`,
      { estado, notaAtencion },
      { headers: this.buildAuthHeaders(token) }
    );
  }

  actualizarVisibilidad(
    token: string,
    id: number,
    esPublico: boolean
  ): Observable<ReporteDetalle> {
    return this.http.patch<ReporteDetalle>(
      `${this.apiUrl}/reportes/${id}/visibilidad`,
      { publico: esPublico },
      { headers: this.buildAuthHeaders(token) }
    );
  }

  corregirClasificacion(token: string, id: number, categoria: string, severidad: string, entidadDestino: string): Observable<ReporteDetalle> {
    return this.http.patch<ReporteDetalle>(`${this.apiUrl}/reportes/${id}/clasificacion`,
      { categoria, severidad, entidadDestino }, { headers: this.buildAuthHeaders(token) });
  }

  private buildAuthHeaders(token: string): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }
}
