import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { finalize } from 'rxjs';
import { AcademicService } from '../../core/services/academic.service';
import { AuthService } from '../../core/services/auth.service';
import { UiFeedbackService } from '../../core/services/ui-feedback.service';
import { Curso, Disciplina } from '../../models/api.models';
import { CourseSidebarComponent } from './components/course-sidebar.component';
import { DisciplineTableComponent } from './components/discipline-table.component';
import { AcademicDrawersComponent } from './components/academic-drawers.component';

@Component({
  selector: 'app-courses',
  standalone: true,
  imports: [
    CourseSidebarComponent,
    DisciplineTableComponent,
    AcademicDrawersComponent
  ],
  template: `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <span class="text-[11px] font-bold uppercase tracking-wider text-blue-600">Catálogo Acadêmico</span>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900 mt-0.5">Estrutura Acadêmica</h1>
          <p class="text-xs text-slate-500 mt-1">Selecione um curso à esquerda para filtrar ou gerenciar suas disciplinas.</p>
        </div>

        @if (authService.isAdmin()) {
          <div class="flex items-center gap-2.5">
            <button (click)="abrirDrawerCurso()" [disabled]="submitting()" class="px-4 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:border-blue-300 hover:text-blue-600 shadow-2xs transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
              + Novo Curso
            </button>
            <button (click)="abrirDrawerDisciplina()" [disabled]="submitting()" class="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-600/20 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
              + Nova Disciplina
            </button>
          </div>
        }
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div class="lg:col-span-4">
          @if (!loadingCursos()) {
            <app-course-sidebar
              [cursos]="cursos()"
              [disciplinas]="todasDisciplinas()"
              [selectedCursoId]="selectedCursoId()"
              [isAdmin]="authService.isAdmin()"
              [page]="cursoPage()"
              [totalPages]="cursoTotalPages()"
              [totalCursos]="totalCursos()"
              (selectCurso)="selecionarCurso($event)"
              (pageChange)="mudarPaginaCurso($event)"
              (editCurso)="editarCurso($event)"
              (deleteCurso)="excluirCurso($event)"
            />
          } @else {
            <div class="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 animate-pulse">
              <div class="h-4 w-24 bg-slate-200 rounded mb-4"></div>
              @for (i of [1, 2, 3, 4]; track i) {
                <div class="h-11 bg-slate-100 rounded-xl"></div>
              }
            </div>
          }
        </div>

        <div class="lg:col-span-8">
          @if (!loadingDisciplinas()) {
            <app-discipline-table
              [titulo]="cursoSelecionadoNome()"
              [disciplinas]="disciplinasFiltradas()"
              [cursos]="todosCursos()"
              [mostrarColunaCurso]="selectedCursoId() === null"
              [busca]="buscaDisciplina()"
              [isAdmin]="authService.isAdmin()"
              [page]="discPage()"
              [totalPages]="discTotalPages()"
              [totalItens]="totalDisciplinas()"
              (buscaChange)="buscaDisciplina.set($event)"
              (pageChange)="mudarPaginaDisciplina($event)"
              (editDisciplina)="editarDisciplina($event)"
              (deleteDisciplina)="excluirDisciplina($event)"
            />
          } @else {
            <div class="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 animate-pulse">
              <div class="flex items-center justify-between">
                <div class="h-5 w-44 bg-slate-200 rounded"></div>
                <div class="h-8 w-52 bg-slate-100 rounded-xl"></div>
              </div>
              <div class="space-y-2.5 pt-2">
                @for (i of [1, 2, 3, 4, 5]; track i) {
                  <div class="h-12 bg-slate-100 rounded-xl"></div>
                }
              </div>
            </div>
          }
        </div>
      </div>
    </div>

    <app-academic-drawers
      [mode]="drawerMode()"
      [editingId]="editingId()"
      [cursos]="todosCursos()"
      [cursoForm]="cursoForm"
      [discForm]="discForm"
      (close)="fecharDrawer()"
      (saveCurso)="salvarCurso()"
      (saveDisciplina)="salvarDisciplina()"
    />
  `
})
export class CoursesComponent implements OnInit {
  private academicService = inject(AcademicService);
  private ui = inject(UiFeedbackService);
  public authService = inject(AuthService);

  cursos = signal<Curso[]>([]);
  todosCursos = signal<Curso[]>([]);
  disciplinas = signal<Disciplina[]>([]);
  todasDisciplinas = signal<Disciplina[]>([]);

  loadingCursos = signal(true);
  loadingDisciplinas = signal(true);
  submitting = signal(false);

  cursoPage = signal(1);
  cursoPageSize = 10;
  cursoTotalPages = signal(1);
  totalCursos = signal(0);

  discPage = signal(1);
  discPageSize = 10;
  discTotalPages = signal(1);
  totalDisciplinas = signal(0);

  selectedCursoId = signal<number | null>(null);
  buscaDisciplina = signal<string>('');

  drawerMode = signal<'none' | 'curso' | 'disciplina'>('none');
  editingId = signal<number | null>(null);
  cursoForm: Partial<Curso> = { nome: '', formato_aula: 'presencial', descricao: '' };
  discForm: Partial<Disciplina> = { nome: '', curso_id: 0, carga_horaria: 60, turno: 'Noturno', descricao: '' };

  disciplinasFiltradas = computed(() => {
    const termo = this.buscaDisciplina().toLowerCase().trim();

    return this.disciplinas().filter(d => {
      return !termo || d.nome.toLowerCase().includes(termo);
    });
  });

  cursoSelecionadoNome = computed(() => {
    const id = this.selectedCursoId();
    if (id === null) return 'Todas as Disciplinas';
    const catalogo = this.todosCursos().length ? this.todosCursos() : this.cursos();
    return catalogo.find(c => c.id === id)?.nome || 'Disciplinas';
  });

  ngOnInit(): void {
    this.carregarDados();
  }

  carregarDados(): void {
    this.carregarCursos();
    this.carregarDisciplinas();
    this.carregarCatalogosCompletos();
  }

  carregarCatalogosCompletos(): void {
    this.academicService.getCursos(1, 100).subscribe({
      next: res => this.todosCursos.set(res.items)
    });
    this.academicService.getDisciplinas(1, 100).subscribe({
      next: res => this.todasDisciplinas.set(res.items)
    });
  }

  carregarCursos(): void {
    this.loadingCursos.set(true);
    this.academicService.getCursos(this.cursoPage(), this.cursoPageSize)
      .pipe(finalize(() => this.loadingCursos.set(false)))
      .subscribe({
        next: res => {
          this.cursos.set(res.items);
          this.totalCursos.set(res.total);
          this.cursoTotalPages.set(res.pages || 1);
          this.cursoPage.set(res.page || 1);
        },
        error: err => this.ui.error('Erro ao carregar cursos', err.error?.error || 'Não foi possível buscar os cursos.')
      });
  }

  carregarDisciplinas(): void {
    this.loadingDisciplinas.set(true);
    const cursoId = this.selectedCursoId();
    const req$ = cursoId === null
      ? this.academicService.getDisciplinas(this.discPage(), this.discPageSize)
      : this.academicService.getDisciplinasPorCurso(cursoId, this.discPage(), this.discPageSize);

    req$
      .pipe(finalize(() => this.loadingDisciplinas.set(false)))
      .subscribe({
        next: res => {
          this.disciplinas.set(res.items);
          this.totalDisciplinas.set(res.total);
          this.discTotalPages.set(res.pages || 1);
          this.discPage.set(res.page || 1);
        },
        error: err => this.ui.error('Erro ao carregar disciplinas', err.error?.error || 'Não foi possível buscar as disciplinas.')
      });
  }

  selecionarCurso(cursoId: number | null): void {
    this.selectedCursoId.set(cursoId);
    this.discPage.set(1);
    this.carregarDisciplinas();
  }

  mudarPaginaCurso(novaPagina: number): void {
    if (novaPagina < 1 || novaPagina > this.cursoTotalPages()) return;
    this.cursoPage.set(novaPagina);
    this.carregarCursos();
  }

  mudarPaginaDisciplina(novaPagina: number): void {
    if (novaPagina < 1 || novaPagina > this.discTotalPages()) return;
    this.discPage.set(novaPagina);
    this.carregarDisciplinas();
  }

  fecharDrawer(): void {
    if (this.submitting()) return;
    this.drawerMode.set('none');
    this.editingId.set(null);
  }

  abrirDrawerCurso(): void {
    this.editingId.set(null);
    this.cursoForm = { nome: '', formato_aula: 'presencial', descricao: '' };
    this.drawerMode.set('curso');
  }

  editarCurso(curso: Curso): void {
    this.editingId.set(curso.id);
    this.cursoForm = { ...curso };
    this.drawerMode.set('curso');
  }

  salvarCurso(): void {
    if (!this.cursoForm.nome?.trim() || this.submitting()) return;
    this.submitting.set(true);

    const id = this.editingId();
    const req$ = id
      ? this.academicService.updateCurso(id, this.cursoForm)
      : this.academicService.createCurso(this.cursoForm);

    req$
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          this.drawerMode.set('none');
          this.editingId.set(null);
          this.carregarDados();
          this.ui.success(id ? 'Curso atualizado' : 'Curso cadastrado', 'A estrutura acadêmica foi atualizada.');
        },
        error: err => this.ui.error('Erro ao salvar curso', err.error?.error || 'Verifique os dados informados.')
      });
  }

  async excluirCurso(id: number): Promise<void> {
    if (this.submitting()) return;
    const confirmado = await this.ui.confirm({
      title: 'Excluir curso?',
      message: 'Esta ação removerá o curso selecionado do catálogo acadêmico.',
      confirmText: 'Sim, excluir',
      danger: true
    });
    if (!confirmado) return;

    this.submitting.set(true);
    this.academicService.deleteCurso(id)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          if (this.selectedCursoId() === id) this.selectedCursoId.set(null);
          this.carregarDados();
          this.ui.success('Curso excluído');
        },
        error: err => this.ui.error('Erro ao excluir curso', err.error?.error || 'Não foi possível remover o curso.')
      });
  }

  abrirDrawerDisciplina(): void {
    this.editingId.set(null);
    const catalogoCursos = this.todosCursos().length ? this.todosCursos() : this.cursos();
    this.discForm = {
      nome: '',
      curso_id: this.selectedCursoId() || catalogoCursos[0]?.id || 0,
      carga_horaria: 60,
      turno: 'Noturno',
      descricao: ''
    };
    this.drawerMode.set('disciplina');
  }

  editarDisciplina(disc: Disciplina): void {
    this.editingId.set(disc.id);
    this.discForm = { ...disc };
    this.drawerMode.set('disciplina');
  }

  salvarDisciplina(): void {
    if (!this.discForm.nome?.trim() || !this.discForm.curso_id || this.submitting()) return;
    this.submitting.set(true);

    const id = this.editingId();
    const req$ = id
      ? this.academicService.updateDisciplina(id, this.discForm)
      : this.academicService.createDisciplina(this.discForm);

    req$
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          this.drawerMode.set('none');
          this.editingId.set(null);
          this.carregarDados();
          this.ui.success(id ? 'Disciplina atualizada' : 'Disciplina cadastrada', 'A grade curricular foi atualizada.');
        },
        error: err => this.ui.error('Erro ao salvar disciplina', err.error?.error || 'Verifique os dados informados.')
      });
  }

  async excluirDisciplina(id: number): Promise<void> {
    if (this.submitting()) return;
    const confirmado = await this.ui.confirm({
      title: 'Excluir disciplina?',
      message: 'Esta ação removerá a disciplina da grade do curso.',
      confirmText: 'Sim, excluir',
      danger: true
    });
    if (!confirmado) return;

    this.submitting.set(true);
    this.academicService.deleteDisciplina(id)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          this.carregarDados();
          this.ui.success('Disciplina excluída');
        },
        error: err => this.ui.error('Erro ao excluir disciplina', err.error?.error || 'Não foi possível remover a disciplina.')
      });
  }
}