import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AlertaService } from './alerta.service';
import { EnvioReporteWebService } from './envio-reporte-web.service';

describe('Envío del reporte web', () => {
  it('sube las evidencias en orden y registra un solo reporte con sus URL', async () => {
    const archivos = [new File(['a'], 'foto.jpg'), new File(['b'], 'audio.ogg')];
    const eventos: string[] = [];
    const alerta = {
      subirEvidencia: vi.fn((archivo: File) => {
        eventos.push(archivo.name);
        return of({ url: archivo.name });
      }),
      crearReporteWeb: vi.fn((reporte: unknown) => {
        eventos.push('reporte');
        return of({ id: 7 });
      })
    };
    TestBed.configureTestingModule({ providers: [{ provide: AlertaService, useValue: alerta }] });
    const resultado = await TestBed.inject(EnvioReporteWebService).enviar({ descripcion: 'Prueba', archivos });
    expect(eventos).toEqual(['foto.jpg', 'audio.ogg', 'reporte']);
    expect(alerta.crearReporteWeb).toHaveBeenCalledWith({
      descripcion: 'Prueba', ubicacion: undefined, imagenUrl: 'foto.jpg|audio.ogg', canal: 'WEB', origenContacto: undefined
    });
    expect(resultado.id).toBe(7);
  });

  it('no crea el reporte si falla la subida de una evidencia', async () => {
    const alerta = { subirEvidencia: vi.fn(() => throwError(() => new Error('fallo'))), crearReporteWeb: vi.fn() };
    TestBed.configureTestingModule({ providers: [{ provide: AlertaService, useValue: alerta }] });
    await expect(TestBed.inject(EnvioReporteWebService).enviar({
      descripcion: 'Prueba', archivos: [new File(['a'], 'foto.jpg')]
    })).rejects.toThrow('fallo');
    expect(alerta.crearReporteWeb).not.toHaveBeenCalled();
  });
});
