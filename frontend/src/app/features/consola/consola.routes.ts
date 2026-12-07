import type { Routes } from '@angular/router';
import {
  consolaAuthGuard,
  consolaInvitadoGuard,
  consolaSuperAdminGuard,
} from './guards/consola-auth.guard';

/**
 * Rutas lazy de la consola operativa.
 * El layout solo se descarga tras autenticarse; el login queda fuera del shell.
 */
export const CONSOLA_ROUTES: Routes = [
  {
    path: 'login',
    title: 'Acceso institucional · Alerta Abancay',
    canActivate: [consolaInvitadoGuard],
    loadComponent: () =>
      import('./login/consola-login-page').then((modulo) => modulo.ConsolaLoginPageComponent),
  },
  {
    path: '',
    canActivate: [consolaAuthGuard],
    loadComponent: () =>
      import('./layout/consola-layout').then((modulo) => modulo.ConsolaLayoutComponent),
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'bandeja',
      },
      {
        path: 'bandeja',
        title: 'Bandeja operativa · Alerta Abancay',
        loadComponent: () =>
          import('./bandeja/consola-bandeja-page').then(
            (modulo) => modulo.ConsolaBandejaPageComponent,
          ),
      },
      {
        path: 'control-central',
        title: 'Control Central · Alerta Abancay',
        canActivate: [consolaSuperAdminGuard],
        loadComponent: () =>
          import('./control-central/control-central-page').then(
            (modulo) => modulo.ControlCentralPageComponent,
          ),
      },
    ],
  },
];
