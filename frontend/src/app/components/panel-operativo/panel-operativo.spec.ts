import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { PanelOperativoComponent } from './panel-operativo';

describe('Navegación lateral móvil', () => {
  it('abre el panel y lo cierra al seleccionar una sección o pulsar Escape', async () => {
    await TestBed.configureTestingModule({
      imports: [PanelOperativoComponent],
      providers: [provideHttpClient()]
    }).compileComponents();
    const fixture = TestBed.createComponent(PanelOperativoComponent);
    fixture.componentInstance.sesion.set({
      token: 'prueba', id: 1, nombre: 'Operador', email: 'prueba@example.invalid',
      rol: 'SUPER_ADMIN', entidadAsignada: 'TODAS'
    });
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    const sidebar = element.querySelector('.sidebar')!;
    const open = element.querySelector<HTMLButtonElement>('.drawer-open')!;
    open.click();
    fixture.detectChanges();
    expect(sidebar.classList.contains('drawer-opened')).toBe(true);
    expect(open.getAttribute('aria-expanded')).toBe('true');
    (element.querySelectorAll<HTMLButtonElement>('.sidebar-nav button')[1]).click();
    fixture.detectChanges();
    expect(sidebar.classList.contains('drawer-opened')).toBe(false);
    open.click();
    fixture.detectChanges();
    element.querySelector<HTMLButtonElement>('.drawer-backdrop')!.click();
    fixture.detectChanges();
    expect(sidebar.classList.contains('drawer-opened')).toBe(false);
    open.click();
    fixture.detectChanges();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(sidebar.classList.contains('drawer-opened')).toBe(false);
    fixture.destroy();
  });
});
