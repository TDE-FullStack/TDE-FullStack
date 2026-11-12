import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <nav class="bg-slate-900 text-slate-100 shadow-sm" *ngIf="authService.currentUser$ | async as user">
      <div class="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <a routerLink="/dashboard" class="font-bold text-lg text-white tracking-tight">
          Avaliações Acadêmicas
        </a>

        <div class="flex items-center gap-5 text-sm font-medium">
          <a routerLink="/dashboard" routerLinkActive="text-white font-semibold" class="text-slate-300 hover:text-white transition">Início</a>
          <a routerLink="/courses" routerLinkActive="text-white font-semibold" class="text-slate-300 hover:text-white transition">Cursos & Disciplinas</a>
          <a routerLink="/questions" routerLinkActive="text-white font-semibold" class="text-slate-300 hover:text-white transition">Questões</a>
          <a routerLink="/evaluations" routerLinkActive="text-white font-semibold" class="text-slate-300 hover:text-white transition">Avaliações</a>

          <ng-container *ngIf="user.tipo === 'admin'">
            <a routerLink="/users" routerLinkActive="text-white font-semibold" class="text-slate-300 hover:text-white transition">Usuários</a>
            <a routerLink="/templates" routerLinkActive="text-white font-semibold" class="text-slate-300 hover:text-white transition">Templates</a>
          </ng-container>
        </div>

        <div class="flex items-center gap-3 text-sm">
          <span class="bg-blue-600 text-white text-xs font-bold px-2 py-0.5 rounded uppercase">
            {{ user.tipo }}
          </span>
          <span class="text-slate-200 font-medium">{{ user.nome }}</span>
          <button (click)="authService.logout()" class="bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold px-3 py-1.5 rounded-md transition cursor-pointer">
            Sair
          </button>
        </div>
      </div>
    </nav>
  `
})
export class NavbarComponent {
  public authService = inject(AuthService);
}