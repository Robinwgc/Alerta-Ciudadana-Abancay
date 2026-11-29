import { Component, OnInit, inject, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AlertaService } from '../../services/alerta.service';
import { LoginResponse, ReporteDetalle } from '../../models/alerta.models';

@Component({
  selector: 'app-panel-operativo',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './panel-operativo.html',
  styleUrl: './panel-operativo.css'
})
export class PanelOperativoComponent implements OnInit {
  private readonly alertaService = inject(AlertaService);
  readonly sesionCambiada = output<LoginResponse | null>();

  readonly sesion = signal<LoginResponse | null>(null);
  readonly loginEmail = signal('pnp@alertaabancay.pe');
  readonly loginPassword = signal('Pnp2026!');
  readonly errorLogin = signal<string | null>(null);
  readonly cargandoLogin = signal(false);

  readonly reportes = signal<ReporteDetalle[]>([]);
  readonly filtroEntidad = signal('TODAS');
  readonly notasPorReporte = signal<Record<number, string>>({});

  ngOnInit(): void {
    const saved = localStorage.getItem('alerta_abancay_sesion');
    if (saved) {
      try {
        const parsed: LoginResponse = JSON.parse(saved);
        this.sesion.set(parsed);
        this.sesionCambiada.emit(parsed);
        this.cargarBandeja();
      } catch {
        localStorage.removeItem('alerta_abancay_sesion');
      }
    }
  }

  usarCuentaDemo(email: string, password: string): void {
    this.loginEmail.set(email);
    this.loginPassword.set(password);
    this.iniciarSesion();
  }

  iniciarSesion(): void {
    this.cargandoLogin.set(true);
    this.errorLogin.set(null);

    this.alertaService.login(this.loginEmail(), this.loginPassword()).subscribe({
      next: (resp) => {
        this.sesion.set(resp);
        this.sesionCambiada.emit(resp);
        localStorage.setItem('alerta_abancay_sesion', JSON.stringify(resp));
        this.cargandoLogin.set(false);
        this.cargarBandeja();
      },
      error: (err) => {
        this.cargandoLogin.set(false);
        this.errorLogin.set(err?.error?.error || 'Credenciales inválidas');
      }
    });
  }

  cerrarSesion(): void {
    this.sesion.set(null);
    this.sesionCambiada.emit(null);
    this.reportes.set([]);
    localStorage.removeItem('alerta_abancay_sesion');
  }

  cargarBandeja(): void {
    const s = this.sesion();
    if (!s) return;

    const entidad = s.rol === 'SUPER_ADMIN' ? this.filtroEntidad() : undefined;
    this.alertaService.listarOperativos(s.token, entidad).subscribe({
      next: (lista) => {
        this.reportes.set(lista);
        const mapa: Record<number, string> = { ...this.notasPorReporte() };
        for (const r of lista) {
          if (mapa[r.id] === undefined) {
            mapa[r.id] = r.notaAtencion || '';
          }
        }
        this.notasPorReporte.set(mapa);
      },
      error: (err) => {
        if (err?.status === 401) {
          this.cerrarSesion();
        }
      }
    });
  }

  actualizarNota(id: number, texto: string): void {
    this.notasPorReporte.update((prev) => ({ ...prev, [id]: texto }));
  }

  cambiarEstado(id: number, nuevoEstado: string): void {
    const s = this.sesion();
    if (!s) return;

    const nota = this.notasPorReporte()[id] || '';
    this.alertaService.actualizarEstado(s.token, id, nuevoEstado, nota).subscribe({
      next: () => this.cargarBandeja()
    });
  }

  formatearEtiqueta(valor: string): string {
    return valor.replace(/_/g, ' ');
  }
}