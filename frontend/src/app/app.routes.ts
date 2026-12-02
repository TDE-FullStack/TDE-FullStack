import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: 'login', canActivate: [guestGuard], loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent) },
  { path: 'dashboard', canActivate: [authGuard], loadComponent: () => import('./pages/dashboard/dashboard.component').then(m => m.DashboardComponent) },
  { path: 'courses', canActivate: [authGuard], loadComponent: () => import('./pages/courses/courses.component').then(m => m.CoursesComponent) },
  { path: 'questions', canActivate: [authGuard], loadComponent: () => import('./pages/questions/questions.component').then(m => m.QuestionsComponent) },
  { path: 'exams', canActivate: [authGuard], loadComponent: () => import('./pages/exams/exams.component').then(m => m.ExamsComponent) },
  { path: 'users', canActivate: [authGuard, adminGuard], loadComponent: () => import('./pages/users/users.component').then(m => m.UsersComponent) },
  { path: 'profile', canActivate: [authGuard], loadComponent: () => import('./pages/profile/profile.component').then(m => m.ProfileComponent) },
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: '**', redirectTo: 'dashboard' }
];