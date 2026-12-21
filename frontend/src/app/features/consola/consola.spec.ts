import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { AlertaService } from '../../services/alerta.service';
import { TestBed } from '@angular/core/testing';
import { provideLottieOptions } from 'ngx-lottie';
import { FILTROS_BANDEJA_INICIALES, opcionesSiguientes } from './constants/consola.constants';
import type { ReporteBandeja } from './models/consola.models';
import { ConsolaAuthService } from './services/consola-auth.service';
import { ConsolaBandejaService } from './services/consola-bandeja.service';
import { AtencionFormularioComponent } from './bandeja/components/atencion-formulario/atencion-formulario';

describe('Consola operativa', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AtencionFormularioComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AlertaService, useValue: {
          login: (email: string) => of({ token: 'token-prueba', id: 1, nombre: 'Prueba', email,
            rol: email.startsWith('admin') ? 'SUPER_ADMIN' : 'OPERADOR_ENTIDAD', entidadAsignada: 'MUNICIPALIDAD' }),
          listarOperativos: () => of([{ id: 1, categoria: 'VIALIDAD', descripcion: 'Prueba', ubicacion: 'Centro',
            entidadDestino: 'MUNICIPALIDAD', estado: 'PENDIENTE', severidad: 'ALTA', creadoEn: new Date().toISOString(),
            imagenUrl: null, scoreVeracidad: 75, canal: 'WEB', publico: true }]),
          actualizarEstado: (_token: string, id: number, estado: string, notaAtencion: string) => of({
            id, categoria: 'VIALIDAD', descripcion: 'Prueba', ubicacion: 'Centro', entidadDestino: 'MUNICIPALIDAD',
            estado, notaAtencion, severidad: 'ALTA', creadoEn: new Date().toISOString(), imagenUrl: null,
            scoreVeracidad: 75, canal: 'WEB', publico: true }),
        } },
        provideLottieOptions({ player: () => import('lottie-web') }),
      ],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('respeta las transiciones válidas PENDIENTE -> DERIVADO -> EN_REVISION -> RESUELTO', () => {
    expect(opcionesSiguientes('PENDIENTE').map((o) => o.valor)).toEqual(['DERIVADO']);
    expect(opcionesSiguientes('DERIVADO').map((o) => o.valor)).toEqual(['EN_REVISION']);
    expect(opcionesSiguientes('EN_REVISION').map((o) => o.valor)).toEqual(['RESUELTO']);
    expect(opcionesSiguientes('RESUELTO')).toEqual([]);

    expect(
      opcionesSiguientes('PENDIENTE', { permitirSaltos: true, permitirRetroceso: false }).map(
        (o) => o.valor,
      ),
    ).toEqual(['DERIVADO', 'EN_REVISION', 'RESUELTO']);
  });

  it('autentica operador de entidad y super admin mediante el servicio y cierra sesión', async () => {
    const auth = TestBed.inject(ConsolaAuthService);
    expect(auth.estaAutenticado()).toBe(false);

    const sesionOperador = await auth.iniciarSesion('operador@alertaabancay.pe', 'Operador2026!');
    expect(sesionOperador.operador.rol).toBe('OPERADOR_ENTIDAD');
    expect(auth.estaAutenticado()).toBe(true);
    expect(auth.esSuperAdmin()).toBe(false);

    auth.cerrarSesion();
    expect(auth.estaAutenticado()).toBe(false);

    const sesionAdmin = await auth.iniciarSesion('admin@alertaabancay.pe', 'Admin2026!');
    expect(sesionAdmin.operador.rol).toBe('SUPER_ADMIN');
    expect(auth.esSuperAdmin()).toBe(true);
  });

  it('filtra, pagina y actualiza estado en la bandeja según el rol del operador', async () => {
    const auth = TestBed.inject(ConsolaAuthService);
    const bandeja = TestBed.inject(ConsolaBandejaService);

    await auth.iniciarSesion('operador@alertaabancay.pe', 'Operador2026!');

    const pagina = await bandeja.consultar({
      filtros: { ...FILTROS_BANDEJA_INICIALES, estado: 'PENDIENTE' },
      pagina: 1,
      tamanio: 6,
      orden: 'SEVERIDAD',
    });

    expect(pagina.items.length).toBeGreaterThan(0);
    expect(pagina.items.every((r) => r.entidadDestino === 'MUNICIPALIDAD')).toBe(true);
    expect(pagina.items.every((r) => r.estado === 'PENDIENTE')).toBe(true);

    const objetivo = pagina.items[0];
    const actualizado = await bandeja.actualizarEstado({
      id: objetivo.id,
      estado: 'DERIVADO',
      comentario: 'Derivado al equipo de mantenimiento vial para inspección.',
    });

    expect(actualizado.estado).toBe('DERIVADO');
    expect(actualizado.notaAtencion).toContain('Derivado al equipo');
  });

  it('exige comentario y confirmación antes de marcar un reporte como RESUELTO', () => {
    const fixture = TestBed.createComponent(AtencionFormularioComponent);
    const reporte: ReporteBandeja = {
      id: 1028,
      codigo: 'AC-2026-1028',
      categoria: 'VIALIDAD',
      descripcion: 'Muro de contención con grieta visible.',
      sector: 'Las Américas',
      entidadDestino: 'MUNICIPALIDAD',
      estado: 'EN_REVISION',
      severidad: 'ALTA',
      creadoEn: new Date().toISOString(),
      actualizadoEn: new Date().toISOString(),
      lat: -13.6295,
      lng: -72.8862,
      evidencias: [],
      scoreVeracidad: 71,
      clasificacionIa: 'Gestión de riesgo · infraestructura',
      canal: 'WEB',
      notaAtencion: 'En revisión técnica.',
      publico: true,
    };

    fixture.componentRef.setInput('reporte', reporte);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    expect(comp.estadoDestino()).toBe('RESUELTO');

    comp.solicitarGuardado(new Event('submit'));
    expect(comp.errorValidacion()).toContain('obligatorio');
    expect(comp.confirmandoResuelto()).toBe(false);

    comp.alEscribirComentario('Se reparó y estabilizó el muro de contención.');
    comp.solicitarGuardado(new Event('submit'));
    expect(comp.errorValidacion()).toBeNull();
    expect(comp.confirmandoResuelto()).toBe(true);

    fixture.destroy();
  });
});
