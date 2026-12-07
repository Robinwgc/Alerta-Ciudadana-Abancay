import { Injectable, computed, effect, signal } from '@angular/core';

export type Tema = 'claro' | 'oscuro';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly storageKey = 'alerta_abancay_tema';
  private readonly mediaQuery =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: light)')
      : null;

  readonly tema = signal<Tema>(this.temaInicial());
  readonly esOscuro = computed(() => this.tema() === 'oscuro');
  readonly etiquetaAccion = computed(() =>
    this.esOscuro() ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'
  );

  constructor() {
    effect(() => {
      const tema = this.tema();
      if (typeof document !== 'undefined') {
        const raiz = document.documentElement;
        raiz.setAttribute('data-theme', tema);
        raiz.classList.toggle('dark', tema === 'oscuro');
        raiz.classList.toggle('light', tema === 'claro');
        raiz.style.colorScheme = tema === 'oscuro' ? 'dark' : 'light';
        document
          .querySelector('meta[name="theme-color"]')
          ?.setAttribute('content', tema === 'oscuro' ? '#0b100c' : '#f8f7f3');
      }
    });

    this.mediaQuery?.addEventListener('change', (event) => {
      if (this.leerPreferenciaGuardada()) return;
      this.tema.set(event.matches ? 'claro' : 'oscuro');
    });
  }

  alternar(): void {
    const siguiente: Tema = this.esOscuro() ? 'claro' : 'oscuro';
    this.tema.set(siguiente);
    try {
      localStorage.setItem(this.storageKey, siguiente);
    } catch {
      // El almacenamiento puede estar deshabilitado; el cambio sigue aplicándose en la sesión.
    }
  }

  private temaInicial(): Tema {
    if (typeof window === 'undefined') return 'oscuro';
    const guardado = this.leerPreferenciaGuardada();
    if (guardado) return guardado;
    return this.mediaQuery?.matches ? 'claro' : 'oscuro';
  }

  private leerPreferenciaGuardada(): Tema | null {
    try {
      const valor = localStorage.getItem(this.storageKey);
      return valor === 'claro' || valor === 'oscuro' ? valor : null;
    } catch {
      return null;
    }
  }
}
