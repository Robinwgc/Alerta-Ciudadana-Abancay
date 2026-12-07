import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { A11yModule } from '@angular/cdk/a11y';
import {
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter } from 'rxjs/operators';
import { LucideAngularModule } from 'lucide-angular';
import {
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  Sun,
  X,
} from 'lucide-angular';
import { LogoComponent } from '../../../components/logo/logo';
import { obtenerEntidad } from '../../../shared/constants/report.constants';
import { ToastService } from '../../../shared/services/toast.service';
import { ThemeService } from '../../../services/theme.service';
import { ConsolaAuthService } from '../services/consola-auth.service';

@Component({
  selector: 'app-consola-layout',
  standalone: true,
  imports: [
    A11yModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    LucideAngularModule,
    LogoComponent,
  ],
  templateUrl: './consola-layout.html',
  styleUrl: './consola-layout.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsolaLayoutComponent {
  private readonly router = inject(Router);
  private readonly destruir = inject(DestroyRef);
  private readonly toast = inject(ToastService);
  private readonly media =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 63.99rem)')
      : null;

  readonly auth = inject(ConsolaAuthService);
  readonly tema = inject(ThemeService);

  private readonly botonMenu = viewChild<ElementRef<HTMLButtonElement>>('botonMenu');
  private readonly botonCerrarDrawer =
    viewChild<ElementRef<HTMLButtonElement>>('botonCerrarDrawer');
  private readonly contenidoPrincipal = viewChild<ElementRef<HTMLElement>>('contenidoPrincipal');

  readonly esMovil = signal(this.media?.matches ?? false);
  readonly drawerAbierto = signal(false);

  readonly operador = this.auth.operador;
  readonly esSuperAdmin = this.auth.esSuperAdmin;

  readonly iniciales = computed(() => {
    const nombre = (this.operador()?.nombre ?? '').trim();
    if (!nombre) return 'AC';

    return nombre
      .split(/\s+/)
      .slice(0, 2)
      .map((parte) => parte.charAt(0).toLocaleUpperCase('es-PE'))
      .join('');
  });

  readonly rolEtiqueta = computed(() =>
    this.operador()?.rol === 'SUPER_ADMIN' ? 'Super administrador' : 'Operador de entidad',
  );

  readonly entidadEtiqueta = computed(() =>
    obtenerEntidad(this.operador()?.entidadAsignada).etiqueta,
  );

  readonly Inbox = Inbox;
  readonly LayoutDashboard = LayoutDashboard;
  readonly LogOut = LogOut;
  readonly Menu = Menu;
  readonly Moon = Moon;
  readonly PanelLeftClose = PanelLeftClose;
  readonly Sun = Sun;
  readonly X = X;

  private readonly alCambiarMedia = (evento: MediaQueryListEvent): void => {
    this.esMovil.set(evento.matches);
    if (!evento.matches) this.drawerAbierto.set(false);
  };

  constructor() {
    this.media?.addEventListener('change', this.alCambiarMedia);

    this.destruir.onDestroy(() => {
      this.media?.removeEventListener('change', this.alCambiarMedia);
    });

    this.router.events
      .pipe(
        filter((evento) => evento instanceof NavigationEnd),
        takeUntilDestroyed(this.destruir),
      )
      .subscribe(() => {
        if (this.drawerAbierto()) {
          this.drawerAbierto.set(false);
          this.contenidoPrincipal()?.nativeElement.focus();
        }
      });

    effect((onCleanup) => {
      if (typeof document === 'undefined') return;
      if (!this.esMovil() || !this.drawerAbierto()) return;

      const anterior = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      onCleanup(() => {
        document.body.style.overflow = anterior;
      });
    });
  }

  @HostListener('document:keydown.escape')
  cerrarConEscape(): void {
    if (this.drawerAbierto()) {
      this.cerrarDrawer();
    }
  }

  abrirDrawer(): void {
    this.drawerAbierto.set(true);
    setTimeout(() => this.botonCerrarDrawer()?.nativeElement.focus(), 0);
  }

  cerrarDrawer(devolverFoco = true): void {
    if (!this.drawerAbierto()) return;
    this.drawerAbierto.set(false);

    if (devolverFoco) {
      this.botonMenu()?.nativeElement.focus();
    }
  }

  alternarTema(): void {
    this.tema.alternar();
  }

  cerrarSesion(): void {
    const nombre = this.operador()?.nombre.split(/\s+/)[0] ?? 'operador';
    this.drawerAbierto.set(false);
    this.auth.cerrarSesion();
    this.toast.informacion(
      'Sesión cerrada',
      `Hasta pronto, ${nombre}. La consola quedó bloqueada en este dispositivo.`,
    );
    void this.router.navigate(['/consola/login']);
  }
}
