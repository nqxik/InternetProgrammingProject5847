import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'catalog' },

  { path: 'catalog', loadComponent: () => import('./pages/catalog/catalog.page').then(m => m.CatalogPage) },
  { path: 'cars/:id', loadComponent: () => import('./pages/car-details/car-details.page').then(m => m.CarDetailsPage) },
  { path: 'compare', loadComponent: () => import('./pages/compare/compare.page').then(m => m.ComparePage) },
  { path: 'add', loadComponent: () => import('./pages/add-car/add-car.page').then(m => m.AddCarPage) },

  { path: '**', redirectTo: 'catalog' }
];
