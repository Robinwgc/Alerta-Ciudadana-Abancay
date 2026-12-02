import { Injectable } from '@angular/core';
import Swal from 'sweetalert2';

@Injectable({
  providedIn: 'root'
})
export class AlertaModalService {
  private readonly baseConfig = {
    background: '#1e293b',
    color: '#f8fafc',
    confirmButtonColor: '#2563eb',
    cancelButtonColor: '#475569'
  };

  mostrarExito(titulo: string, mensaje: string, detalle?: string): void {
    Swal.fire({
      ...this.baseConfig,
      icon: 'success',
      title: titulo,
      html: detalle
        ? `<p style="margin:0 0 8px 0;">${this.escapar(mensaje)}</p>
           <div style="padding:10px;border-radius:8px;background:#0f172a;border:1px solid #334155;font-size:0.85rem;color:#94a3b8;">
             ${this.escapar(detalle)}
           </div>`
        : this.escapar(mensaje),
      confirmButtonText: 'Entendido'
    });
  }

  mostrarError(titulo: string, mensaje: string, detalle?: string): void {
    Swal.fire({
      ...this.baseConfig,
      icon: 'error',
      title: titulo,
      html: detalle
        ? `<p style="margin:0 0 8px 0;">${this.escapar(mensaje)}</p>
           <small style="color:#fca5a5;">${this.escapar(detalle)}</small>`
        : this.escapar(mensaje),
      confirmButtonText: 'Cerrar'
    });
  }

  async confirmarAccion(titulo: string, mensaje: string, textoConfirmar = 'Sí, continuar'): Promise<boolean> {
    const res = await Swal.fire({
      ...this.baseConfig,
      icon: 'question',
      title: titulo,
      text: mensaje,
      showCancelButton: true,
      confirmButtonText: textoConfirmar,
      cancelButtonText: 'Cancelar'
    });
    return res.isConfirmed;
  }

  private escapar(texto: string): string {
    return (texto || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}