import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AlertaService } from '../../../../services/alerta.service';
import { normalizarClave } from '../../../../shared/utils/formato.utils';
import { ConsolaAuthService } from '../../services/consola-auth.service';
import {
  ENTIDADES_CONTROL_CENTRAL,
  calcularNivelSaturacion,
} from '../constants/control-central.constants';
import {
  construirCargaEntidadesMock,
  construirSectoresMock,
  construirTendenciaMock,
  crearAuditoriaMock,
  crearDescartadosMock,
} from '../data/control-central.mock';
import type {
  AccionAuditoriaPayload,
  CargaEntidadItem,
  ConsultaAuditoria,
  ConsultaDescartados,
  DistribucionCategoriaItem,
  EscenarioDemoCentral,
  PaginaResultado,
  RangoFechasCentral,
  ReporteAuditoria,
  ReporteDescartado,
  ResumenKpisCentral,
  TendenciaYDistribucion,
  VariacionKpi,
} from '../models/control-central.models';

/**
 * PUNTO DE CONEXIÓN CON EL BACKEND (Control Central · solo SUPER_ADMIN)
 * -------------------------------------------------------------------------
 * `USAR_MOCK = true` habilita datos simulados realistas (incluye entidad
 * saturada y soporte para casos extremos vía `?demoCentral=vacio|error`).
 *
 * Para conectar el backend real, cambia `USAR_MOCK = false` y reemplaza cada
 * método `*Real(...)` con los endpoints correspondientes:
 *   1. KPIs globales:
 *      GET /api/control-central/kpis?desde=YYYY-MM-DD&hasta=YYYY-MM-DD&entidad=...
 *   2. Carga por entidad:
 *      GET /api/control-central/entidades/carga?desde=YYYY-MM-DD&hasta=YYYY-MM-DD
 *   3. Tendencia y distribución:
 *      GET /api/control-central/analitica?desde=YYYY-MM-DD&hasta=YYYY-MM-DD&entidad=...
 *   4. Auditoría de baja veracidad (paginada):
 *      GET /api/control-central/auditoria/baja-veracidad?page=&size=&categoria=&entidad=&modo=&desde=&hasta=&q=
 *   5. Reportes descartados (paginada):
 *      GET /api/control-central/reportes/descartados?page=&size=&entidad=&actor=&desde=&hasta=&q=
 *   6. Confirmar descarte / Restaurar reporte:
 *      PATCH /api/reportes/:id/estado  (ya existe en AlertaService.actualizarEstado)
 *      o POST /api/control-central/auditoria/:id/descartar | /restaurar
 *
 * No modifiques el backend mientras los endpoints agregados no existan:
 * mientras `USAR_MOCK = true`, la UI trabaja con contratos completos y seguros.
 */
const USAR_MOCK = true;
const DEMORA_MOCK_MS = 280;

@Injectable({ providedIn: 'root' })
export class ControlCentralService {
  private readonly alerta = inject(AlertaService);
  private readonly auth = inject(ConsolaAuthService);

  private auditoria = crearAuditoriaMock();
  private descartados = crearDescartadosMock();
  private falloSeccionConsumido = false;

  readonly modoDemo = USAR_MOCK;

  obtenerEscenarioDemo(): EscenarioDemoCentral {
    if (!USAR_MOCK || typeof window === 'undefined') return 'NORMAL';
    const valor = new URLSearchParams(window.location.search).get('demoCentral');
    if (valor === 'vacio') return 'VACIO';
    if (valor === 'error') return 'ERROR_PARCIAL';
    if (valor === 'saturada') return 'SATURADA';
    return 'NORMAL';
  }

  async obtenerResumenKpis(
    rango: RangoFechasCentral,
    entidadFiltro: string | null,
  ): Promise<ResumenKpisCentral> {
    if (!USAR_MOCK) {
      return this.obtenerResumenKpisReal(rango, entidadFiltro);
    }

    await esperar(DEMORA_MOCK_MS);
    if (this.obtenerEscenarioDemo() === 'VACIO') {
      return {
        totalReportes: 0,
        pendientesSinAtender: 0,
        tasaResolucion: 0,
        tiempoPromedioHoras: 0,
        bajaVeracidad: 0,
        descartados: 0,
        variaciones: {
          total: variacion(0, 'NEUTRO'),
          pendientes: variacion(0, 'NEUTRO'),
          tasaResolucion: variacion(0, 'NEUTRO'),
          tiempoPromedio: variacion(0, 'NEUTRO'),
          bajaVeracidad: variacion(0, 'NEUTRO'),
          descartados: variacion(0, 'NEUTRO'),
        },
      };
    }

    const cargas = construirCargaEntidadesMock(this.factorDeRango(rango));
    const filtradas =
      entidadFiltro && entidadFiltro !== 'TODAS'
        ? cargas.filter((c) => c.entidad === entidadFiltro)
        : cargas;

    const totalActivosYResueltos = filtradas.reduce((acc, c) => acc + c.total, 0);
    const pendientes = filtradas.reduce((acc, c) => acc + c.pendiente, 0);
    const resueltos = filtradas.reduce((acc, c) => acc + c.resuelto, 0);
    const bajaVeracidad = this.auditoria.filter(
      (r) => (!entidadFiltro || entidadFiltro === 'TODAS' || r.entidadDestino === entidadFiltro),
    ).length;
    const totalDescartados = this.descartados.filter(
      (r) => (!entidadFiltro || entidadFiltro === 'TODAS' || r.entidadDestino === entidadFiltro),
    ).length;

    const total = totalActivosYResueltos + totalDescartados;
    const tasaResolucion = total > 0 ? Math.round((resueltos / total) * 100) : 0;
    const tiempoPromedioHoras =
      filtradas.length > 0
        ? Number(
            (
              filtradas.reduce((acc, c) => acc + c.tiempoPromedioHoras, 0) / filtradas.length
            ).toFixed(1),
          )
        : 0;

    return {
      totalReportes: total,
      pendientesSinAtender: pendientes,
      tasaResolucion,
      tiempoPromedioHoras,
      bajaVeracidad,
      descartados: totalDescartados,
      variaciones: {
        total: variacion(12, 'NEUTRO'),
        pendientes: variacion(-8, 'POSITIVO'),
        tasaResolucion: variacion(6, 'POSITIVO'),
        tiempoPromedio: variacion(-11, 'POSITIVO'),
        bajaVeracidad: variacion(4, 'NEGATIVO'),
        descartados: variacion(-5, 'POSITIVO'),
      },
    };
  }

  async obtenerCargaEntidades(rango: RangoFechasCentral): Promise<CargaEntidadItem[]> {
    if (!USAR_MOCK) {
      return this.obtenerCargaEntidadesReal(rango);
    }

    await esperar(DEMORA_MOCK_MS + 60);
    if (this.obtenerEscenarioDemo() === 'VACIO') {
      return [];
    }

    return construirCargaEntidadesMock(this.factorDeRango(rango));
  }

  async obtenerTendenciaYDistribucion(
    rango: RangoFechasCentral,
    entidadFiltro: string | null,
  ): Promise<TendenciaYDistribucion> {
    if (!USAR_MOCK) {
      return this.obtenerTendenciaReal(rango, entidadFiltro);
    }

    await esperar(DEMORA_MOCK_MS + 90);
    const escenario = this.obtenerEscenarioDemo();

    if (escenario === 'ERROR_PARCIAL' && !this.falloSeccionConsumido) {
      this.falloSeccionConsumido = true;
      throw new Error(
        'No pudimos consultar la analítica temporal de este período. Puedes reintentar esta sección sin perder el resto del tablero.',
      );
    }

    if (escenario === 'VACIO') {
      return { tendencia: [], categorias: [], sectores: [] };
    }

    const dias = this.diasEnRango(rango);
    const factorEntidad = entidadFiltro && entidadFiltro !== 'TODAS' ? 0.35 : 1;
    const tendencia = construirTendenciaMock(dias).map((punto) => ({
      ...punto,
      recibidos: Math.max(0, Math.round(punto.recibidos * factorEntidad)),
      resueltos: Math.max(0, Math.round(punto.resueltos * factorEntidad)),
    }));

    const baseCategorias: { categoria: string; cantidad: number }[] = [
      { categoria: 'SEGURIDAD', cantidad: Math.round(32 * this.factorDeRango(rango) * factorEntidad) },
      { categoria: 'LIMPIEZA', cantidad: Math.round(24 * this.factorDeRango(rango) * factorEntidad) },
      { categoria: 'VIALIDAD', cantidad: Math.round(21 * this.factorDeRango(rango) * factorEntidad) },
      { categoria: 'SERVICIOS', cantidad: Math.round(18 * this.factorDeRango(rango) * factorEntidad) },
    ];
    const sumaCat = baseCategorias.reduce((acc, c) => acc + c.cantidad, 0) || 1;
    const categorias: DistribucionCategoriaItem[] = baseCategorias.map((c) => ({
      ...c,
      porcentaje: Math.round((c.cantidad / sumaCat) * 100),
    }));

    const sectores = construirSectoresMock(this.factorDeRango(rango) * factorEntidad);
    return { tendencia, categorias, sectores };
  }

  async consultarAuditoriaBajaVeracidad(
    consulta: ConsultaAuditoria,
    entidadGlobal: string | null,
  ): Promise<PaginaResultado<ReporteAuditoria>> {
    if (!USAR_MOCK) {
      return this.consultarAuditoriaReal(consulta, entidadGlobal);
    }

    await esperar(DEMORA_MOCK_MS);
    if (this.obtenerEscenarioDemo() === 'VACIO') {
      return { items: [], total: 0, pagina: 1, tamanio: consulta.tamanio };
    }

    const filtrados = this.filtrarAuditoria(this.auditoria, consulta, entidadGlobal);
    return paginar(filtrados, consulta.pagina, consulta.tamanio);
  }

  async consultarDescartados(
    consulta: ConsultaDescartados,
    rango: RangoFechasCentral,
    entidadGlobal: string | null,
  ): Promise<PaginaResultado<ReporteDescartado>> {
    if (!USAR_MOCK) {
      return this.consultarDescartadosReal(consulta, rango, entidadGlobal);
    }

    await esperar(DEMORA_MOCK_MS);
    if (this.obtenerEscenarioDemo() === 'VACIO') {
      return { items: [], total: 0, pagina: 1, tamanio: consulta.tamanio };
    }

    const filtrados = this.filtrarDescartados(this.descartados, consulta, rango, entidadGlobal);
    return paginar(filtrados, consulta.pagina, consulta.tamanio);
  }

  async obtenerTodosDescartadosFiltrados(
    consulta: ConsultaDescartados,
    rango: RangoFechasCentral,
    entidadGlobal: string | null,
  ): Promise<ReporteDescartado[]> {
    const pagina = await this.consultarDescartados(
      { ...consulta, pagina: 1, tamanio: 500 },
      rango,
      entidadGlobal,
    );
    return pagina.items;
  }

  async ejecutarAccionAuditoria(payload: AccionAuditoriaPayload): Promise<void> {
    if (!USAR_MOCK) {
      return this.ejecutarAccionAuditoriaReal(payload);
    }

    await esperar(550);
    const operador = this.auth.operador();
    const actor = operador?.nombre || 'Super administrador';
    const ahora = new Date().toISOString();

    if (payload.accion === 'DESCARTAR') {
      const objetivo = this.auditoria.find((r) => r.id === payload.id);
      if (!objetivo) throw new Error('El reporte ya no figura en la cola de auditoría.');

      this.auditoria = this.auditoria.filter((r) => r.id !== payload.id);
      const nuevoDescartado: ReporteDescartado = {
        ...objetivo,
        estado: 'DESCARTADO',
        actualizadoEn: ahora,
        notaAtencion: payload.comentario.trim(),
        publico: false,
        motivoDescarte: payload.motivo?.trim() || 'Descartado tras auditoría de veracidad',
        descartadoPorTipo: 'USUARIO',
        descartadoPorNombre: actor,
        fechaDescarte: ahora,
        comentarioDescarte: payload.comentario.trim(),
      };
      this.descartados = [nuevoDescartado, ...this.descartados];
      return;
    }

    // RESTAURAR: puede provenir de descartados o de auditoría (lo valida como EN_REVISION)
    const descartado = this.descartados.find((r) => r.id === payload.id);
    if (descartado) {
      this.descartados = this.descartados.filter((r) => r.id !== payload.id);
      const restaurado: ReporteAuditoria = {
        ...descartado,
        estado: 'EN_REVISION',
        actualizadoEn: ahora,
        notaAtencion: `Restaurado por ${actor}: ${payload.comentario.trim()}`,
        nivelVeracidad: 'BAJA',
        motivoBajaVeracidad: 'Restaurado manualmente para verificación operativa',
        entidadSugerida: descartado.entidadDestino,
      };
      this.auditoria = [restaurado, ...this.auditoria];
      return;
    }

    const enAuditoria = this.auditoria.find((r) => r.id === payload.id);
    if (!enAuditoria) throw new Error('No se encontró el reporte indicado.');

    this.auditoria = this.auditoria.map((r) =>
      r.id === payload.id
        ? {
            ...r,
            estado: 'EN_REVISION',
            actualizadoEn: ahora,
            notaAtencion: `Validado por ${actor}: ${payload.comentario.trim()}`,
          }
        : r,
    );
  }

  // -----------------------------------------------------------------------
  // Métodos reales preparados para conectar con Spring Boot cuando existan
  // los endpoints agregados de Control Central (actualmente reutiliza
  // AlertaService.listarOperativos como respaldo tipado).
  // -----------------------------------------------------------------------
  private async obtenerResumenKpisReal(
    _rango: RangoFechasCentral,
    entidadFiltro: string | null,
  ): Promise<ResumenKpisCentral> {
    const lista = await this.obtenerListaReal(entidadFiltro);
    const total = lista.length;
    const pendientes = lista.filter((r) => normalizarClave(r.estado) === 'PENDIENTE').length;
    const resueltos = lista.filter((r) => normalizarClave(r.estado) === 'RESUELTO').length;
    const descartados = lista.filter((r) => normalizarClave(r.estado) === 'DESCARTADO').length;
    const bajaVeracidad = lista.filter((r) => (r.scoreVeracidad ?? 100) < 40).length;

    return {
      totalReportes: total,
      pendientesSinAtender: pendientes,
      tasaResolucion: total > 0 ? Math.round((resueltos / total) * 100) : 0,
      tiempoPromedioHoras: 0,
      bajaVeracidad,
      descartados,
      variaciones: {
        total: variacion(0, 'NEUTRO'),
        pendientes: variacion(0, 'NEUTRO'),
        tasaResolucion: variacion(0, 'NEUTRO'),
        tiempoPromedio: variacion(0, 'NEUTRO'),
        bajaVeracidad: variacion(0, 'NEUTRO'),
        descartados: variacion(0, 'NEUTRO'),
      },
    };
  }

  private async obtenerCargaEntidadesReal(_rango: RangoFechasCentral): Promise<CargaEntidadItem[]> {
    const lista = await this.obtenerListaReal(null);
    return ENTIDADES_CONTROL_CENTRAL.map((entidad) => {
      const deEntidad = lista.filter((r) => normalizarClave(r.entidadDestino) === entidad);
      const pendiente = deEntidad.filter((r) => normalizarClave(r.estado) === 'PENDIENTE').length;
      const derivado = deEntidad.filter((r) => normalizarClave(r.estado) === 'DERIVADO').length;
      const enRevision = deEntidad.filter((r) => normalizarClave(r.estado) === 'EN_REVISION').length;
      const resuelto = deEntidad.filter((r) => normalizarClave(r.estado) === 'RESUELTO').length;
      const abiertos = pendiente + derivado + enRevision;
      return {
        entidad,
        pendiente,
        derivado,
        enRevision,
        resuelto,
        abiertos,
        total: abiertos + resuelto,
        tiempoPromedioHoras: 0,
        saturacion: calcularNivelSaturacion(abiertos, 0),
      };
    });
  }

  private async obtenerTendenciaReal(
    rango: RangoFechasCentral,
    entidadFiltro: string | null,
  ): Promise<TendenciaYDistribucion> {
    const lista = await this.obtenerListaReal(entidadFiltro);
    const tendencia = construirTendenciaMock(this.diasEnRango(rango));
    const mapaCat = new Map<string, number>();
    for (const r of lista) {
      const cat = normalizarClave(r.categoria) || 'OTRO';
      mapaCat.set(cat, (mapaCat.get(cat) ?? 0) + 1);
    }
    const total = lista.length || 1;
    const categorias = Array.from(mapaCat.entries()).map(([categoria, cantidad]) => ({
      categoria,
      cantidad,
      porcentaje: Math.round((cantidad / total) * 100),
    }));
    return { tendencia, categorias, sectores: [] };
  }

  private async consultarAuditoriaReal(
    consulta: ConsultaAuditoria,
    entidadGlobal: string | null,
  ): Promise<PaginaResultado<ReporteAuditoria>> {
    const lista = await this.obtenerListaReal(entidadGlobal);
    const mapeados: ReporteAuditoria[] = lista
      .filter((r) => (r.scoreVeracidad ?? 100) < 40)
      .map((r) => ({
        id: r.id,
        codigo: `AC-${new Date(r.creadoEn).getFullYear()}-${String(r.id).padStart(4, '0')}`,
        categoria: r.categoria,
        descripcion: r.descripcion,
        sector: (r.ubicacion ?? '').split('·')[0]?.trim() || 'Abancay',
        entidadDestino: r.entidadDestino,
        entidadSugerida: r.entidadDestino,
        estado: (normalizarClave(r.estado) || 'PENDIENTE') as ReporteAuditoria['estado'],
        severidad: (normalizarClave(r.severidad) || 'MEDIA') as ReporteAuditoria['severidad'],
        creadoEn: r.creadoEn,
        actualizadoEn: r.creadoEn,
        lat: -13.6339,
        lng: -72.8814,
        evidencias: (r.imagenUrl ?? '').split('|').filter(Boolean),
        scoreVeracidad: r.scoreVeracidad ?? 0,
        clasificacionIa: 'Evaluación automática',
        modoClasificacion: 'GEMINI',
        nivelVeracidad: (r.scoreVeracidad ?? 0) < 25 ? 'MUY_BAJA' : 'BAJA',
        motivoBajaVeracidad: 'Puntaje de veracidad inferior al umbral de confianza',
        canal: r.canal === 'WHATSAPP' ? 'WHATSAPP' : 'WEB',
        notaAtencion: r.notaAtencion,
        publico: r.publico,
      }));
    return paginar(this.filtrarAuditoria(mapeados, consulta, entidadGlobal), consulta.pagina, consulta.tamanio);
  }

  private async consultarDescartadosReal(
    consulta: ConsultaDescartados,
    rango: RangoFechasCentral,
    entidadGlobal: string | null,
  ): Promise<PaginaResultado<ReporteDescartado>> {
    const lista = await this.obtenerListaReal(entidadGlobal);
    const mapeados: ReporteDescartado[] = lista
      .filter((r) => normalizarClave(r.estado) === 'DESCARTADO')
      .map((r) => ({
        id: r.id,
        codigo: `AC-${new Date(r.creadoEn).getFullYear()}-${String(r.id).padStart(4, '0')}`,
        categoria: r.categoria,
        descripcion: r.descripcion,
        sector: (r.ubicacion ?? '').split('·')[0]?.trim() || 'Abancay',
        entidadDestino: r.entidadDestino,
        estado: 'DESCARTADO',
        severidad: (normalizarClave(r.severidad) || 'BAJA') as ReporteDescartado['severidad'],
        creadoEn: r.creadoEn,
        actualizadoEn: r.creadoEn,
        lat: -13.6339,
        lng: -72.8814,
        evidencias: (r.imagenUrl ?? '').split('|').filter(Boolean),
        scoreVeracidad: r.scoreVeracidad ?? 0,
        clasificacionIa: 'Evaluación automática',
        modoClasificacion: 'GEMINI',
        canal: r.canal === 'WHATSAPP' ? 'WHATSAPP' : 'WEB',
        notaAtencion: r.notaAtencion,
        publico: false,
        motivoDescarte: 'Marcado como descartado',
        descartadoPorTipo: 'USUARIO',
        descartadoPorNombre: 'Operador institucional',
        fechaDescarte: r.creadoEn,
        comentarioDescarte: r.notaAtencion ?? 'Sin comentario registrado',
      }));
    return paginar(
      this.filtrarDescartados(mapeados, consulta, rango, entidadGlobal),
      consulta.pagina,
      consulta.tamanio,
    );
  }

  private async ejecutarAccionAuditoriaReal(payload: AccionAuditoriaPayload): Promise<void> {
    const sesion = this.auth.sesion();
    if (!sesion) throw new Error('Tu sesión terminó. Vuelve a iniciar sesión.');

    const estadoDestino = payload.accion === 'DESCARTAR' ? 'DESCARTADO' : 'EN_REVISION';
    await firstValueFrom(
      this.alerta.actualizarEstado(sesion.token, payload.id, estadoDestino, payload.comentario.trim()),
    );
  }

  private async obtenerListaReal(entidadFiltro: string | null) {
    const sesion = this.auth.sesion();
    if (!sesion) throw new Error('Tu sesión terminó. Vuelve a iniciar sesión.');
    const entidad = entidadFiltro && entidadFiltro !== 'TODAS' ? entidadFiltro : undefined;
    return firstValueFrom(this.alerta.listarOperativos(sesion.token, entidad));
  }

  private filtrarAuditoria(
    base: readonly ReporteAuditoria[],
    consulta: ConsultaAuditoria,
    entidadGlobal: string | null,
  ): ReporteAuditoria[] {
    const f = consulta.filtros;
    const q = normalizar(f.busqueda);
    const entidadObjetivo =
      entidadGlobal && entidadGlobal !== 'TODAS' ? entidadGlobal : f.entidad;

    return base.filter((item) => {
      if (f.categoria !== 'TODAS' && item.categoria !== f.categoria) return false;
      if (entidadObjetivo !== 'TODAS' && item.entidadDestino !== entidadObjetivo) return false;
      if (f.modoClasificacion !== 'TODOS' && item.modoClasificacion !== f.modoClasificacion) {
        return false;
      }

      const fecha = new Date(item.creadoEn).getTime();
      const desdeMs = f.desde ? new Date(`${f.desde}T00:00:00`).getTime() : null;
      const hastaMs = f.hasta ? new Date(`${f.hasta}T23:59:59`).getTime() : null;
      if (desdeMs !== null && fecha < desdeMs) return false;
      if (hastaMs !== null && fecha > hastaMs) return false;

      if (!q) return true;
      return normalizar(
        `${item.codigo} ${item.id} ${item.descripcion} ${item.sector} ${item.motivoBajaVeracidad}`,
      ).includes(q);
    });
  }

  private filtrarDescartados(
    base: readonly ReporteDescartado[],
    consulta: ConsultaDescartados,
    rango: RangoFechasCentral,
    entidadGlobal: string | null,
  ): ReporteDescartado[] {
    const f = consulta.filtros;
    const q = normalizar(f.busqueda);
    const entidadObjetivo =
      entidadGlobal && entidadGlobal !== 'TODAS' ? entidadGlobal : f.entidad;
    const desdeMs = rango.desde ? new Date(`${rango.desde}T00:00:00`).getTime() : null;
    const hastaMs = rango.hasta ? new Date(`${rango.hasta}T23:59:59`).getTime() : null;

    return base.filter((item) => {
      if (entidadObjetivo !== 'TODAS' && item.entidadDestino !== entidadObjetivo) return false;
      if (f.actor !== 'TODOS' && item.descartadoPorTipo !== f.actor) return false;

      const fecha = new Date(item.fechaDescarte).getTime();
      if (desdeMs !== null && fecha < desdeMs) return false;
      if (hastaMs !== null && fecha > hastaMs) return false;

      if (!q) return true;
      return normalizar(
        `${item.codigo} ${item.id} ${item.descripcion} ${item.motivoDescarte} ${item.descartadoPorNombre} ${item.comentarioDescarte}`,
      ).includes(q);
    });
  }

  private diasEnRango(rango: RangoFechasCentral): number {
    if (rango.preset === 'HOY') return 1;
    if (rango.preset === '7D') return 7;
    if (rango.preset === '30D') return 30;
    const inicio = new Date(`${rango.desde}T00:00:00`).getTime();
    const fin = new Date(`${rango.hasta}T00:00:00`).getTime();
    if (Number.isNaN(inicio) || Number.isNaN(fin) || fin < inicio) return 7;
    return Math.max(1, Math.round((fin - inicio) / 86_400_000) + 1);
  }

  private factorDeRango(rango: RangoFechasCentral): number {
    const dias = this.diasEnRango(rango);
    if (dias <= 1) return 0.35;
    if (dias <= 7) return 1;
    if (dias <= 30) return 2.2;
    return Math.min(3.2, dias / 7);
  }
}

function variacion(porcentaje: number, polaridad: VariacionKpi['polaridad']): VariacionKpi {
  const sentido: VariacionKpi['sentido'] =
    porcentaje > 0 ? 'SUBE' : porcentaje < 0 ? 'BAJA' : 'NEUTRO';
  const signo = porcentaje > 0 ? '+' : '';
  return {
    porcentaje,
    sentido,
    polaridad,
    texto: `${signo}${porcentaje}% vs. período anterior`,
  };
}

function paginar<T>(lista: readonly T[], pagina: number, tamanio: number): PaginaResultado<T> {
  const tam = Math.max(1, tamanio);
  const totalPaginas = Math.max(1, Math.ceil(lista.length / tam));
  const pag = Math.min(Math.max(1, pagina), totalPaginas);
  const inicio = (pag - 1) * tam;
  return {
    items: lista.slice(inicio, inicio + tam),
    total: lista.length,
    pagina: pag,
    tamanio: tam,
  };
}

function normalizar(valor: string | null | undefined): string {
  return (valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function esperar(ms: number): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, ms));
}
