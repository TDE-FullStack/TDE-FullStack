import { Component, inject, signal } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { RouterOutlet, RouterModule, Router } from '@angular/router';
import { AuthService } from './core/services/auth.service';
import { UiFeedbackContainerComponent } from './shared/components/ui-feedback-container.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [AsyncPipe, RouterOutlet, RouterModule, UiFeedbackContainerComponent],
  template: `
    @if (authService.currentUser$ | async; as user) {
      @if (!isLoginRoute()) {
        <div class="min-h-screen flex bg-[#F8FAFC]">
          <aside class="w-64 bg-white border-r border-slate-200/80 hidden lg:flex flex-col justify-between fixed inset-y-0 left-0 z-30">
            <div>
              <div class="h-16 px-6 flex items-center gap-3 border-b border-slate-100">
                <div class="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-sm shadow-xs">
                  A
                </div>
                <span class="font-bold text-slate-900 tracking-tight text-base">AvaliaFlow</span>
              </div>
              
              <div class="px-4 py-6 space-y-6">
                <div>
                  <p class="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Gestão Acadêmica
                  </p>
                  <nav class="space-y-1">
                    <a routerLink="/dashboard" routerLinkActive="bg-blue-50/80 text-blue-600 font-semibold"
                      class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                        <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" />
                        <rect x="14" y="14" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" />
                      </svg>
                      <span>Dashboard</span>
                    </a>

                    <a routerLink="/courses" routerLinkActive="bg-blue-50/80 text-blue-600 font-semibold"
                      class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                      </svg>
                      <span>Cursos & Disciplinas</span>
                    </a>

                    <a routerLink="/questions" routerLinkActive="bg-blue-50/80 text-blue-600 font-semibold"
                      class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>Banco de Questões</span>
                    </a>

                    <a routerLink="/exams" routerLinkActive="bg-blue-50/80 text-blue-600 font-semibold"
                      class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <span>Avaliações</span>
                    </a>
                  </nav>
                </div>

                @if (authService.isAdmin()) {
                  <div>
                    <p class="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Administração
                    </p>
                    <nav class="space-y-1">
                      <a routerLink="/users" routerLinkActive="bg-blue-50/80 text-blue-600 font-semibold"
                        class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span>Usuários & Docentes</span>
                      </a>
                    </nav>
                  </div>
                }

                <div>
                  <p class="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Conta
                  </p>
                  <nav class="space-y-1">
                    <a routerLink="/profile" routerLinkActive="bg-blue-50/80 text-blue-600 font-semibold"
                      class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      <span>Meu Perfil</span>
                    </a>
                  </nav>
                </div>
              </div>
            </div>
            
            <div class="p-4 border-t border-slate-100">
              <button
                (click)="authService.logout()"
                class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-red-600 hover:bg-red-50 transition cursor-pointer">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span>Encerrar sessão</span>
              </button>
            </div>
          </aside>

          @if (mobileMenuOpen()) {
            <div (click)="fecharMenuMobile()" class="fixed inset-0 z-40 bg-slate-900/45 backdrop-blur-xs lg:hidden"></div>
            <aside class="fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200/80 flex flex-col justify-between lg:hidden shadow-2xl">
              <div>
                <div class="h-16 px-6 flex items-center justify-between border-b border-slate-100">
                  <div class="flex items-center gap-3">
                    <div class="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-sm shadow-xs">
                      A
                    </div>
                    <span class="font-bold text-slate-900 tracking-tight text-base">AvaliaFlow</span>
                  </div>
                  <button
                    type="button"
                    (click)="fecharMenuMobile()"
                    aria-label="Fechar menu de navegação"
                    class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer">
                    ✕
                  </button>
                </div>

                <div class="px-4 py-6 space-y-6">
                  <div>
                    <p class="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Gestão Acadêmica
                    </p>
                    <nav class="space-y-1">
                      <a routerLink="/dashboard" (click)="fecharMenuMobile()" routerLinkActive="bg-blue-50/80 text-blue-600 font-semibold"
                        class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                          <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" />
                          <rect x="14" y="14" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" />
                        </svg>
                        <span>Dashboard</span>
                      </a>

                      <a routerLink="/courses" (click)="fecharMenuMobile()" routerLinkActive="bg-blue-50/80 text-blue-600 font-semibold"
                        class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                        </svg>
                        <span>Cursos & Disciplinas</span>
                      </a>

                      <a routerLink="/questions" (click)="fecharMenuMobile()" routerLinkActive="bg-blue-50/80 text-blue-600 font-semibold"
                        class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>Banco de Questões</span>
                      </a>

                      <a routerLink="/exams" (click)="fecharMenuMobile()" routerLinkActive="bg-blue-50/80 text-blue-600 font-semibold"
                        class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <span>Avaliações</span>
                      </a>
                    </nav>
                  </div>

                  @if (authService.isAdmin()) {
                    <div>
                      <p class="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                        Administração
                      </p>
                      <nav class="space-y-1">
                        <a routerLink="/users" (click)="fecharMenuMobile()" routerLinkActive="bg-blue-50/80 text-blue-600 font-semibold"
                          class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition">
                          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                          <span>Usuários & Docentes</span>
                        </a>
                      </nav>
                    </div>
                  }

                  <div>
                    <p class="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Conta
                    </p>
                    <nav class="space-y-1">
                      <a routerLink="/profile" (click)="fecharMenuMobile()" routerLinkActive="bg-blue-50/80 text-blue-600 font-semibold"
                        class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        <span>Meu Perfil</span>
                      </a>
                    </nav>
                  </div>
                </div>
              </div>

              <div class="p-4 border-t border-slate-100">
                <button
                  type="button"
                  (click)="fecharMenuMobile(); authService.logout()"
                  class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-red-600 hover:bg-red-50 transition cursor-pointer">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  <span>Encerrar sessão</span>
                </button>
              </div>
            </aside>
          }
          
          <div class="flex-1 lg:pl-64 flex flex-col min-w-0">
            <header class="h-16 bg-white/80 backdrop-blur-md border-b border-slate-200/80 px-6 flex items-center justify-between sticky top-0 z-20">
              <div class="flex items-center gap-2 text-xs text-slate-400">
                <button
                  type="button"
                  (click)="mobileMenuOpen.set(true)"
                  aria-label="Abrir menu de navegação"
                  class="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer">
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
                <span class="lg:hidden font-bold text-slate-900 mr-2">AvaliaFlow</span>
              </div>
              
              <a routerLink="/profile" class="flex items-center gap-3 px-2.5 py-1.5 rounded-xl hover:bg-slate-100/80 transition">
                <div class="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold uppercase">
                  {{ user.nome.charAt(0) }}
                </div>
                <div class="leading-tight">
                  <p class="text-xs font-semibold text-slate-900">{{ user.nome }}</p>
                  <p class="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                    {{ user.tipo === 'admin' ? 'Administrador' : 'Docente / Autor' }}
                  </p>
                </div>
              </a>
            </header>
            
            <main class="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto">
              <router-outlet></router-outlet>
            </main>
          </div>
        </div>
      } @else {
        <router-outlet></router-outlet>
      }
    } @else {
      <router-outlet></router-outlet>
    }

    <app-ui-feedback-container />
  `
})
export class App {
  public authService = inject(AuthService);
  private router = inject(Router);
  mobileMenuOpen = signal(false);

  fecharMenuMobile(): void {
    this.mobileMenuOpen.set(false);
  }

  isLoginRoute(): boolean {
    return this.router.url.startsWith('/login');
  }
}