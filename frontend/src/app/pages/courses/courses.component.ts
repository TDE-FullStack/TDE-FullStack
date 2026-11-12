import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AcademicService } from '../../core/services/academic.service';
import { AuthService } from '../../core/services/auth.service';
import { Curso, Disciplina } from '../../models/api.models';
import { CourseSidebarComponent } from './components/course-sidebar.component';
import { DisciplineTableComponent } from './components/discipline-table.component';
import { AcademicDrawersComponent } from './components/academic-drawers.component';

@Component({
  selector: 'app-courses',
  standalone: true,
  imports: [
    CommonModule,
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

        <div *ngIf="authService.isAdmin()" class="flex items-center gap-2.5">
          <button (click)="abrirDrawerCurso()" class="px-4 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:border-blue-300 hover:text-blue-600 shadow-2xs transition cursor-pointer">
            + Novo Curso
          </button>
          <button (click)="abrirDrawerDisciplina()" class="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-600/20 transition cursor-pointer">
            + Nova Disciplina
          </button>
        </div>
      </div>
      
      <div *ngIf="errorMessage()" class="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-xs flex items-center justify-between">
        <span>{{ errorMessage() }}</span>
        <button (click)="errorMessage.set('')" class="font-bold hover:underline cursor-pointer">Fechar</button>
      </div>
      
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div class="lg:col-span-4">
          <app-course-sidebar
            [cursos]="cursos()"
            [disciplinas]="disciplinas()"
            [selectedCursoId]="selectedCursoId()"
            [isAdmin]="authService.isAdmin()"
            (selectCurso)="selectedCursoId.set($event)"
            (editCurso)="editarCurso($event)"
            (deleteCurso)="excluirCurso($event)"
          />
        </div>

        <div class="lg:col-span-8">
          <app-discipline-table
            [titulo]="cursoSelecionadoNome()"
            [disciplinas]="disciplinasFiltradas()"
            [cursos]="cursos()"
            [mostrarColunaCurso]="selectedCursoId() === null"
            [busca]="buscaDisciplina()"
            [isAdmin]="authService.isAdmin()"
            (buscaChange)="buscaDisciplina.set($event)"
            (editDisciplina)="editarDisciplina($event)"
            (deleteDisciplina)="excluirDisciplina($event)"
          />
        </div>
      </div>
    </div>

    <app-academic-drawers
      [mode]="drawerMode()"
      [editingId]="editingId()"
      [cursos]="cursos()"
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
  public authService = inject(AuthService);

  cursos = signal<Curso[]>([]);
  disciplinas = signal<Disciplina[]>([]);
  errorMessage = signal<string>('');

  selectedCursoId = signal<number | null>(null);
  buscaDisciplina = signal<string>('');

  drawerMode = signal<'none' | 'curso' | 'disciplina'>('none');
  editingId = signal<number | null>(null);
  cursoForm: Partial<Curso> = { nome: '', formato_aula: 'presencial', descricao: '' };
  discForm: Partial<Disciplina> = { nome: '', curso_id: 0, carga_horaria: 60, turno: 'Noturno', descricao: '' };

  disciplinasFiltradas = computed(() => {
    const cursoId = this.selectedCursoId();
    const termo = this.buscaDisciplina().toLowerCase().trim();

    return this.disciplinas().filter(d => {
      const matchCurso = cursoId === null || d.curso_id === cursoId;
      const matchTexto = !termo || d.nome.toLowerCase().includes(termo);
      return matchCurso && matchTexto;
    });
  });

  cursoSelecionadoNome = computed(() => {
    const id = this.selectedCursoId();
    if (id === null) return 'Todas as Disciplinas';
    return this.cursos().find(c => c.id === id)?.nome || 'Disciplinas';
  });

  ngOnInit(): void {
    this.carregarDados();
  }

  carregarDados(): void {
    this.academicService.getCursos().subscribe({
      next: res => this.cursos.set(res.items),
      error: err => this.errorMessage.set(err.error?.error || 'Erro ao carregar cursos.')
    });

    this.academicService.getDisciplinas().subscribe({
      next: res => this.disciplinas.set(res.items),
      error: err => this.errorMessage.set(err.error?.error || 'Erro ao carregar disciplinas.')
    });
  }

  fecharDrawer(): void {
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
    if (!this.cursoForm.nome?.trim()) return;
    const id = this.editingId();
    const req$ = id
      ? this.academicService.updateCurso(id, this.cursoForm)
      : this.academicService.createCurso(this.cursoForm);

    req$.subscribe({
      next: () => {
        this.fecharDrawer();
        this.carregarDados();
      },
      error: err => this.errorMessage.set(err.error?.error || 'Erro ao salvar curso.')
    });
  }

  excluirCurso(id: number): void {
    if (!confirm('Excluir este curso?')) return;
    this.academicService.deleteCurso(id).subscribe({
      next: () => {
        if (this.selectedCursoId() === id) this.selectedCursoId.set(null);
        this.carregarDados();
      },
      error: err => this.errorMessage.set(err.error?.error || 'Erro ao excluir curso.')
    });
  }
  
  abrirDrawerDisciplina(): void {
    this.editingId.set(null);
    this.discForm = {
      nome: '',
      curso_id: this.selectedCursoId() || this.cursos()[0]?.id || 0,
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
    if (!this.discForm.nome?.trim() || !this.discForm.curso_id) return;
    const id = this.editingId();
    const req$ = id
      ? this.academicService.updateDisciplina(id, this.discForm)
      : this.academicService.createDisciplina(this.discForm);

    req$.subscribe({
      next: () => {
        this.fecharDrawer();
        this.carregarDados();
      },
      error: err => this.errorMessage.set(err.error?.error || 'Erro ao salvar disciplina.')
    });
  }

  excluirDisciplina(id: number): void {
    if (!confirm('Excluir esta disciplina?')) return;
    this.academicService.deleteDisciplina(id).subscribe({
      next: () => this.carregarDados(),
      error: err => this.errorMessage.set(err.error?.error || 'Erro ao excluir disciplina.')
    });
  }
}