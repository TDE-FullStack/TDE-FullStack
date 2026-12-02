import { Component, OnInit, inject, signal } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { AcademicService } from '../../core/services/academic.service';
import { QuestionService } from '../../core/services/question.service';
import { EvaluationService } from '../../core/services/evaluation.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [AsyncPipe, RouterModule],
  template: `
    @if (authService.currentUser$ | async; as user) {
      <div class="space-y-8">
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div class="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-blue-600 mb-1">
              <span class="w-2 h-2 rounded-full bg-blue-600"></span>
              <span>Painel Acadêmico</span>
            </div>
            <h1 class="text-2xl font-bold tracking-tight text-slate-900">
              Olá, {{ user.nome }} <span class="text-sm font-normal text-slate-400">({{ user.email }})</span>
            </h1>
            <p class="text-sm text-slate-500 mt-0.5">
              Visão consolidada da estrutura curricular, banco de questões e avaliações cadastradas.
            </p>
          </div>

          <div class="flex items-center gap-2.5">
            <a routerLink="/courses" class="px-4 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs transition">
              Ver Grade Curricular
            </a>
            @if (user.tipo !== 'admin') {
              <a routerLink="/questions" class="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-xs transition">
                + Nova Questão
              </a>
            }
          </div>
        </div>
        
        <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <div class="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs flex flex-col justify-between gap-4">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Cursos Ativos</span>
              <span class="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5" />
                </svg>
              </span>
            </div>
            <div>
              @if (!loadingCursos()) {
                <div class="flex items-baseline gap-2">
                  <span class="text-2xl font-bold text-slate-900">{{ totalCursos() }}</span>
                  <span class="text-xs text-slate-400">cadastrados</span>
                </div>
                @if (user.tipo !== 'admin') {
                  <div class="mt-3 flex items-center justify-between text-[11px]">
                    <span class="bg-blue-50 text-blue-700 font-semibold px-2 py-0.5 rounded-full">
                      {{ user.cursos?.length || 0 }} vinculados a você
                    </span>
                  </div>
                } @else {
                  <div class="mt-3 text-[11px] text-slate-400">
                    Catálogo institucional completo
                  </div>
                }
              } @else {
                <div class="animate-pulse space-y-3">
                  <div class="flex items-baseline gap-2">
                    <div class="h-7 w-12 bg-slate-200 rounded-lg"></div>
                    <div class="h-3.5 w-16 bg-slate-100 rounded"></div>
                  </div>
                  <div class="h-5 w-32 bg-slate-100 rounded-full"></div>
                </div>
              }
            </div>
          </div>

          <div class="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs flex flex-col justify-between gap-4">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Disciplinas</span>
              <span class="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </span>
            </div>
            <div>
              @if (!loadingDisciplinas()) {
                <div class="flex items-baseline gap-2">
                  <span class="text-2xl font-bold text-slate-900">{{ totalDisciplinas() }}</span>
                  <span class="text-xs text-slate-400">matérias</span>
                </div>
                @if (user.tipo !== 'admin') {
                  <div class="mt-3 flex items-center justify-between text-[11px]">
                    <span class="bg-indigo-50 text-indigo-700 font-semibold px-2 py-0.5 rounded-full">
                      {{ user.disciplinas?.length || 0 }} sob sua docência
                    </span>
                  </div>
                } @else {
                  <div class="mt-3 text-[11px] text-slate-400">
                    Grade curricular ativa
                  </div>
                }
              } @else {
                <div class="animate-pulse space-y-3">
                  <div class="flex items-baseline gap-2">
                    <div class="h-7 w-12 bg-slate-200 rounded-lg"></div>
                    <div class="h-3.5 w-16 bg-slate-100 rounded"></div>
                  </div>
                  <div class="h-5 w-32 bg-slate-100 rounded-full"></div>
                </div>
              }
            </div>
          </div>

          <div class="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs flex flex-col justify-between gap-4">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Banco de Questões</span>
              <span class="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </span>
            </div>
            <div>
              @if (!loadingQuestoes()) {
                <div class="flex items-baseline gap-2">
                  <span class="text-2xl font-bold text-slate-900">{{ totalQuestoes() }}</span>
                  <span class="text-xs text-slate-400">itens</span>
                </div>
                <div class="mt-3 flex items-center justify-between text-[11px]">
                  <span class="bg-emerald-50 text-emerald-700 font-semibold px-2 py-0.5 rounded-full">
                    Disponíveis para provas
                  </span>
                </div>
              } @else {
                <div class="animate-pulse space-y-3">
                  <div class="flex items-baseline gap-2">
                    <div class="h-7 w-12 bg-slate-200 rounded-lg"></div>
                    <div class="h-3.5 w-16 bg-slate-100 rounded"></div>
                  </div>
                  <div class="h-5 w-32 bg-slate-100 rounded-full"></div>
                </div>
              }
            </div>
          </div>

          <div class="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs flex flex-col justify-between gap-4">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Avaliações Geradas</span>
              <span class="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </span>
            </div>
            <div>
              @if (!loadingAvaliacoes()) {
                <div class="flex items-baseline gap-2">
                  <span class="text-2xl font-bold text-slate-900">{{ totalAvaliacoes() }}</span>
                  <span class="text-xs text-slate-400">provas</span>
                </div>
                <div class="mt-3 flex items-center justify-between text-[11px]">
                  <span class="text-slate-400">Prontas para exportação PDF</span>
                </div>
              } @else {
                <div class="animate-pulse space-y-3">
                  <div class="flex items-baseline gap-2">
                    <div class="h-7 w-12 bg-slate-200 rounded-lg"></div>
                    <div class="h-3.5 w-16 bg-slate-100 rounded"></div>
                  </div>
                  <div class="h-5 w-32 bg-slate-100 rounded-full"></div>
                </div>
              }
            </div>
          </div>
        </div>

        @if (user.tipo !== 'admin') {
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div class="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
              <div class="flex items-center justify-between">
                <div>
                  <h2 class="text-base font-bold text-slate-900">Meus Cursos Vinculados</h2>
                  <p class="text-xs text-slate-400">Cursos associados ao seu perfil docente</p>
                </div>
                <a routerLink="/courses" class="text-xs font-semibold text-blue-600 hover:underline">Ver todos →</a>
              </div>

              @if (user.cursos && user.cursos.length > 0) {
                <ul class="divide-y divide-slate-100">
                  @for (c of user.cursos; track c.id) {
                    <li class="py-3 flex items-center justify-between text-sm">
                      <span class="font-medium text-slate-800">{{ c.nome }}</span>
                      <span class="text-xs font-mono text-slate-400 bg-slate-50 px-2 py-0.5 rounded">#{{ c.id }}</span>
                    </li>
                  }
                </ul>
              } @else {
                <div class="py-10 text-center text-xs text-slate-400 bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
                  Nenhum curso vinculado diretamente ao seu usuário.
                </div>
              }
            </div>

            <div class="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
              <div class="flex items-center justify-between">
                <div>
                  <h2 class="text-base font-bold text-slate-900">Minhas Disciplinas</h2>
                  <p class="text-xs text-slate-400">Matérias habilitadas para criação de questões</p>
                </div>
                <a routerLink="/questions" class="text-xs font-semibold text-blue-600 hover:underline">Banco de questões →</a>
              </div>

              @if (user.disciplinas && user.disciplinas.length > 0) {
                <ul class="divide-y divide-slate-100">
                  @for (d of user.disciplinas; track d.id) {
                    <li class="py-3 flex items-center justify-between text-sm">
                      <span class="font-medium text-slate-800">{{ d.nome }}</span>
                      <span class="text-xs font-mono text-slate-400 bg-slate-50 px-2 py-0.5 rounded">#{{ d.id }}</span>
                    </li>
                  }
                </ul>
              } @else {
                <div class="py-10 text-center text-xs text-slate-400 bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
                  Nenhuma disciplina vinculada diretamente ao seu usuário.
                </div>
              }
            </div>
          </div>
        }
      </div>
    }
  `
})
export class DashboardComponent implements OnInit {
  public authService = inject(AuthService);
  private academicService = inject(AcademicService);
  private questionService = inject(QuestionService);
  private evaluationService = inject(EvaluationService);

  totalCursos = signal(0);
  totalDisciplinas = signal(0);
  totalQuestoes = signal(0);
  totalAvaliacoes = signal(0);

  loadingCursos = signal(true);
  loadingDisciplinas = signal(true);
  loadingQuestoes = signal(true);
  loadingAvaliacoes = signal(true);

  ngOnInit(): void {
    this.academicService.getCursos(1, 1)
      .pipe(finalize(() => this.loadingCursos.set(false)))
      .subscribe({ next: res => this.totalCursos.set(res.total) });

    this.academicService.getDisciplinas(1, 1)
      .pipe(finalize(() => this.loadingDisciplinas.set(false)))
      .subscribe({ next: res => this.totalDisciplinas.set(res.total) });

    this.questionService.getQuestoes({ page: 1, size: 1 })
      .pipe(finalize(() => this.loadingQuestoes.set(false)))
      .subscribe({ next: qRes => this.totalQuestoes.set(qRes.total) });

    this.evaluationService.getAvaliacoes(1, 1)
      .pipe(finalize(() => this.loadingAvaliacoes.set(false)))
      .subscribe({
        next: res => this.totalAvaliacoes.set(res.total)
      });
  }
}
