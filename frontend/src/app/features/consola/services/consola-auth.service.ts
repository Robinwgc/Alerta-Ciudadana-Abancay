import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { LoginResponse } from '../../../models/alerta.models';
import { AlertaService } from '../../../services/alerta.service';
import { CREDENCIALES_MOCK } from '../data/consola.mock';
import type { OperadorConsola, SesionConsola } from '../models/consola.models';

/**
 * PUNTO DE CONEXIÓN CON EL BACKEND
 * -------------------------------------------------------------------------
 * El backend actual expone `POST /api/auth/login` y devuelve `LoginResponse`.
 * Mientras no esté levantado se usa el mock tipado. Para conectar la sesión
 * real, cambia `USAR_MOCK` a false: el servicio reutiliza `AlertaService.login`
 * y guarda exactamente el mismo contrato (token + operador).
 *
 * Si el backend cambia el contrato, ajusta `mapearRespuesta` y conserva la
 * interfaz `SesionConsola`; la UI no necesita cambios.
 */
const USAR_MOCK = false;

const CLAVE_SESION = 'alerta_abancay_consola_sesion';

@Injectable({ providedIn: 'root' })
export class ConsolaAuthService {
  private readonly alerta = inject(AlertaService);

  readonly sesion = signal<SesionConsola | null>(this.leerSesion());
  readonly cargando = signal(false);

  readonly operador = computed(() => this.sesion()?.operador ?? null);
  readonly estaAutenticado = computed(() => this.sesion() !== null);
  readonly esSuperAdmin = computed(() => this.sesion()?.operador.rol === 'SUPER_ADMIN');
  readonly entidadOperador = computed(() => this.sesion()?.operador.entidadAsignada ?? null);
  readonly modoDemo = USAR_MOCK;

  async iniciarSesion(usuario: string, password: string): Promise<SesionConsola> {
    if (this.cargando()) {
      throw new Error('Ya hay un acceso en curso.');
    }

    const usuarioLimpio = usuario.trim();

    if (!usuarioLimpio || !password) {
      throw new Error('Ingresa tu usuario y contraseña para continuar.');
    }

    this.cargando.set(true);

    try {
      const sesion = USAR_MOCK
        ? await this.iniciarSesionDemo(usuarioLimpio, password)
        : await this.iniciarSesionReal(usuarioLimpio, password);

      this.sesion.set(sesion);
      this.guardarSesion(sesion);
      return sesion;
    } finally {
      this.cargando.set(false);
    }
  }

  cerrarSesion(): void {
    this.sesion.set(null);
    try {
      localStorage.removeItem(CLAVE_SESION);
    } catch {
      // El cierre de sesión debe funcionar aunque el almacenamiento esté bloqueado.
    }
  }

  /** Se invoca cuando una llamada autenticada recibe 401. */
  manejarSesionExpirada(): void {
    this.cerrarSesion();
  }

  private async iniciarSesionDemo(usuario: string, password: string): Promise<SesionConsola> {
    await esperar(750);

    const credencial = CREDENCIALES_MOCK.find(
      (item) =>
        item.usuario.toLowerCase() === usuario.toLowerCase() && item.password === password,
    );

    if (!credencial) {
      throw new Error(
        'Usuario o contraseña incorrectos. Revisa tus datos e inténtalo nuevamente.',
      );
    }

    return {
      token: `demo-${credencial.operador.rol.toLowerCase()}-${Date.now()}`,
      operador: { ...credencial.operador },
      iniciadaEn: new Date().toISOString(),
    };
  }

  private async iniciarSesionReal(usuario: string, password: string): Promise<SesionConsola> {
    try {
      const respuesta = await firstValueFrom(this.alerta.login(usuario, password));
      return this.mapearRespuesta(respuesta);
    } catch (error) {
      if (esErrorHttp(error) && (error.status === 401 || error.status === 403)) {
        throw new Error('Las credenciales no son válidas o tu cuenta no tiene acceso a la consola.');
      }
      throw new Error(
        'No pudimos conectar con el servidor institucional. Verifica tu conexión e inténtalo de nuevo.',
      );
    }
  }

  private mapearRespuesta(respuesta: LoginResponse): SesionConsola {
    const operador: OperadorConsola = {
      id: respuesta.id,
      nombre: respuesta.nombre,
      email: respuesta.email,
      rol: respuesta.rol,
      entidadAsignada: respuesta.entidadAsignada,
    };

    return {
      token: respuesta.token,
      operador,
      iniciadaEn: new Date().toISOString(),
    };
  }

  private leerSesion(): SesionConsola | null {
    try {
      const guardada = localStorage.getItem(CLAVE_SESION);
      if (!guardada) return null;

      const sesion = JSON.parse(guardada) as SesionConsola;
      if (!sesion?.token || !sesion?.operador?.rol) {
        localStorage.removeItem(CLAVE_SESION);
        return null;
      }

      return sesion;
    } catch {
      return null;
    }
  }

  private guardarSesion(sesion: SesionConsola): void {
    try {
      localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
    } catch {
      // La sesión sigue activa en memoria durante esta pestaña.
    }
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
