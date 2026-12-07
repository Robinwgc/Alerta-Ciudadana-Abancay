import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'radar',
  },
  {
    path: 'radar',
    title: 'Radar ciudadano · Alerta Abancay',
    loadComponent: () =>
      import('./features/public/radar-publico/radar-publico-page').then(
        (modulo) => modulo.RadarPublicoPageComponent,
      ),
  },
  {
    path: 'reportar',
    title: 'Reportar incidencia · Alerta Abancay',
    loadComponent: () =>
      import('./features/public/reportar/reportar-page').then(
        (modulo) => modulo.ReportarPageComponent,
      ),
  },
  {
    path: 'consola',
    loadChildren: () =>
      import('./features/consola/consola.routes').then((modulo) => modulo.CONSOLA_ROUTES),
  },
  {
    path: 'clasico',
    title: 'Alerta Ciudadana Abancay',
    loadComponent: () =>
      import('./features/legacy/legacy-page').then((modulo) => modulo.LegacyPageComponent),
  },
  {
    path: '**',
    redirectTo: 'radar',
  },
];
