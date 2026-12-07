import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { providePrimeNG } from 'primeng/config';
import { provideCacheableAnimationLoader, provideLottieOptions } from 'ngx-lottie';
import { AlertaPreset } from './core/theme/alerta-preset';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    provideAnimationsAsync(),
    provideRouter(
      routes,
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
    ),

    providePrimeNG({
      theme: {
        preset: AlertaPreset,
        options: {
          darkModeSelector: '.dark',
        },
      },
      ripple: true,
      inputVariant: 'outlined',
    }),

    // lottie-web se descarga solo cuando exista un componente <ng-lottie>.
    provideLottieOptions({
      player: () => import('lottie-web'),
    }),
    provideCacheableAnimationLoader(),
  ],
};
