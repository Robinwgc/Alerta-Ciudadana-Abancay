import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { ToastService } from '../../../shared/services/toast.service';
import { ConsolaAuthService } from '../services/consola-auth.service';

/** Protege todas las rutas internas y conserva el destino solicitado. */
export const consolaAuthGuard: CanActivateFn = (_ruta, estado) => {
  const auth = inject(ConsolaAuthService);
  const router = inject(Router);

  if (auth.estaAutenticado()) return true;

  return router.createUrlTree(['/consola/login'], {
    queryParams: { returnUrl: estado.url },
  });
};

/** Evita que un operador con sesión vuelva al formulario de acceso. */
export const consolaInvitadoGuard: CanActivateFn = () => {
  const auth = inject(ConsolaAuthService);
  const router = inject(Router);

  return auth.estaAutenticado() ? router.createUrlTree(['/consola/bandeja']) : true;
};

/** Control Central es exclusivo del rol SUPER_ADMIN. */
export const consolaSuperAdminGuard: CanActivateFn = (_ruta, estado) => {
  const auth = inject(ConsolaAuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  if (!auth.estaAutenticado()) {
    return router.createUrlTree(['/consola/login'], {
      queryParams: { returnUrl: estado.url },
    });
  }

  if (auth.esSuperAdmin()) return true;

  toast.aviso(
    'Acceso restringido',
    'Control Central está reservado para el rol SUPER_ADMIN. Te llevamos a tu bandeja operativa.',
  );
  return router.createUrlTree(['/consola/bandeja']);
};
