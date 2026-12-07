import { Directive, ElementRef, OnDestroy, afterNextRender, inject, input } from '@angular/core';
import autoAnimate from '@formkit/auto-animate';
import type { AnimationController, AutoAnimateOptions } from '@formkit/auto-animate';

const DURACION_ANIMACION = 250;

/**
 * Aplica @formkit/auto-animate al elemento anfitrión.
 *
 * Uso:
 *   <div [appAutoAnimate]="true">...</div>
 *   <ul [appAutoAnimate]="{ duration: 150, easing: 'ease-out' }">...</ul>
 *   <div [appAutoAnimate]="false">...</div>
 */
@Directive({
  selector: '[appAutoAnimate]',
  standalone: true
})
export class AutoAnimateDirective implements OnDestroy {
  readonly opciones = input<boolean | Partial<AutoAnimateOptions>>(true, {
    alias: 'appAutoAnimate'
  });

  private readonly anfitrion = inject<ElementRef<HTMLElement>>(ElementRef);
  private controlador?: AnimationController;

  constructor() {
    afterNextRender(() => this.iniciar());
  }

  ngOnDestroy(): void {
    this.controlador?.disable();
    this.controlador = undefined;
  }

  private iniciar(): void {
    const opciones = this.opciones();
    if (opciones === false) return;

    const prefiereMenosMovimiento =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefiereMenosMovimiento) return;

    const configuracion =
      opciones === true
        ? { duration: DURACION_ANIMACION, easing: 'ease-in-out' as const }
        : opciones;

    this.controlador = autoAnimate(this.anfitrion.nativeElement, configuracion);
  }
}
