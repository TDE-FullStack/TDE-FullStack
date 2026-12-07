import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { EvaluationService, Avaliacao, TemplateAvaliacao } from '../../core/services/evaluation.service';
import { AcademicService } from '../../core/services/academic.service';
import { AuthService } from '../../core/services/auth.service';
import { UiFeedbackService } from '../../core/services/ui-feedback.service';
import { Curso, Disciplina } from '../../models/api.models';
import { ExamCardComponent } from './components/exam-card.component';
import { ExamModalComponent } from './components/exam-modal.component';

@Component({
  selector: 'app-exams',
  standalone: true,
  imports: [FormsModule, ExamCardComponent, ExamModalComponent],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <span class="text-[11px] font-bold uppercase tracking-wider text-blue-600">Instrumentos Avaliativos</span>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900 mt-0.5">Avaliações & Provas</h1>
          <p class="text-xs text-slate-500 mt-1">Monte avaliações a partir do banco de questões e exporte em PDF oficial.</p>
        </div>

        <div class="flex items-center gap-2.5">
          @if (authService.isAdmin()) {
            <button (click)="mostrarTemplates.set(!mostrarTemplates())" class="px-4 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition cursor-pointer">
              {{ mostrarTemplates() ? 'Ocultar Templates' : 'Gerenciar Templates (' + templates().length + ')' }}
            </button>
          } @else {
            <button (click)="modalOpen.set(true)" [disabled]="submitting()" class="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-600/20 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
              + Nova Avaliação
            </button>
          }
        </div>
      </div>
      
      @if (authService.isAdmin() && mostrarTemplates()) {
        <div class="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 class="text-sm font-bold text-slate-900">Templates de Exportação PDF</h2>
              <p class="text-xs text-slate-400">Modelos institucionais disponíveis para geração de provas</p>
            </div>
            <form (ngSubmit)="criarTemplate()" class="flex flex-wrap items-center gap-2">
              <input type="text" [(ngModel)]="novoTemplateNome" name="tplNome" required placeholder="Nome (ex: Prova Oficial)" class="px-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600" />
              <input type="text" [(ngModel)]="novoTemplateArquivo" name="tplArquivo" required placeholder="Slug arquivo (ex: oficial_v2)" class="px-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600" />
              <button type="submit" [disabled]="submitting()" class="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
                {{ submitting() ? 'Salvando...' : (editingTemplateId() !== null ? 'Salvar' : '+ Adicionar') }}
              </button>
              @if (editingTemplateId() !== null) {
                <button type="button" (click)="cancelarEdicaoTemplate()" [disabled]="submitting()" class="px-3.5 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer disabled:opacity-50">
                  Cancelar
                </button>
              }
            </form>
          </div>

          <div class="flex flex-wrap gap-2">
            @for (t of templates(); track t.id) {
              <div class="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs">
                <span class="font-semibold text-slate-700">{{ t.nome }}</span>
                <span class="text-slate-400 font-mono">({{ t.nome_arquivo }})</span>
                <button (click)="editarTemplate(t)" [disabled]="submitting()" class="text-blue-600 hover:text-blue-800 text-xs font-semibold cursor-pointer disabled:opacity-40">
                  Editar
                </button>
                <button (click)="excluirTemplate(t.id)" [disabled]="submitting()" class="text-rose-500 hover:text-rose-700 font-bold ml-1 cursor-pointer disabled:opacity-40">
                  ✕
                </button>
              </div>
            }
          </div>
        </div>
      }
      
      <div class="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <select [(ngModel)]="filtroDisciplinaId" (ngModelChange)="aplicarFiltros()" class="w-full sm:w-72 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-blue-600 transition">
          <option [ngValue]="null">Todas as disciplinas</option>
          @for (d of disciplinasPermitidas(); track d.id) {
            <option [ngValue]="d.id">{{ d.nome }}</option>
          }
        </select>
        <span class="text-xs text-slate-400">
          {{ loadingAvaliacoes() ? 'Carregando avaliações...' : totalAvaliacoes() + ' avaliação(ões) encontrada(s)' }}
        </span>
      </div>
      
      @if (loadingAvaliacoes()) {
        <div class="space-y-4">
          @for (i of [1, 2, 3]; track i) {
            <div class="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-3 animate-pulse">
              <div class="flex items-center justify-between">
                <div class="h-4 w-48 bg-slate-200 rounded"></div>
                <div class="h-6 w-24 bg-slate-100 rounded-full"></div>
              </div>
              <div class="h-3.5 w-72 bg-slate-100 rounded"></div>
              <div class="flex items-center justify-between pt-2">
                <div class="h-3 w-36 bg-slate-100 rounded"></div>
                <div class="h-8 w-28 bg-slate-200 rounded-xl"></div>
              </div>
            </div>
          }
        </div>
      } @else {
        <div class="space-y-4">
          @for (av of avaliacoes(); track av.id) {
            <app-exam-card
              [avaliacao]="av"
              [cursoNome]="getCursoNome(av.curso_id)"
              [disciplinaNome]="getDisciplinaNome(av.disciplina_id)"
              [templates]="templates()"
              [canDelete]="podeExcluir(av)"
              [canEdit]="podeExcluir(av)"
              (exportPdf)="baixarPdf($event)"
              (delete)="excluirAvaliacao($event)"
              (edit)="editarAvaliacao($event)"
            />
          } @empty {
            <div class="bg-white border border-dashed border-slate-200 rounded-2xl py-16 text-center space-y-2">
              <p class="text-sm font-semibold text-slate-700">Nenhuma avaliação cadastrada</p>
              <p class="text-xs text-slate-400">Clique em "+ Nova Avaliação" para montar uma prova com questões do banco.</p>
            </div>
          }
        </div>

        @if (totalPages() > 1) {
          <div class="flex items-center justify-between bg-white border border-slate-200/90 rounded-2xl px-5 py-3 text-xs">
            <span class="text-slate-500">
              Mostrando {{ avaliacoes().length }} de {{ totalAvaliacoes() }} avaliações (Página {{ page() }} de {{ totalPages() }})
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
    
    <app-exam-modal [isOpen]="modalOpen()" [avaliacao]="avaliacaoEmEdicao()" [cursos]="cursosPermitidos()" [disciplinas]="disciplinasPermitidas()" (close)="fecharModal()" (save)="salvarAvaliacao($event)" />
  `
})
export class ExamsComponent implements OnInit {
  private evaluationService = inject(EvaluationService);
  private academicService = inject(AcademicService);
  private ui = inject(UiFeedbackService);
  public authService = inject(AuthService);

  avaliacoes = signal<Avaliacao[]>([]);
  cursos = signal<Curso[]>([]);
  disciplinas = signal<Disciplina[]>([]);
  templates = signal<TemplateAvaliacao[]>([]);

  loadingAvaliacoes = signal(true);
  submitting = signal(false);

  page = signal(1);
  pageSize = 10;
  totalAvaliacoes = signal(0);
  totalPages = signal(1);

  filtroDisciplinaId: number | null = null;
  modalOpen = signal(false);
  editingId = signal<number | null>(null);
  avaliacaoEmEdicao = signal<Avaliacao | null>(null);
  mostrarTemplates = signal(false);

  novoTemplateNome = '';
  novoTemplateArquivo = '';
  editingTemplateId = signal<number | null>(null);

  ngOnInit(): void {
    this.academicService.getCursos(1, 100).subscribe({ next: res => this.cursos.set(res.items) });
    this.academicService.getDisciplinas(1, 100).subscribe({ next: res => this.disciplinas.set(res.items) });
    this.carregarTemplates();
    this.carregarAvaliacoes();
  }

  cursosPermitidos = computed(() => {
    const user = this.authService.currentUser();
    if (!user || user.tipo === 'admin') return this.cursos();
    const idsCursosDiretos = new Set((user.cursos || []).map(c => c.id));
    const idsCursosDasDisciplinas = new Set(this.disciplinasPermitidas().map(d => d.curso_id));
    return this.cursos().filter(c => idsCursosDiretos.has(c.id) || idsCursosDasDisciplinas.has(c.id));
  });

  disciplinasPermitidas = computed(() => {
    const user = this.authService.currentUser();
    if (!user || user.tipo === 'admin') return this.disciplinas();
    const ids = new Set((user.disciplinas || []).map(d => d.id));
    return this.disciplinas().filter(d => ids.has(d.id));
  });

  carregarTemplates(): void {
    this.evaluationService.getTemplates().subscribe({
      next: res => this.templates.set(res.items)
    });
  }

  aplicarFiltros(): void {
    this.page.set(1);
    this.carregarAvaliacoes();
  }

  mudarPagina(novaPagina: number): void {
    if (novaPagina < 1 || novaPagina > this.totalPages()) return;
    this.page.set(novaPagina);
    this.carregarAvaliacoes();
  }

  carregarAvaliacoes(): void {
    this.loadingAvaliacoes.set(true);
    this.evaluationService.getAvaliacoes(this.page(), this.pageSize, this.filtroDisciplinaId)
      .pipe(finalize(() => this.loadingAvaliacoes.set(false)))
      .subscribe({
        next: res => {
          this.avaliacoes.set(res.items);
          this.totalAvaliacoes.set(res.total);
          this.totalPages.set(res.pages || 1);
          this.page.set(res.page || 1);
        },
        error: err => this.ui.error('Erro ao carregar avaliações', err.error?.error || 'Não foi possível buscar as avaliações.')
      });
  }

  getCursoNome(id: number): string {
    return this.cursos().find(c => c.id === id)?.nome || `Curso #${id}`;
  }

  getDisciplinaNome(id: number): string {
    return this.disciplinas().find(d => d.id === id)?.nome || `Disciplina #${id}`;
  }

  podeExcluir(av: Avaliacao): boolean {
    const user = this.authService.getCurrentUser();
    if (!user) return false;
    return user.tipo === 'admin' || av.autor_id === user.id;
  }

  editarAvaliacao(avaliacao: Avaliacao): void {
    if (!this.podeExcluir(avaliacao)) return;
    this.editingId.set(avaliacao.id);
    this.avaliacaoEmEdicao.set(avaliacao);
    this.modalOpen.set(true);
  }

  fecharModal(): void {
    this.modalOpen.set(false);
    this.editingId.set(null);
    this.avaliacaoEmEdicao.set(null);
  }

  salvarAvaliacao(payload: Partial<Avaliacao>): void {
    if (this.submitting()) return;
    this.submitting.set(true);

    const editingId = this.editingId();
    const request = editingId !== null
      ? this.evaluationService.updateAvaliacao(editingId, payload)
      : this.evaluationService.createAvaliacao(payload);

    request
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          const editing = editingId !== null;
          this.fecharModal();
          this.carregarAvaliacoes();
          this.ui.success(
            editing ? 'Avaliação atualizada' : 'Avaliação criada',
            editing ? 'As alterações foram salvas com sucesso.' : 'A prova foi montada e já está disponível para exportação em PDF.'
          );
        },
        error: err => this.ui.error(
          editingId !== null ? 'Erro ao atualizar avaliação' : 'Erro ao criar avaliação',
          err.error?.error || 'Verifique os dados informados.'
        )
      });
  }

  async excluirAvaliacao(id: number): Promise<void> {
    if (this.submitting()) return;
    const confirmado = await this.ui.confirm({
      title: 'Excluir avaliação?',
      message: 'Esta ação removerá permanentemente a avaliação e o vínculo com suas questões.',
      confirmText: 'Sim, excluir',
      danger: true
    });
    if (!confirmado) return;

    this.submitting.set(true);
    this.evaluationService.deleteAvaliacao(id)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          this.carregarAvaliacoes();
          this.ui.success('Avaliação excluída');
        },
        error: err => this.ui.error('Erro ao excluir avaliação', err.error?.error || 'Não foi possível remover a avaliação.')
      });
  }

  baixarPdf(event: { avaliacaoId: number; templateId: number }): void {
    if (this.submitting()) return;
    this.submitting.set(true);

    this.evaluationService.gerarPdf(event.avaliacaoId, event.templateId)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: blob => {
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `avaliacao_${event.avaliacaoId}.pdf`;
          a.click();
          window.URL.revokeObjectURL(url);
          this.ui.success('PDF gerado com sucesso', 'O download da prova foi iniciado.');
        },
        error: () => this.ui.error('Erro ao gerar PDF', 'Não foi possível exportar a avaliação selecionada.')
      });
  }

  criarTemplate(): void {
    if (!this.novoTemplateNome.trim() || !this.novoTemplateArquivo.trim() || this.submitting()) return;
    this.submitting.set(true);

    const editingId = this.editingTemplateId();
    const request = editingId !== null
      ? this.evaluationService.updateTemplate(editingId, {
          nome: this.novoTemplateNome,
          nome_arquivo: this.novoTemplateArquivo
        })
      : this.evaluationService.createTemplate({
      nome: this.novoTemplateNome,
      nome_arquivo: this.novoTemplateArquivo
    });

    request
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          this.cancelarEdicaoTemplate();
          this.carregarTemplates();
          this.ui.success(editingId !== null ? 'Template atualizado' : 'Template adicionado');
        },
        error: err => this.ui.error(
          editingId !== null ? 'Erro ao atualizar template' : 'Erro ao criar template',
          err.error?.error || 'Não foi possível salvar o template.'
        )
      });
  }

  editarTemplate(template: TemplateAvaliacao): void {
    this.editingTemplateId.set(template.id);
    this.novoTemplateNome = template.nome;
    this.novoTemplateArquivo = template.nome_arquivo;
  }

  cancelarEdicaoTemplate(): void {
    this.editingTemplateId.set(null);
    this.novoTemplateNome = '';
    this.novoTemplateArquivo = '';
  }

  async excluirTemplate(id: number): Promise<void> {
    if (this.submitting()) return;
    const confirmado = await this.ui.confirm({
      title: 'Remover template?',
      message: 'Este modelo deixará de aparecer nas opções de exportação em PDF.',
      confirmText: 'Remover',
      danger: true
    });
    if (!confirmado) return;

    this.submitting.set(true);
    this.evaluationService.deleteTemplate(id)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          this.carregarTemplates();
          this.ui.info('Template removido');
        },
        error: err => this.ui.error('Erro ao remover template', err.error?.error || 'Não foi possível remover o template.')
      });
  }
}