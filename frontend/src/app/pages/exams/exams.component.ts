import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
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
  imports: [CommonModule, FormsModule, ExamCardComponent, ExamModalComponent],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <span class="text-[11px] font-bold uppercase tracking-wider text-blue-600">Instrumentos Avaliativos</span>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900 mt-0.5">Avaliações & Provas</h1>
          <p class="text-xs text-slate-500 mt-1">Monte avaliações a partir do banco de questões e exporte em PDF oficial.</p>
        </div>

        <div class="flex items-center gap-2.5">
          <button *ngIf="authService.isAdmin()" (click)="mostrarTemplates.set(!mostrarTemplates())" class="px-4 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition cursor-pointer">
            {{ mostrarTemplates() ? 'Ocultar Templates' : 'Gerenciar Templates (' + templates().length + ')' }}
          </button>

          <button *ngIf="!authService.isAdmin()" (click)="modalOpen.set(true)" class="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-600/20 transition cursor-pointer">
            + Nova Avaliação
          </button>
        </div>
      </div>
      
      <div *ngIf="authService.isAdmin() && mostrarTemplates()" class="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 class="text-sm font-bold text-slate-900">Templates de Exportação PDF</h2>
            <p class="text-xs text-slate-400">Modelos institucionais disponíveis para geração de provas</p>
          </div>
          <form (ngSubmit)="criarTemplate()" class="flex flex-wrap items-center gap-2">
            <input type="text" [(ngModel)]="novoTemplateNome" name="tplNome" required placeholder="Nome (ex: Prova Oficial)" class="px-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600" />
            <input type="text" [(ngModel)]="novoTemplateArquivo" name="tplArquivo" required placeholder="Slug arquivo (ex: oficial_v2)" class="px-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600" />
            <button type="submit" class="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer">
              + Adicionar
            </button>
          </form>
        </div>

        <div class="flex flex-wrap gap-2">
          <div *ngFor="let t of templates()" class="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs">
            <span class="font-semibold text-slate-700">{{ t.nome }}</span>
            <span class="text-slate-400 font-mono">({{ t.nome_arquivo }})</span>
            <button (click)="excluirTemplate(t.id)" class="text-rose-500 hover:text-rose-700 font-bold ml-1 cursor-pointer">✕</button>
          </div>
        </div>
      </div>
      
      <div class="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <select [(ngModel)]="filtroDisciplinaId" (ngModelChange)="carregarAvaliacoes()" class="w-full sm:w-72 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-blue-600 transition">
          <option [ngValue]="null">Todas as disciplinas</option>
          <option *ngFor="let d of disciplinasPermitidas()" [ngValue]="d.id">{{ d.nome }}</option>
        </select>
        <span class="text-xs text-slate-400">{{ avaliacoes().length }} avaliação(ões) encontrada(s)</span>
      </div>
      
      <div class="space-y-4">
        <app-exam-card
          *ngFor="let av of avaliacoes()"
          [avaliacao]="av"
          [cursoNome]="getCursoNome(av.curso_id)"
          [disciplinaNome]="getDisciplinaNome(av.disciplina_id)"
          [templates]="templates()"
          [canDelete]="podeExcluir(av)"
          (exportPdf)="baixarPdf($event)"
          (delete)="excluirAvaliacao($event)"
        />

        <div *ngIf="avaliacoes().length === 0" class="bg-white border border-dashed border-slate-200 rounded-2xl py-16 text-center space-y-2">
          <p class="text-sm font-semibold text-slate-700">Nenhuma avaliação cadastrada</p>
          <p class="text-xs text-slate-400">Clique em "+ Nova Avaliação" para montar uma prova com questões do banco.</p>
        </div>
      </div>
    </div>
    
    <app-exam-modal [isOpen]="modalOpen()" [cursos]="cursosPermitidos()" [disciplinas]="disciplinasPermitidas()" (close)="modalOpen.set(false)" (save)="salvarAvaliacao($event)" />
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

  filtroDisciplinaId: number | null = null;
  modalOpen = signal(false);
  mostrarTemplates = signal(false);

  novoTemplateNome = '';
  novoTemplateArquivo = '';

  ngOnInit(): void {
    this.academicService.getCursos(1, 100).subscribe({ next: res => this.cursos.set(res.items) });
    this.academicService.getDisciplinas(1, 100).subscribe({ next: res => this.disciplinas.set(res.items) });
    this.carregarTemplates();
    this.carregarAvaliacoes();
  }

  cursosPermitidos(): Curso[] {
    const user = this.authService.getCurrentUser();
    if (!user || user.tipo === 'admin') return this.cursos();
    const ids = new Set((user.cursos || []).map(c => c.id));
    return this.cursos().filter(c => ids.has(c.id));
  }

  disciplinasPermitidas(): Disciplina[] {
    const user = this.authService.getCurrentUser();
    if (!user || user.tipo === 'admin') return this.disciplinas();
    const ids = new Set((user.disciplinas || []).map(d => d.id));
    return this.disciplinas().filter(d => ids.has(d.id));
  }

  carregarTemplates(): void {
    this.evaluationService.getTemplates().subscribe({
      next: res => this.templates.set(res)
    });
  }

  carregarAvaliacoes(): void {
    this.evaluationService.getAvaliacoes(1, 50, this.filtroDisciplinaId).subscribe({
      next: res => this.avaliacoes.set(res.items),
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

  salvarAvaliacao(payload: Partial<Avaliacao>): void {
    this.evaluationService.createAvaliacao(payload).subscribe({
      next: () => {
        this.modalOpen.set(false);
        this.carregarAvaliacoes();
        this.ui.success('Avaliação criada', 'A prova foi montada e já está disponível para exportação em PDF.');
      },
      error: err => this.ui.error('Erro ao criar avaliação', err.error?.error || 'Verifique os dados informados.')
    });
  }

  async excluirAvaliacao(id: number): Promise<void> {
    const confirmado = await this.ui.confirm({
      title: 'Excluir avaliação?',
      message: 'Esta ação removerá permanentemente a avaliação e o vínculo com suas questões.',
      confirmText: 'Sim, excluir',
      danger: true
    });
    if (!confirmado) return;

    this.evaluationService.deleteAvaliacao(id).subscribe({
      next: () => {
        this.carregarAvaliacoes();
        this.ui.success('Avaliação excluída');
      },
      error: err => this.ui.error('Erro ao excluir avaliação', err.error?.error || 'Não foi possível remover a avaliação.')
    });
  }

  baixarPdf(event: { avaliacaoId: number; templateId: number }): void {
    this.evaluationService.gerarPdf(event.avaliacaoId, event.templateId).subscribe({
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
    if (!this.novoTemplateNome.trim() || !this.novoTemplateArquivo.trim()) return;
    this.evaluationService.createTemplate({
      nome: this.novoTemplateNome,
      nome_arquivo: this.novoTemplateArquivo
    }).subscribe({
      next: () => {
        this.novoTemplateNome = '';
        this.novoTemplateArquivo = '';
        this.carregarTemplates();
        this.ui.success('Template adicionado');
      },
      error: err => this.ui.error('Erro ao criar template', err.error?.error || 'Não foi possível adicionar o template.')
    });
  }

  async excluirTemplate(id: number): Promise<void> {
    const confirmado = await this.ui.confirm({
      title: 'Remover template?',
      message: 'Este modelo deixará de aparecer nas opções de exportação em PDF.',
      confirmText: 'Remover',
      danger: true
    });
    if (!confirmado) return;

    this.evaluationService.deleteTemplate(id).subscribe({
      next: () => {
        this.carregarTemplates();
        this.ui.info('Template removido');
      },
      error: err => this.ui.error('Erro ao remover template', err.error?.error || 'Não foi possível remover o template.')
    });
  }
}