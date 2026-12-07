import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  CircleAlert,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  Moon,
  ShieldCheck,
  Sun,
  UserRound,
} from 'lucide-angular';
import { LogoComponent } from '../../../components/logo/logo';
import { ToastService } from '../../../shared/services/toast.service';
import { ThemeService } from '../../../services/theme.service';
import { CREDENCIALES_MOCK } from '../data/consola.mock';
import { ConsolaAuthService } from '../services/consola-auth.service';

@Component({
  selector: 'app-consola-login-page',
  standalone: true,
  imports: [RouterLink, LucideAngularModule, LogoComponent],
  templateUrl: './consola-login-page.html',
  styleUrl: './consola-login-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsolaLoginPageComponent {
  private readonly auth = inject(ConsolaAuthService);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  readonly tema = inject(ThemeService);

  private readonly usuarioInput = viewChild<ElementRef<HTMLInputElement>>('usuarioInput');

  readonly usuario = signal('');
  readonly password = signal('');
  readonly mostrarPassword = signal(false);
  readonly error = signal<string | null>(null);
  readonly enviado = signal(false);

  readonly cargando = this.auth.cargando;
  readonly modoDemo = this.auth.modoDemo;

  readonly credencialesDemo = CREDENCIALES_MOCK.map((credencial) => ({
    etiqueta:
      credencial.operador.rol === 'SUPER_ADMIN' ? 'Super admin' : 'Operador de entidad',
    usuario: credencial.usuario,
    password: credencial.password,
    entidad: credencial.operador.entidadAsignada,
  }));

  readonly ArrowLeft = ArrowLeft;
  readonly ArrowRight = ArrowRight;
  readonly BadgeCheck = BadgeCheck;
  readonly Building2 = Building2;
  readonly CircleAlert = CircleAlert;
  readonly Eye = Eye;
  readonly EyeOff = EyeOff;
  readonly KeyRound = KeyRound;
  readonly LoaderCircle = LoaderCircle;
  readonly LockKeyhole = LockKeyhole;
  readonly Moon = Moon;
  readonly ShieldCheck = ShieldCheck;
  readonly Sun = Sun;
  readonly UserRound = UserRound;

  private readonly returnUrl = this.validarRetorno(
    this.ruta.snapshot.queryParamMap.get('returnUrl'),
  );

  async enviar(evento: Event): Promise<void> {
    evento.preventDefault();
    if (this.cargando()) return;

    this.enviado.set(true);
    this.error.set(null);

    if (!this.usuario().trim() || !this.password()) {
      this.error.set('Ingresa tu usuario y contraseña para continuar.');
      return;
    }

    try {
      const sesion = await this.auth.iniciarSesion(this.usuario(), this.password());
      const nombre = sesion.operador.nombre.split(/\s+/)[0] || 'operador';
      this.toast.exito(
        `Bienvenido, ${nombre}`,
        `Sesión iniciada en la consola institucional como ${sesion.operador.rol === 'SUPER_ADMIN' ? 'super administrador' : 'operador de entidad'}.`,
      );
      await this.router.navigateByUrl(this.returnUrl);
    } catch (error) {
      this.password.set('');
      this.error.set(
        error instanceof Error
          ? error.message
          : 'No pudimos iniciar sesión. Inténtalo nuevamente.',
      );
    }
  }

  usarCredencialDemo(usuario: string, password: string): void {
    this.usuario.set(usuario);
    this.password.set(password);
    this.error.set(null);
    this.enviado.set(false);
    this.usuarioInput()?.nativeElement.focus();
  }

  alternarPassword(): void {
    this.mostrarPassword.update((valor) => !valor);
  }

  actualizarUsuario(evento: Event): void {
    this.usuario.set(valorDeInput(evento));
  }

  actualizarPassword(evento: Event): void {
    this.password.set(valorDeInput(evento));
  }

  private validarRetorno(valor: string | null): string {
    if (!valor) return '/consola/bandeja';
    if (!valor.startsWith('/consola')) return '/consola/bandeja';
    if (valor.startsWith('/consola/login')) return '/consola/bandeja';
    return valor;
  }
}

function valorDeInput(evento: Event): string {
  return (evento.target as HTMLInputElement | null)?.value ?? '';
}
