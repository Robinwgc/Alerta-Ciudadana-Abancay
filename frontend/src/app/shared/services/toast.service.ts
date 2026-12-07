import { Injectable } from '@angular/core';
import { toast } from 'ngx-sonner';
import type { ExternalToast } from 'ngx-sonner';

export interface MensajesPromesa<T> {
  cargando: string;
  exito: string | ((resultado: T) => string);
  error: string | ((error: unknown) => string);
}

/**
 * Fachada de ngx-sonner con textos y duraciones coherentes con el sistema.
 * Recuerda montar <ngx-sonner-toaster /> una sola vez en el shell.
 */
@Injectable({ providedIn: 'root' })
export class ToastService {
  exito(mensaje: string, descripcion?: string, opciones?: ExternalToast): string | number {
    return toast.success(mensaje, this.componer(descripcion, 4500, opciones));
  }

  error(mensaje: string, descripcion?: string, opciones?: ExternalToast): string | number {
    return toast.error(mensaje, this.componer(descripcion, 7000, opciones));
  }

  aviso(mensaje: string, descripcion?: string, opciones?: ExternalToast): string | number {
    return toast.warning(mensaje, this.componer(descripcion, 6000, opciones));
  }

  informacion(mensaje: string, descripcion?: string, opciones?: ExternalToast): string | number {
    return toast.info(mensaje, this.componer(descripcion, 5000, opciones));
  }

  cargando(mensaje: string, descripcion?: string, opciones?: ExternalToast): string | number {
    return toast.loading(mensaje, this.componer(descripcion, Infinity, opciones));
  }

  descartar(id?: string | number): string | number | undefined {
    return toast.dismiss(id);
  }

  /** Muestra carga, éxito y error alrededor de una promesa sin bloquearla. */
  promesa<T>(tarea: Promise<T>, mensajes: MensajesPromesa<T>): Promise<T> {
    toast.promise(tarea, {
      loading: mensajes.cargando,
      success: mensajes.exito,
      error: mensajes.error
    });
    return tarea;
  }

  private componer(
    descripcion: string | undefined,
    duration: number,
    opciones: ExternalToast | undefined
  ): ExternalToast {
    return {
      closeButton: true,
      duration,
      ...(descripcion ? { description: descripcion } : {}),
      ...opciones
    };
  }
}
