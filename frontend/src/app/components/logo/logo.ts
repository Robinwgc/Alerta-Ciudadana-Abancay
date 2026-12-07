import { Component, input } from '@angular/core';

@Component({
  selector: 'app-logo',
  standalone: true,
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient [attr.id]="gradId" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop stop-color="#14b8a6" />
          <stop offset="0.55" stop-color="#0284c7" />
          <stop offset="1" stop-color="#6366f1" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="12" [attr.fill]="'url(#' + gradId + ')'" />
      <path
        d="M20 8.6l8.6 3.2v7.1c0 5-3.4 8.6-8.6 10.3-5.2-1.7-8.6-5.3-8.6-10.3v-7.1L20 8.6Z"
        stroke="white"
        stroke-width="2"
        stroke-linejoin="round"
      />
      <circle cx="20" cy="18.2" r="2.6" fill="white" />
      <path d="M20 26v-3.2" stroke="white" stroke-width="2" stroke-linecap="round" />
    </svg>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        flex-shrink: 0;
        line-height: 0;
        filter: drop-shadow(0 8px 18px rgba(20, 184, 166, 0.28));
      }
    `
  ]
})
export class LogoComponent {
  private static contador = 0;

  readonly size = input(40);
  readonly gradId = `logo-grad-${++LogoComponent.contador}`;
}
