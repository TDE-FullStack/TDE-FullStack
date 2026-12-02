import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { QuestionService } from '../../core/services/question.service';
import { AcademicService } from '../../core/services/academic.service';
import { AuthService } from '../../core/services/auth.service';
import { UiFeedbackService } from '../../core/services/ui-feedback.service';
import { Disciplina, Questao } from '../../models/api.models';
import { QuestionCardComponent } from './components/question-card.component';
import { QuestionModalComponent } from './components/question-modal.component';

@Component({
  selector: 'app-questions',
  standalone: true,
  imports: [FormsModule, QuestionCardComponent, QuestionModalComponent],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <span class="text-[11px] font-bold uppercase tracking-wider text-blue-600">Repositório Avaliativo</span>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900 mt-0.5">Banco de Questões</h1>
          <p class="text-xs text-slate-500 mt-1">Gerencie questões objetivas e discursivas por disciplina e nível de dificuldade.</p>
        </div>

        @if (!authService.isAdmin()) {
          <button (click)="abrirModalNovo()" [disabled]="submitting()" class="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-600/20 transition cursor-pointer self-start sm:self-auto disabled:opacity-50 disabled:cursor-not-allowed">
            + Nova Questão
          </button>
        }
      </div>
      
      <div class="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs space-y-3">
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            [(ngModel)]="filtroBusca"
            (ngModelChange)="aplicarFiltros()"
            placeholder="Buscar no enunciado..."
            class="px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition"
          />

          <select [(ngModel)]="filtroDisciplinaId" (ngModelChange)="aplicarFiltros()" class="px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition">
            <option [ngValue]="null">Todas as disciplinas</option>
            @for (d of disciplinas(); track d.id) {
              <option [ngValue]="d.id">{{ d.nome }}</option>
            }
          </select>

          <select [(ngModel)]="filtroTipo" (ngModelChange)="aplicarFiltros()" class="px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition">
            <option value="">Todos os tipos</option>
            <option value="multipla_escolha">Múltipla Escolha</option>
            <option value="aberta">Discursiva / Aberta</option>
          </select>

          <select [(ngModel)]="filtroDificuldade" (ngModelChange)="aplicarFiltros()" class="px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition">
            <option value="">Todas as dificuldades</option>
            <option value="facil">Fácil</option>
            <option value="media">Média</option>
            <option value="dificil">Difícil</option>
          </select>
        </div>

        <div class="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-400">
          <span>
            {{ loadingQuestoes() ? 'Carregando questões...' : totalQuestoes() + ' questão(ões) encontrada(s)' }}
          </span>
          @if (!loadingQuestoes() && totalPages() > 1) {
            <span>
              Página {{ page() }} de {{ totalPages() }}
            </span>
          }
        </div>
      </div>
      
      @if (loadingQuestoes()) {
        <div class="space-y-4">
          @for (i of [1, 2, 3]; track i) {
            <div class="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-3 animate-pulse">
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <div class="h-5 w-28 bg-slate-200 rounded-full"></div>
                  <div class="h-5 w-20 bg-slate-100 rounded-full"></div>
                </div>
                <div class="h-6 w-16 bg-slate-100 rounded-lg"></div>
              </div>
              <div class="h-4 w-3/4 bg-slate-200 rounded"></div>
              <div class="h-3.5 w-1/2 bg-slate-100 rounded"></div>
            </div>
          }
        </div>
      } @else {
        <div class="space-y-4">
          @for (q of questoes(); track q.id) {
            <app-question-card
              [questao]="q"
              [disciplinaNome]="getDisciplinaNome(q.disciplina_id)"
              [canEdit]="podeEditar(q)"
              (edit)="editarQuestao($event)"
              (delete)="excluirQuestao($event)"
            />
          } @empty {
            <div class="bg-white border border-dashed border-slate-200 rounded-2xl py-16 text-center space-y-2">
              <p class="text-sm font-semibold text-slate-700">Nenhuma questão encontrada</p>
              <p class="text-xs text-slate-400">Ajuste os filtros acima ou cadastre uma nova questão para começar.</p>
            </div>
          }
        </div>

        @if (totalPages() > 1) {
          <div class="flex items-center justify-between bg-white border border-slate-200/90 rounded-2xl px-5 py-3 text-xs">
            <span class="text-slate-500">
              Mostrando {{ questoes().length }} de {{ totalQuestoes() }} questões (Página {{ page() }} de {{ totalPages() }})
            </span>
            <div class="flex items-center gap-2">
              <button
                (click)="mudarPagina(page() - 1)"
                [disabled]="page() <= 1"
                class="px-3.5 py-1.5 rounded-xl border border-slate-200 font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer">
                <- Anterior
              </button>
              <button
                (click)="mudarPagina(page() + 1)"
                [disabled]="page() >= totalPages()"
                class="px-3.5 py-1.5 rounded-xl border border-slate-200 font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer">
                Próxima ->
              </button>
            </div>
          </div>
        }
      }
    </div>
    
    <app-question-modal
      [isOpen]="modalOpen()"
      [editingId]="editingId()"
      [disciplinas]="disciplinas()"
      [form]="questaoForm"
      (close)="fecharModal()"
      (save)="salvarQuestao()"
    />
  `
})
export class QuestionsComponent implements OnInit {
  private questionService = inject(QuestionService);
  private academicService = inject(AcademicService);
  private ui = inject(UiFeedbackService);
  public authService = inject(AuthService);

  questoes = signal<Questao[]>([]);
  disciplinas = signal<Disciplina[]>([]);

  loadingQuestoes = signal(true);
  submitting = signal(false);

  page = signal(1);
  pageSize = 10;
  totalQuestoes = signal(0);
  totalPages = signal(1);

  filtroBusca = '';
  filtroDisciplinaId: number | null = null;
  filtroTipo = '';
  filtroDificuldade = '';

  modalOpen = signal(false);
  editingId = signal<number | null>(null);
  questaoForm: Partial<Questao> = this.criarFormVazio();

  ngOnInit(): void {
    this.loadingQuestoes.set(true);
    this.academicService.getDisciplinas(1, 100).subscribe({
      next: res => {
        const user = this.authService.getCurrentUser();
        if (user && user.tipo !== 'admin') {
          const permitidasIds = new Set((user.disciplinas || []).map(d => d.id));
          this.disciplinas.set(res.items.filter(d => permitidasIds.has(d.id)));
        } else {
          this.disciplinas.set(res.items);
        }
        this.carregarQuestoes();
      },
      error: err => {
        this.loadingQuestoes.set(false);
        this.ui.error('Erro ao carregar disciplinas', err.error?.error || 'Não foi possível buscar as disciplinas.');
      }
    });
  }

  aplicarFiltros(): void {
    this.page.set(1);
    this.carregarQuestoes();
  }

  mudarPagina(novaPagina: number): void {
    if (novaPagina < 1 || novaPagina > this.totalPages()) return;
    this.page.set(novaPagina);
    this.carregarQuestoes();
  }

  carregarQuestoes(): void {
    this.loadingQuestoes.set(true);
    this.questionService.getQuestoes({
      page: this.page(),
      size: this.pageSize,
      disciplina_id: this.filtroDisciplinaId,
      disciplinasIds: this.disciplinas().map(d => d.id),
      tipo: this.filtroTipo,
      dificuldade: this.filtroDificuldade,
      search: this.filtroBusca
    })
      .pipe(finalize(() => this.loadingQuestoes.set(false)))
      .subscribe({
        next: res => {
          this.questoes.set(res.items);
          this.totalQuestoes.set(res.total);
          this.totalPages.set(res.pages || 1);
          this.page.set(res.page || 1);
        },
        error: err => this.ui.error('Erro ao carregar questões', err.error?.error || 'Não foi possível buscar as questões.')
      });
  }

  getDisciplinaNome(disciplinaId: number): string {
    return this.disciplinas().find(d => d.id === disciplinaId)?.nome || `Disciplina #${disciplinaId}`;
  }

  podeEditar(questao: Questao): boolean {
    const user = this.authService.getCurrentUser();
    if (!user) return false;
    return user.tipo === 'admin' || questao.autor_id === user.id;
  }

  private criarFormVazio(): Partial<Questao> {
    return {
      disciplina_id: this.disciplinas()[0]?.id || 0,
      tipo: 'multipla_escolha',
      dificuldade: 'media',
      descricao: '',
      opcoes: [
        { texto: '', correta: true },
        { texto: '', correta: false },
        { texto: '', correta: false },
        { texto: '', correta: false }
      ]
    };
  }

  abrirModalNovo(): void {
    this.editingId.set(null);
    this.questaoForm = this.criarFormVazio();
    this.modalOpen.set(true);
  }

  editarQuestao(questao: Questao): void {
    this.editingId.set(questao.id);
    const opcoesClonadas = (questao.opcoes && questao.opcoes.length > 0)
      ? questao.opcoes.map(op => ({ texto: op.texto, correta: !!op.correta }))
      : [
          { texto: '', correta: true },
          { texto: '', correta: false },
          { texto: '', correta: false },
          { texto: '', correta: false }
        ];

    this.questaoForm = {
      id: questao.id,
      disciplina_id: questao.disciplina_id,
      tipo: questao.tipo,
      dificuldade: questao.dificuldade,
      descricao: questao.descricao,
      opcoes: opcoesClonadas
    };
    this.modalOpen.set(true);
  }

  salvarQuestao(): void {
    if (!this.questaoForm.descricao?.trim() || !this.questaoForm.disciplina_id || this.submitting()) return;
    this.submitting.set(true);

    const payload: Partial<Questao> = {
      disciplina_id: Number(this.questaoForm.disciplina_id),
      tipo: this.questaoForm.tipo,
      dificuldade: this.questaoForm.dificuldade,
      descricao: this.questaoForm.descricao,
      opcoes: this.questaoForm.tipo === 'multipla_escolha'
        ? (this.questaoForm.opcoes || []).map(op => ({
            texto: op.texto,
            correta: !!op.correta
          }))
        : []
    };

    const id = this.editingId();
    const req$ = id
      ? this.questionService.updateQuestao(id, payload)
      : this.questionService.createQuestao(payload);

    req$
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          this.modalOpen.set(false);
          this.editingId.set(null);
          this.carregarQuestoes();
          this.ui.success(id ? 'Questão atualizada' : 'Questão cadastrada', 'O banco de questões foi atualizado.');
        },
        error: err => this.ui.error('Erro ao salvar questão', err.error?.error || 'Verifique os dados informados.')
      });
  }

  fecharModal(): void {
    if (this.submitting()) return;
    this.modalOpen.set(false);
    this.editingId.set(null);
  }

  async excluirQuestao(id: number): Promise<void> {
    if (this.submitting()) return;
    const confirmado = await this.ui.confirm({
      title: 'Excluir questão?',
      message: 'Esta ação removerá permanentemente a questão do repositório.',
      confirmText: 'Sim, excluir',
      danger: true
    });
    if (!confirmado) return;

    this.submitting.set(true);
    this.questionService.deleteQuestao(id)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          this.carregarQuestoes();
          this.ui.success('Questão excluída');
        },
        error: err => this.ui.error('Erro ao excluir questão', err.error?.error || 'Não foi possível remover a questão.')
      });
  }
}