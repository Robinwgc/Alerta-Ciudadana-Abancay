import { Injectable } from '@angular/core';
import Swal from 'sweetalert2';

@Injectable({
  providedIn: 'root'
})
export class AlertaModalService {
  private readonly clases = {
    popup: 'alerta-swal-popup',
    title: 'alerta-swal-title',
    htmlContainer: 'alerta-swal-html',
    confirmButton: 'alerta-swal-confirm',
    cancelButton: 'alerta-swal-cancel'
  };

  mostrarExito(titulo: string, mensaje: string, detalle?: string): void {
    Swal.fire({
      icon: 'success',
      title: titulo,
      html: detalle
        ? `<p class="swal-mensaje">${this.escapar(mensaje)}</p>
           <div class="swal-detalle">${this.escapar(detalle)}</div>`
        : `<p class="swal-mensaje">${this.escapar(mensaje)}</p>`,
      confirmButtonText: 'Entendido',
      buttonsStyling: false,
      customClass: this.clases
    });
  }

  mostrarError(titulo: string, mensaje: string, detalle?: string): void {
    Swal.fire({
      icon: 'error',
      title: titulo,
      html: detalle
        ? `<p class="swal-mensaje">${this.escapar(mensaje)}</p>
           <p class="swal-detalle-error">${this.escapar(detalle)}</p>`
        : `<p class="swal-mensaje">${this.escapar(mensaje)}</p>`,
      confirmButtonText: 'Cerrar',
      buttonsStyling: false,
      customClass: this.clases
    });
  }

  async confirmarAccion(
    titulo: string,
    mensaje: string,
    textoConfirmar = 'Sí, continuar'
  ): Promise<boolean> {
    const res = await Swal.fire({
      icon: 'question',
      title: titulo,
      text: mensaje,
      showCancelButton: true,
      confirmButtonText: textoConfirmar,
      cancelButtonText: 'Cancelar',
      buttonsStyling: false,
      customClass: this.clases,
      reverseButtons: true
    });
    return res.isConfirmed;
  }

  private escapar(texto: string): string {
    return (texto || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
