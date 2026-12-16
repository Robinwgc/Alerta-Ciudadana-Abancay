import { TestBed } from '@angular/core/testing';
import { FiltrosRadarComponent } from './filtros-radar';

describe('Filtros del radar', () => {
  it('muestra los sectores y comunica los cambios al radar', async () => {
    await TestBed.configureTestingModule({ imports: [FiltrosRadarComponent] }).compileComponents();
    const fixture = TestBed.createComponent(FiltrosRadarComponent);
    fixture.componentInstance.sectores = ['Tamburco', 'Patibamba'];
    const cambios: unknown[] = [];
    fixture.componentInstance.filtroCambiado.subscribe(cambio => cambios.push(cambio));
    fixture.detectChanges();
    const sector: HTMLSelectElement = fixture.nativeElement.querySelector('#filtro-sector');
    expect(Array.from(sector.options).map(opcion => opcion.value)).toEqual(['', 'Tamburco', 'Patibamba']);
    sector.value = 'Tamburco';
    sector.dispatchEvent(new Event('change'));
    expect(cambios).toEqual([{ campo: 'sector', valor: 'Tamburco' }]);
    fixture.destroy();
  });
});
