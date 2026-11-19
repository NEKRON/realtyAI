import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/generator/containers/generator-page/generator-page.component').then(
        m => m.GeneratorPageComponent
      )
  },
  {
    path: '**',
    redirectTo: ''
  }
];
