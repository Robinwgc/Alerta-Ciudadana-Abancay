import { Injectable, inject } from '@angular/core';
import { Observable, catchError, delay, map, of } from 'rxjs';
import { AlertaService } from '../../../../services/alerta.service';
import { GeoAbancayService } from '../../../../services/geo-abancay.service';
import type { ReportePublico } from '../../../../models/alerta.models';
import { normalizarClave } from '../../../../shared/utils/formato.utils';
import { REPORTES_RADAR_DEMO } from './radar-publico.mock';
import type {
  MetricasRadar,
  ReporteRadar,
  ResultadoRadar
} from '../models/radar-publico.models';

/**
 * Cambia a true para diseñar sin backend. En producción debe quedar false.
 * La API real se consume desde AlertaService:
 *   GET http://localhost:8080/api/reportes/publicos
 */
const FORZAR_DEMO = false;

const SECTOR_POR_DEFECTO = 'Centro / Díaz Bárcenas';

@Injectable({ providedIn: 'root' })
export class RadarPublicoDataService {
  private readonly alertaService = inject(AlertaService);
  private readonly geoService = inject(GeoAbancayService);

  listar(): Observable<ResultadoRadar> {
    if (FORZAR_DEMO) {
      return this.resultadoDemo();
    }

    return this.alertaService.listarPublicos().pipe(
      map((lista) => ({
        reportes: this.normalizarLista(lista),
        origen: 'api' as const
      })),
      catchError(() => this.resultadoDemo())
    );
  }

  calcularMetricas(reportes: readonly ReporteRadar[]): MetricasRadar {
    const visibles = reportes.filter((reporte) => reporte.estado !== 'DESCARTADO');
    const resueltos = visibles.filter((reporte) => reporte.estado === 'RESUELTO');
    const tiempos = resueltos
      .filter((reporte) => reporte.resueltoEn)
      .map((reporte) => {
        const inicio = new Date(reporte.creadoEn).getTime();
        const fin = new Date(reporte.resueltoEn as string).getTime();
        return fin > inicio ? (fin - inicio) / 3_600_000 : 0;
      })
      .filter((horas) => horas > 0);

    return {
      total: visibles.length,
      resueltos: resueltos.length,
      tiempoPromedioHoras: tiempos.length
        ? Math.round((tiempos.reduce((suma, horas) => suma + horas, 0) / tiempos.length) * 10) / 10
        : null,
      porcentajeResolucion: visibles.length
        ? Math.round((resueltos.length / visibles.length) * 100)
        : 0
    };
  }

  private resultadoDemo(): Observable<ResultadoRadar> {
    return of({
      reportes: REPORTES_RADAR_DEMO.filter(
        (reporte) => normalizarClave(reporte.estado) !== 'DESCARTADO'
      ),
      origen: 'demo' as const
    }).pipe(delay(650));
  }

  private normalizarLista(lista: readonly ReportePublico[]): ReporteRadar[] {
    return lista
      .filter((reporte) => normalizarClave(reporte.estado) !== 'DESCARTADO')
      .map((reporte, indice) => this.enriquecer(reporte, indice))
      .sort(
        (a, b) => new Date(b.creadoEn).getTime() - new Date(a.creadoEn).getTime()
      );
  }

  private enriquecer(reporte: ReportePublico, indice: number): ReporteRadar {
    const coordenada = this.geoService.resolverCoordenada(reporte, indice);
    const evidencias = (reporte.imagenUrl ?? '')
      .split('|')
      .map((url) => url.trim())
      .filter(Boolean);

    return {
      ...reporte,
      lat: coordenada.lat,
      lng: coordenada.lng,
      sector: this.inferirSector(reporte.ubicacion),
      evidencias: evidencias.filter((url) => this.esImagen(url)),
      actualizadoEn: null,
      // El endpoint público actual no expone la fecha de cierre ni la nota interna.
      // Cuando el backend los agregue, basta mapearlos aquí.
      resueltoEn: null,
      notaAtencion: reporte.notaAtencion ?? null
    };
  }

  private inferirSector(ubicacion: string): string {
    const texto = (ubicacion || '').toLowerCase();
    const encontrado = this.geoService.sectoresAbancay
      .filter((sector) => sector !== 'TODOS')
      .find((sector) => {
        const clave = sector.split('/')[0].trim().toLowerCase();
        return clave.length > 2 && texto.includes(clave);
      });

    return encontrado ?? SECTOR_POR_DEFECTO;
  }

  private esImagen(url: string): boolean {
    return !/\.(mp3|wav|ogg|m4a|mp4|webm|mov)(\?|$)/i.test(url);
  }
}
