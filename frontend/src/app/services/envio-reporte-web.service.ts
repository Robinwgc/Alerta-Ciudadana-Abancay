import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ReporteDetalle } from '../models/alerta.models';
import { AlertaService } from './alerta.service';

export interface DatosReporteWeb {
  descripcion: string;
  ubicacion?: string;
  contacto?: string;
  archivos: File[];
}

/** Coordina las subidas y el registro; la interfaz gestiona validaciones y mensajes. */
@Injectable({ providedIn: 'root' })
export class EnvioReporteWebService {
  private readonly alerta = inject(AlertaService);

  async enviar(datos: DatosReporteWeb): Promise<ReporteDetalle> {
    const urls: string[] = [];
    for (const archivo of datos.archivos) {
      const respuesta = await firstValueFrom(this.alerta.subirEvidencia(archivo));
      if (respuesta?.url) urls.push(respuesta.url);
    }
    return firstValueFrom(this.alerta.crearReporteWeb({
      descripcion: datos.descripcion,
      ubicacion: datos.ubicacion,
      imagenUrl: urls.length ? urls.join('|') : undefined,
      canal: 'WEB',
      origenContacto: datos.contacto
    }));
  }
}
