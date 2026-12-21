import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { ReporteDetalle } from '../../../models/alerta.models';
import { AlertaService } from '../../../services/alerta.service';
import { normalizarClave } from '../../../shared/utils/formato.utils';
import { ESTADOS_CONSULA, opcionesSiguientes } from '../constants/consola.constants';
import { coordenadaDeSector, crearReporteNuevoMock, crearReportesMock } from '../data/consola.mock';
import type {
  ActualizacionAtencion,
  ConsultaBandeja,
  EstadoConsola,
  PaginaBandeja,
  ReporteBandeja,
  ResumenBandeja,
  SeveridadConsola,
} from '../models/consola.models';
import { ConsolaAuthService } from './consola-auth.service';

/**
 * PUNTO DE CONEXIÓN CON EL BACKEND
 * -------------------------------------------------------------------------
 * `USAR_MOCK = true` permite revisar la consola sin backend.
 *
 * Cuando el backend esté disponible, cambia `USAR_MOCK` a false. La capa real
 * reutiliza los endpoints existentes:
 *   - GET   /api/reportes?entidad=...          (listarOperativos)
 *   - PATCH /api/reportes/:id/estado           (actualizarEstado)
 *
 * El contrato de `ConsultaBandeja` ya separa filtros, página, tamaño y orden.
 * Si el backend incorpora paginación del servidor, reemplaza el filtrado local
 * de `consultarReal` por una llamada con query params `page`, `size`, `estado`,
 * `categoria`, `sector`, `severidad`, `desde`, `hasta`, `busqueda` y `orden`.
 * La firma pública y la UI no cambian.
 */
const USAR_MOCK = false;

const DEMORA_MOCK = 320;

@Injectable({ providedIn: 'root' })
export class ConsolaBandejaService {
  private readonly alerta = inject(AlertaService);
  private readonly auth = inject(ConsolaAuthService);

  private reportes = crearReportesMock();
  private falloDemoConsumido = false;
  private nuevoDemoInyectado = false;

  readonly modoDemo = USAR_MOCK;

  async consultar(consulta: ConsultaBandeja): Promise<PaginaBandeja<ReporteBandeja>> {
    const base = USAR_MOCK ? await this.consultarMock() : await this.consultarReal();
    return this.aplicarConsulta(base, consulta);
  }

  async obtenerResumen(): Promise<ResumenBandeja> {
    const base = USAR_MOCK ? await this.consultarMock(0) : await this.consultarReal();
    return this.calcularResumen(base);
  }

  async actualizarEstado(
    actualizacion: ActualizacionAtencion,
  ): Promise<ReporteBandeja> {
    return USAR_MOCK
      ? this.actualizarEstadoMock(actualizacion)
      : this.actualizarEstadoReal(actualizacion);
  }

  /**
   * Sondeo para avisar de reportes nuevos sin reemplazar la tabla.
   * Devuelve cuántos IDs superan el último conocido.
   */
  async contarNuevos(ultimoId: number | null): Promise<number> {
    if (USAR_MOCK) {
      this.inyectarNuevoDemo();
      await esperar(180);
    }

    const base = USAR_MOCK ? this.reportesVisibles() : await this.consultarReal();
    const referencia = ultimoId ?? 0;
    return base.filter((reporte) => reporte.id > referencia).length;
  }

  private async consultarMock(demora = DEMORA_MOCK): Promise<ReporteBandeja[]> {
    if (demora > 0) await esperar(demora);
    return this.reportesVisibles();
  }

  private async consultarReal(): Promise<ReporteBandeja[]> {
    const sesion = this.auth.sesion();
    if (!sesion) throw new Error('Tu sesión terminó. Vuelve a iniciar sesión.');

    const entidad = this.auth.esSuperAdmin() ? undefined : sesion.operador.entidadAsignada;
    const lista = await firstValueFrom(this.alerta.listarOperativos(sesion.token, entidad));
    return lista.map((reporte) => this.mapearDetalle(reporte));
  }

  private async actualizarEstadoMock(
    actualizacion: ActualizacionAtencion,
  ): Promise<ReporteBandeja> {
    await esperar(760);

    if (this.debeFallarDemo()) {
      throw new Error(
        'El servidor no respondió. Tu comentario se conservó para que puedas reintentar.',
      );
    }

    const indice = this.reportes.findIndex((reporte) => reporte.id === actualizacion.id);
    if (indice < 0) throw new Error('El reporte ya no está disponible en la bandeja.');

    const actual = this.reportes[indice];
    const permitidas = opcionesSiguientes(actual.estado).map((opcion) => opcion.valor);

    if (!permitidas.includes(actualizacion.estado)) {
      throw new Error(
        `No se puede pasar de ${actual.estado} a ${actualizacion.estado} con las reglas actuales.`,
      );
    }

    const actualizado: ReporteBandeja = {
      ...actual,
      estado: actualizacion.estado,
      notaAtencion: actualizacion.comentario.trim(),
      actualizadoEn: new Date().toISOString(),
    };

    this.reportes = this.reportes.map((reporte, posicion) =>
      posicion === indice ? actualizado : reporte,
    );

    return { ...actualizado, evidencias: [...actualizado.evidencias] };
  }

  private async actualizarEstadoReal(
    actualizacion: ActualizacionAtencion,
  ): Promise<ReporteBandeja> {
    const sesion = this.auth.sesion();
    if (!sesion) throw new Error('Tu sesión terminó. Vuelve a iniciar sesión.');

    const actual = this.reportes.find((reporte) => reporte.id === actualizacion.id);

    try {
      const respuesta = await firstValueFrom(
        this.alerta.actualizarEstado(
          sesion.token,
          actualizacion.id,
          actualizacion.estado,
          actualizacion.comentario.trim(),
        ),
      );

      return {
        ...(actual ?? this.mapearDetalle(respuesta)),
        ...this.mapearDetalle(respuesta),
        evidencias: actual?.evidencias ?? this.evidenciasDe(respuesta.imagenUrl),
      };
    } catch (error) {
      if (esErrorHttp(error) && error.status === 401) {
        this.auth.manejarSesionExpirada();
      }
      throw new Error(
        'No pudimos guardar el cambio. Tus datos siguen en el formulario para reintentar.',
      );
    }
  }

  private aplicarConsulta(
    base: readonly ReporteBandeja[],
    consulta: ConsultaBandeja,
  ): PaginaBandeja<ReporteBandeja> {
    const filtrados = this.filtrar(base, consulta);
    const ordenados = this.ordenar(filtrados, consulta);
    const tamanio = Math.max(1, consulta.tamanio);
    const totalPaginas = Math.max(1, Math.ceil(ordenados.length / tamanio));
    const pagina = Math.min(Math.max(1, consulta.pagina), totalPaginas);
    const inicio = (pagina - 1) * tamanio;

    return {
      items: ordenados.slice(inicio, inicio + tamanio).map((reporte) => ({
        ...reporte,
        evidencias: [...reporte.evidencias],
      })),
      total: ordenados.length,
      pagina,
      tamanio,
    };
  }

  private filtrar(
    base: readonly ReporteBandeja[],
    consulta: ConsultaBandeja,
  ): ReporteBandeja[] {
    const filtros = consulta.filtros;
    const busqueda = normalizarBusqueda(filtros.busqueda);
    const desde = limiteFecha(filtros.desde, 'inicio');
    const hasta = limiteFecha(filtros.hasta, 'fin');

    return base.filter((reporte) => {
      if (filtros.estado !== 'TODOS' && reporte.estado !== filtros.estado) return false;
      if (filtros.categoria !== 'TODAS' && reporte.categoria !== filtros.categoria) return false;
      if (filtros.sector !== 'TODOS' && reporte.sector !== filtros.sector) return false;
      if (filtros.severidad !== 'TODAS' && reporte.severidad !== filtros.severidad) return false;

      const creado = new Date(reporte.creadoEn).getTime();
      if (desde !== null && creado < desde) return false;
      if (hasta !== null && creado > hasta) return false;

      if (!busqueda) return true;

      const texto = normalizarBusqueda(
        [
          reporte.codigo,
          reporte.descripcion,
          reporte.sector,
          reporte.categoria,
          reporte.entidadDestino,
          String(reporte.id),
        ].join(' '),
      );

      return texto.includes(busqueda);
    });
  }

  private ordenar(
    base: readonly ReporteBandeja[],
    consulta: ConsultaBandeja,
  ): ReporteBandeja[] {
    const lista = [...base];
    const porFecha = (a: ReporteBandeja, b: ReporteBandeja): number =>
      new Date(b.creadoEn).getTime() - new Date(a.creadoEn).getTime();

    switch (consulta.orden) {
      case 'ANTIGUOS':
        return lista.sort((a, b) => porFecha(b, a));
      case 'SEVERIDAD':
        return lista.sort(
          (a, b) => prioridadSeveridad(a.severidad) - prioridadSeveridad(b.severidad) || porFecha(a, b),
        );
      default:
        return lista.sort(porFecha);
    }
  }

  private calcularResumen(base: readonly ReporteBandeja[]): ResumenBandeja {
    return {
      pendiente: base.filter((reporte) => reporte.estado === 'PENDIENTE').length,
      derivado: base.filter((reporte) => reporte.estado === 'DERIVADO').length,
      enRevision: base.filter((reporte) => reporte.estado === 'EN_REVISION').length,
      resuelto: base.filter((reporte) => reporte.estado === 'RESUELTO').length,
      criticos: base.filter(
        (reporte) => reporte.severidad === 'ALTA' && reporte.estado !== 'RESUELTO',
      ).length,
      total: base.length,
    };
  }

  /** Un operador de entidad solo ve los reportes de su entidad. */
  private reportesVisibles(): ReporteBandeja[] {
    const operador = this.auth.operador();
    if (!operador || operador.rol === 'SUPER_ADMIN') return this.reportes;
    return this.reportes.filter((reporte) => reporte.entidadDestino === operador.entidadAsignada);
  }

  private mapearDetalle(reporte: ReporteDetalle): ReporteBandeja {
    const estado = normalizarClave(reporte.estado);
    const severidad = normalizarClave(reporte.severidad);
    const sector = (reporte.ubicacion ?? '').split('·')[0]?.trim() || 'Abancay';
    const coordenada = coordenadaDeSector(sector);
    const anio = new Date(reporte.creadoEn).getFullYear();

    return {
      id: reporte.id,
      codigo: `AC-${Number.isNaN(anio) ? new Date().getFullYear() : anio}-${String(reporte.id).padStart(4, '0')}`,
      categoria: reporte.categoria,
      descripcion: reporte.descripcion,
      sector,
      entidadDestino: reporte.entidadDestino,
      estado: (ESTADOS_CONSULA.includes(estado as EstadoConsola)
        ? estado
        : 'PENDIENTE') as EstadoConsola,
      severidad: (['ALTA', 'MEDIA', 'BAJA'].includes(severidad)
        ? severidad
        : 'BAJA') as SeveridadConsola,
      creadoEn: reporte.creadoEn,
      actualizadoEn: reporte.creadoEn,
      lat: coordenada.lat,
      lng: coordenada.lng,
      evidencias: this.evidenciasDe(reporte.imagenUrl),
      scoreVeracidad: reporte.scoreVeracidad ?? 0,
      clasificacionIa: 'Clasificación automática del reporte',
      canal: reporte.canal === 'WHATSAPP' ? 'WHATSAPP' : 'WEB',
      notaAtencion: reporte.notaAtencion,
      publico: reporte.publico ?? true,
    };
  }

  private evidenciasDe(imagenUrl: string | null | undefined): string[] {
    return (imagenUrl ?? '')
      .split('|')
      .map((url) => url.trim())
      .filter(Boolean);
  }

  private inyectarNuevoDemo(): void {
    if (!this.modoDemo || this.nuevoDemoInyectado) return;
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    if (params.get('demoSondeo') !== '1') return;

    this.reportes = [crearReporteNuevoMock(), ...this.reportes];
    this.nuevoDemoInyectado = true;
  }

  private debeFallarDemo(): boolean {
    if (!this.modoDemo || this.falloDemoConsumido || typeof window === 'undefined') return false;

    const params = new URLSearchParams(window.location.search);
    if (params.get('demoFalloAtencion') !== '1') return false;

    this.falloDemoConsumido = true;
    return true;
  }
}

function normalizarBusqueda(valor: string | null | undefined): string {
  return (valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function limiteFecha(valor: string | null, borde: 'inicio' | 'fin'): number | null {
  if (!valor) return null;
  const fecha = new Date(`${valor}T${borde === 'inicio' ? '00:00:00' : '23:59:59'}`);
  return Number.isNaN(fecha.getTime()) ? null : fecha.getTime();
}

function prioridadSeveridad(severidad: SeveridadConsola): number {
  switch (severidad) {
    case 'ALTA':
      return 0;
    case 'MEDIA':
      return 1;
    default:
      return 2;
  }
}

function esperar(milisegundos: number): Promise<void> {
  return new Promise((resolver) => {
    setTimeout(resolver, milisegundos);
  });
}

function esErrorHttp(valor: unknown): valor is { status: number } {
  return (
    typeof valor === 'object' &&
    valor !== null &&
    'status' in valor &&
    typeof (valor as { status?: unknown }).status === 'number'
  );
}
