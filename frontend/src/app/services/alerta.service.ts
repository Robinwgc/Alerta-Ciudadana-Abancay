import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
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
  private readonly apiUrl = 'http://localhost:8080/api';

  listarPublicos(): Observable<ReportePublico[]> {
    return this.http.get<ReportePublico[]>(`${this.apiUrl}/reportes/publicos`);
  }

  crearReporteWeb(payload: ReporteRequest): Observable<ReporteDetalle> {
    return this.http.post<ReporteDetalle>(`${this.apiUrl}/reportes`, payload);
  }

  simularWhatsapp(
    mensaje: string,
    telefono: string,
    ubicacion?: string,
    imagenUrl?: string
  ): Observable<any> {
    return this.http.post(`${this.apiUrl}/webhook/whatsapp`, {
      mensaje,
      telefono,
      ubicacion: ubicacion || null,
      imagenUrl: imagenUrl || null
    });
  }

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/auth/login`, { email, password });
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

  private buildAuthHeaders(token: string): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }
}