import { Component, inject, input, output, signal, SimpleChanges } from '@angular/core';
import { DecimalPipe, NgClass } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Curso, Disciplina, Questao } from '../../../models/api.models';
import { QuestionService } from '../../../core/services/question.service';
import { Avaliacao } from '../../../core/services/evaluation.service';

export const TIPOS_AVALIACAO = [
  'AV1', 'AV1-SEGUNDA-CHAMADA', 'AV1-ADAPTADA', 'AV1-ADAPTADA-SEGUNDA-CHAMADA',
  'AV2', 'AV2-SEGUNDA-CHAMADA', 'AV2-ADAPTADA', 'AV2-ADAPTADA-SEGUNDA-CHAMADA',
  'FINAL', 'FINAL-SEGUNDA-CHAMADA', 'FINAL-ADAPTADA', 'FINAL-ADAPTADA-SEGUNDA-CHAMADA'
];

export interface QuestaoSelecionada {
  questao: Questao;
  valor: number;
}

@Component({
  selector: 'app-exam-modal',
  standalone: true,
  imports: [NgClass, DecimalPipe, FormsModule],
  template: `
    @if (isOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
        <div class="bg-white w-full max-w-3xl max-h-[92vh] flex flex-col rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden">
          <div class="px-7 pt-6 pb-4 flex items-start justify-between border-b border-slate-100 shrink-0">
            <div>
              <span class="text-[10px] font-bold uppercase tracking-wider text-blue-600">Gerador de Provas</span>
               <h3 class="text-lg font-bold text-slate-900 mt-0.5">{{ avaliacao() ? 'Editar Avaliação' : 'Nova Avaliação' }}</h3>
            </div>
            <button type="button" (click)="close.emit()" class="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition cursor-pointer">✕</button>
          </div>
          
          <form id="formAvaliacao" (ngSubmit)="submeter()" class="p-7 space-y-5 overflow-y-auto">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Curso *</label>
                <select [(ngModel)]="cursoId" (ngModelChange)="onCursoChange()" name="cursoId" required
                  class="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:border-blue-600">
                  <option [ngValue]="0" disabled>Selecione o curso</option>
                  @for (c of cursos(); track c.id) {
                    <option [ngValue]="c.id">{{ c.nome }}</option>
                  }
                </select>
              </div>

              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Disciplina *</label>
                <select [(ngModel)]="disciplinaId" (ngModelChange)="onDisciplinaChange()" name="disciplinaId" required class="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:border-blue-600">
                  <option [ngValue]="0" disabled>Selecione a disciplina</option>
                  @for (d of disciplinasFiltradas(); track d.id) {
                    <option [ngValue]="d.id">{{ d.nome }}</option>
                  }
                </select>
              </div>
            </div>
            
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Tipo de Avaliação *</label>
                <select [(ngModel)]="tipo" name="tipo" required class="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:border-blue-600">
                  @for (t of tiposAvaliacao; track t) {
                    <option [value]="t">{{ t }}</option>
                  }
                </select>
              </div>

              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Semestre *</label>
                <input type="text" [(ngModel)]="semestre" name="semestre" required placeholder="Ex: 2026.2" class="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-600" />
              </div>

              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Data da Aplicação *</label>
                <input type="date" [(ngModel)]="dataAvaliacao" name="dataAvaliacao" required class="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-600" />
              </div>
            </div>
            
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Valor da Avaliação *</label>
                <input type="number" step="0.5" min="0.5" [(ngModel)]="valorAvaliacao" name="valorAvaliacao" required class="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-600" />
              </div>

              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Qtd. Múltipla Escolha *</label>
                <input type="number" min="0" step="1" [(ngModel)]="qtdMultiplaEscolha" name="qtdMultiplaEscolha" required class="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-600" />
              </div>

              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Qtd. Abertas *</label>
                <input type="number" min="0" step="1" [(ngModel)]="qtdAbertas" name="qtdAbertas" required class="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-600" />
              </div>
            </div>

            <div class="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-4">
                <div class="flex items-center gap-6 text-xs">
                  <div>
                    <span class="text-slate-400 block">Valor (Soma / Meta)</span>
                    <strong class="text-base font-bold" [ngClass]="valorConfere() ? 'text-emerald-600' : 'text-rose-600'">
                      {{ getValorTotal() | number:'1.1-2' }} / {{ valorAvaliacao | number:'1.1-2' }} pts
                    </strong>
                  </div>
                  <div>
                    <span class="text-slate-400 block">Objetivas</span>
                    <strong class="text-sm font-bold" [ngClass]="qtdObjetivasConfere() ? 'text-emerald-700' : 'text-rose-600'">
                      {{ getQtdObjetivas() }} / {{ qtdMultiplaEscolha }}
                    </strong>
                  </div>
                  <div>
                    <span class="text-slate-400 block">Discursivas</span>
                    <strong class="text-sm font-bold" [ngClass]="qtdAbertasConfere() ? 'text-emerald-700' : 'text-rose-600'">
                      {{ getQtdAbertas() }} / {{ qtdAbertas }}
                    </strong>
                  </div>
                </div>

                <div class="flex flex-wrap items-center gap-3">
                  <button type="button" (click)="sincronizarQuantidades()" [disabled]="selecionadas().size === 0" class="text-xs font-semibold text-slate-600 hover:text-slate-900 disabled:opacity-40 cursor-pointer">
                    Sincronizar qtds com seleção
                  </button>
                  <button type="button" (click)="distribuirNotasIguais()" [disabled]="selecionadas().size === 0" class="text-xs font-semibold text-blue-600 hover:text-blue-800 disabled:opacity-40 cursor-pointer">
                    Distribuir {{ valorAvaliacao || 10 }} pts igualmente
                  </button>
                </div>
              </div>

              @if (selecionadas().size > 0 && !isConfiguracaoValida()) {
                <p class="text-[11px] font-medium text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {{ getMensagemValidacao() }}
                </p>
              }
            </div>
            
            <div class="space-y-2.5">
              <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                Selecione as Questões e Defina a Pontuação *
              </label>

              @if (!disciplinaId) {
                <div class="text-xs text-slate-400 bg-slate-50 rounded-xl p-6 text-center border border-dashed border-slate-200">
                  Selecione uma disciplina acima para carregar as questões disponíveis.
                </div>
              } @else if (questoesDisponiveis().length === 0) {
                <div class="text-xs text-slate-400 bg-slate-50 rounded-xl p-6 text-center border border-dashed border-slate-200">
                  Nenhuma questão cadastrada para esta disciplina. Cadastre questões primeiro no Banco de Questões.
                </div>
              }

              <div class="space-y-2 max-h-64 overflow-y-auto pr-1">
                @for (q of questoesDisponiveis(); track q.id) {
                  <div [ngClass]="isSelecionada(q.id) ? 'border-blue-300 bg-blue-50/40' : 'border-slate-200 bg-white'" class="border rounded-xl p-3.5 flex items-center justify-between gap-3 transition">
                    <label class="flex items-start gap-3 cursor-pointer flex-1">
                      <input type="checkbox" [checked]="isSelecionada(q.id)" (change)="toggleQuestao(q)" class="mt-0.5 w-4 h-4 text-blue-600 rounded cursor-pointer" />
                      <div class="space-y-1 text-xs">
                        <div class="flex items-center gap-2">
                          <span class="font-mono text-slate-400">#{{ q.id }}</span>
                          <span class="font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px]">
                            {{ q.tipo === 'multipla_escolha' ? 'Múltipla Escolha' : 'Aberta' }}
                          </span>
                          <span class="text-[10px] text-slate-400 capitalize">{{ q.dificuldade }}</span>
                        </div>
                        <p class="text-slate-700 line-clamp-2">{{ q.descricao }}</p>
                      </div>
                    </label>

                    @if (isSelecionada(q.id)) {
                      <div class="flex items-center gap-1.5 shrink-0">
                        <input type="number" step="0.5" min="0.5" [ngModel]="getNota(q.id)" (ngModelChange)="setNota(q.id, $event)" [name]="'nota_' + q.id" required class="w-20 px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-right font-semibold bg-white focus:outline-none focus:border-blue-600" />
                        <span class="text-xs text-slate-400">pts</span>
                      </div>
                    }
                  </div>
                }
              </div>
            </div>
          </form>

          <div class="px-7 py-4 flex items-center justify-between border-t border-slate-100 bg-slate-50/50 shrink-0">
            <button type="button" (click)="close.emit()" class="text-xs font-semibold text-slate-500 hover:text-slate-800 px-3 py-2 rounded-xl hover:bg-slate-100 transition cursor-pointer">
              Cancelar
            </button>
            <button type="submit" form="formAvaliacao" [disabled]="!isConfiguracaoValida() || !cursoId || !disciplinaId" class="px-5 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white shadow-sm shadow-blue-600/20 transition cursor-pointer">
               {{ avaliacao() ? 'Salvar Alterações' : 'Gerar Avaliação' }}
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class ExamModalComponent {
  private questionService = inject(QuestionService);

  isOpen = input.required<boolean>();
  cursos = input.required<Curso[]>();
  disciplinas = input.required<Disciplina[]>();
  avaliacao = input<Avaliacao | null>(null);

  close = output<void>();
  save = output<Partial<Avaliacao>>();

  tiposAvaliacao = TIPOS_AVALIACAO;

  cursoId = 0;
  disciplinaId = 0;
  tipo = 'AV1';
  semestre = '2026.2';
  dataAvaliacao = new Date().toISOString().split('T')[0];
  valorAvaliacao = 10;
  qtdMultiplaEscolha = 1;
  qtdAbertas = 1;

  questoesDisponiveis = signal<Questao[]>([]);
  selecionadas = signal(new Map<number, QuestaoSelecionada>());

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.isOpen() || (!changes['isOpen'] && !changes['avaliacao'])) return;

    const av = this.avaliacao();
    this.cursoId = av?.curso_id || 0;
    this.disciplinaId = av?.disciplina_id || 0;
    this.tipo = av?.tipo || 'AV1';
    this.semestre = av?.semestre || '2026.2';
    this.dataAvaliacao = av?.data_avaliacao || new Date().toISOString().split('T')[0];
    this.valorAvaliacao = av?.valor ?? 10;
    this.qtdMultiplaEscolha = av?.qtd_multipla_escolha ?? 1;
    this.qtdAbertas = av?.qtd_abertas ?? 1;
    this.onDisciplinaChange();
  }

  disciplinasFiltradas(): Disciplina[] {
    if (!this.cursoId) return this.disciplinas();
    return this.disciplinas().filter(d => d.curso_id === Number(this.cursoId));
  }

  onCursoChange(): void {
    const filtradas = this.disciplinasFiltradas();
    this.disciplinaId = filtradas[0]?.id || 0;
    this.onDisciplinaChange();
  }

  onDisciplinaChange(): void {
    this.selecionadas.set(new Map());
    if (!this.disciplinaId) {
      this.questoesDisponiveis.set([]);
      return;
    }
    this.questionService.getQuestoes({ disciplina_id: Number(this.disciplinaId), size: 100 }).subscribe({
      next: res => {
        this.questoesDisponiveis.set(res.items);
        const av = this.avaliacao();
        if (!av || av.disciplina_id !== Number(this.disciplinaId)) return;

        const valores = new Map(av.questoes.map(q => [q.questao_id, q.valor_questao]));
        const selecionadas = new Map<number, QuestaoSelecionada>();
        res.items.forEach(q => {
          if (valores.has(q.id)) {
            selecionadas.set(q.id, { questao: q, valor: valores.get(q.id)! });
          }
        });
        this.selecionadas.set(selecionadas);
      }
    });
  }

  isSelecionada(id: number): boolean {
    return this.selecionadas().has(id);
  }

  toggleQuestao(q: Questao): void {
    const mapa = new Map(this.selecionadas());
    if (mapa.has(q.id)) {
      mapa.delete(q.id);
    } else {
      mapa.set(q.id, { questao: q, valor: 2.0 });
    }
    this.selecionadas.set(mapa);
  }

  getNota(id: number): number {
    return this.selecionadas().get(id)?.valor || 0;
  }

  setNota(id: number, valor: number): void {
    const mapa = new Map(this.selecionadas());
    const item = mapa.get(id);
    if (item) {
      mapa.set(id, { ...item, valor: Number(valor) || 0 });
      this.selecionadas.set(mapa);
    }
  }

  distribuirNotasIguais(): void {
    const mapa = new Map(this.selecionadas());
    const qtd = mapa.size;
    if (qtd === 0) return;

    const totalAlvo = Number(this.valorAvaliacao) > 0 ? Number(this.valorAvaliacao) : 10;
    const base = Math.floor((totalAlvo / qtd) * 100) / 100;
    let acumulado = 0;
    const keys = Array.from(mapa.keys());

    keys.forEach((id, idx) => {
      const item = mapa.get(id)!;
      if (idx === keys.length - 1) {
        mapa.set(id, { ...item, valor: Number((totalAlvo - acumulado).toFixed(2)) });
      } else {
        mapa.set(id, { ...item, valor: base });
        acumulado += base;
      }
    });
    this.selecionadas.set(mapa);
  }

  sincronizarQuantidades(): void {
    this.qtdMultiplaEscolha = this.getQtdObjetivas();
    this.qtdAbertas = this.getQtdAbertas();
  }

  valorConfere(): boolean {
    return Number(this.valorAvaliacao) > 0 && Math.abs(this.getValorTotal() - Number(this.valorAvaliacao)) <= 0.01;
  }

  qtdObjetivasConfere(): boolean {
    return this.getQtdObjetivas() === Number(this.qtdMultiplaEscolha);
  }

  qtdAbertasConfere(): boolean {
    return this.getQtdAbertas() === Number(this.qtdAbertas);
  }

  isConfiguracaoValida(): boolean {
    const totalQtds = Number(this.qtdMultiplaEscolha) + Number(this.qtdAbertas);
    return (
      this.selecionadas().size > 0 &&
      totalQtds > 0 &&
      this.qtdObjetivasConfere() &&
      this.qtdAbertasConfere() &&
      this.valorConfere()
    );
  }

  getMensagemValidacao(): string {
    if (Number(this.qtdMultiplaEscolha) + Number(this.qtdAbertas) <= 0) {
      return 'Informe pelo menos 1 questão (objetiva ou discursiva) para a avaliação.';
    }
    if (!this.qtdObjetivasConfere() || !this.qtdAbertasConfere()) {
      return 'A quantidade de questões selecionadas deve coincidir com os valores informados acima (ou clique em "Sincronizar qtds com seleção").';
    }
    if (!this.valorConfere()) {
      return 'A soma das notas das questões selecionadas deve ser igual ao Valor da Avaliação informado.';
    }
    return '';
  }

  getValorTotal(): number {
    let soma = 0;
    this.selecionadas().forEach(item => (soma += item.valor));
    return Number(soma.toFixed(2));
  }

  getQtdObjetivas(): number {
    let count = 0;
    this.selecionadas().forEach(item => {
      if (item.questao.tipo === 'multipla_escolha') count++;
    });
    return count;
  }

  getQtdAbertas(): number {
    let count = 0;
    this.selecionadas().forEach(item => {
      if (item.questao.tipo === 'aberta') count++;
    });
    return count;
  }

  submeter(): void {
    if (!this.cursoId || !this.disciplinaId || !this.isConfiguracaoValida()) return;

    const questoesPayload = Array.from(this.selecionadas().values()).map(item => ({
      questao_id: item.questao.id,
      valor_questao: item.valor
    }));

    this.save.emit({
      curso_id: Number(this.cursoId),
      disciplina_id: Number(this.disciplinaId),
      semestre: this.semestre,
      data_avaliacao: this.dataAvaliacao,
      tipo: this.tipo,
      valor: Number(this.valorAvaliacao),
      qtd_multipla_escolha: Number(this.qtdMultiplaEscolha),
      qtd_abertas: Number(this.qtdAbertas),
      questoes: questoesPayload
    });
  }
}