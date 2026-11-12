import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="max-w-6xl mx-auto p-6 space-y-6" *ngIf="authService.currentUser$ | async as user">
      <div class="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
        <h1 class="text-2xl font-bold text-slate-900">Olá, {{ user.nome }}!</h1>
        <p class="text-slate-600 mt-1">
          Perfil de acesso:
          <span class="font-semibold text-blue-600">
            {{ user.tipo === 'admin' ? 'Administrador' : 'Autor / Docente' }}
          </span>
        </p>
        <p class="text-sm text-slate-400 mt-0.5">{{ user.email }}</p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <h3 class="text-lg font-bold text-slate-800 mb-4">Seus Cursos Vinculados</h3>
          <ul *ngIf="user.cursos && user.cursos.length > 0; else semCursos" class="divide-y divide-slate-100">
            <li *ngFor="let c of user.cursos" class="py-2.5 text-sm text-slate-700 font-medium">
              {{ c.nome }}
            </li>
          </ul>
          <ng-template #semCursos>
            <p class="text-sm text-slate-400">Nenhum curso vinculado diretamente.</p>
          </ng-template>
        </div>

        <div class="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <h3 class="text-lg font-bold text-slate-800 mb-4">Suas Disciplinas Vinculadas</h3>
          <ul *ngIf="user.disciplinas && user.disciplinas.length > 0; else semDisc" class="divide-y divide-slate-100">
            <li *ngFor="let d of user.disciplinas" class="py-2.5 text-sm text-slate-700 font-medium">
              {{ d.nome }}
            </li>
          </ul>
          <ng-template #semDisc>
            <p class="text-sm text-slate-400">Nenhuma disciplina vinculada.</p>
          </ng-template>
        </div>
      </div>
    </div>
  `
})
export class DashboardComponent {
  public authService = inject(AuthService);
}