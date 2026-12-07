import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Disciplina, Questao } from '../../../models/api.models';

@Component({
  selector: 'app-question-modal',
  standalone: true,
  imports: [FormsModule],
  template: `
    @if (isOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
        <div class="bg-white w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden">
          <div class="px-7 pt-6 pb-4 flex items-start justify-between border-b border-slate-100 shrink-0">
            <div>
              <span class="text-[10px] font-bold uppercase tracking-wider text-blue-600">Banco de Questões</span>
              <h3 class="text-lg font-bold text-slate-900 mt-0.5">
                {{ editingId() ? 'Editar Questão' : 'Cadastrar Nova Questão' }}
              </h3>
            </div>
            <button type="button" (click)="close.emit()" class="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition cursor-pointer">✕</button>
          </div>
          
          <form id="formQuestao" (ngSubmit)="save.emit()" class="p-7 space-y-5 overflow-y-auto">
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Disciplina *</label>
                <select [(ngModel)]="form().disciplina_id" name="disciplinaId" required
                  class="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600">
                  <option [ngValue]="0" disabled>Selecione</option>
                  @for (d of disciplinas(); track d.id) {
                    <option [ngValue]="d.id">{{ d.nome }}</option>
                  }
                </select>
              </div>

              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Tipo *</label>
                <select [(ngModel)]="form().tipo" (ngModelChange)="onTipoChange($event)" name="tipo" required
                  class="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600">
                  <option value="multipla_escolha">Múltipla Escolha</option>
                  <option value="aberta">Discursiva / Aberta</option>
                </select>
              </div>

              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Dificuldade *</label>
                <select [(ngModel)]="form().dificuldade" name="dificuldade" required
                  class="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600">
                  <option value="facil">Fácil</option>
                  <option value="media">Média</option>
                  <option value="dificil">Difícil</option>
                </select>
              </div>
            </div>

            <div>
              <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Enunciado da Questão *</label>
              <textarea [(ngModel)]="form().descricao" name="descricao" rows="4" required placeholder="Digite o enunciado completo da questão..."
                class="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"></textarea>
            </div>
            
            @if (form().tipo === 'multipla_escolha') {
              <div class="space-y-3 pt-2 border-t border-slate-100">
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <label class="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    Alternativas (Marque a correta) *
                  </label>

                  <div class="flex items-center gap-3">
                    <label class="flex items-center gap-2 text-xs text-slate-600">
                      <span class="font-semibold">Quantidade de opções:</span>
                      <input
                        type="number"
                        min="2"
                        max="10"
                        [ngModel]="form().opcoes?.length || 2"
                        (ngModelChange)="definirQuantidadeOpcoes($event)"
                        name="qtdOpcoes"
                        class="w-16 px-2 py-1 border border-slate-200 rounded-lg text-xs text-center font-semibold bg-white focus:outline-none focus:border-blue-600"
                      />
                    </label>
                    <button type="button" (click)="adicionarOpcao()" class="text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer">
                      + Adicionar alternativa
                    </button>
                  </div>
                </div>

                <div class="space-y-2.5">
                  @for (op of form().opcoes || []; track $index; let i = $index) {
                    <div class="flex items-center gap-2.5">
                      <input type="radio" name="opcaoCorreta" [checked]="op.correta" (change)="marcarCorreta(i)" class="w-4 h-4 text-blue-600 cursor-pointer" title="Marcar como resposta correta" />
                      <span class="text-xs font-bold uppercase text-slate-400 w-5">{{ getLetra(i) }})</span>
                      <input
                        type="text"
                        [(ngModel)]="op.texto"
                        [name]="'opcaoTexto_' + i"
                        required
                        placeholder="Texto da alternativa..."
                        class="flex-1 px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      />
                      @if ((form().opcoes?.length || 0) > 2) {
                        <button type="button" (click)="removerOpcao(i)" class="text-slate-400 hover:text-rose-600 px-2 py-1 text-xs cursor-pointer" title="Remover alternativa">
                          X
                        </button>
                      }
                    </div>
                  }
                </div>
              </div>
            }
          </form>
          
          <div class="px-7 py-4 flex items-center justify-between border-t border-slate-100 bg-slate-50/50 shrink-0">
            <button type="button" (click)="close.emit()" class="text-xs font-semibold text-slate-500 hover:text-slate-800 px-3 py-2 rounded-xl hover:bg-slate-100 transition cursor-pointer">
              Cancelar
            </button>
            <button type="submit" form="formQuestao" class="px-5 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-600/20 transition cursor-pointer">
              {{ editingId() ? 'Salvar Alterações' : 'Cadastrar Questão' }}
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class QuestionModalComponent {
  isOpen = input.required<boolean>();
  editingId = input<number | null>(null);
  disciplinas = input.required<Disciplina[]>();
  form = input.required<Partial<Questao>>();

  close = output<void>();
  save = output<void>();

  getLetra(index: number): string {
    return String.fromCharCode(65 + index);
  }

  onTipoChange(novoTipo: 'aberta' | 'multipla_escolha'): void {
    const current = this.form();
    if (novoTipo === 'multipla_escolha' && (!current.opcoes || current.opcoes.length === 0)) {
      current.opcoes = [
        { texto: '', correta: true },
        { texto: '', correta: false },
        { texto: '', correta: false },
        { texto: '', correta: false }
      ];
    }
  }

  adicionarOpcao(): void {
    const current = this.form();
    if (!current.opcoes) current.opcoes = [];
    if (current.opcoes.length >= 10) return;
    current.opcoes.push({ texto: '', correta: false });
  }

  definirQuantidadeOpcoes(qtd: number): void {
    const alvo = Math.max(2, Math.min(10, Math.floor(Number(qtd) || 2)));
    const current = this.form();
    if (!current.opcoes) {
      current.opcoes = [];
    }
    while (current.opcoes.length < alvo) {
      current.opcoes.push({ texto: '', correta: current.opcoes.length === 0 });
    }
    while (current.opcoes.length > alvo) {
      current.opcoes.pop();
    }
    if (current.opcoes.length > 0 && !current.opcoes.some(op => op.correta)) {
      current.opcoes[0].correta = true;
    }
  }

  removerOpcao(index: number): void {
    const current = this.form();
    if (!current.opcoes || current.opcoes.length <= 2) return;
    const eraCorreta = current.opcoes[index].correta;
    current.opcoes.splice(index, 1);
    if (eraCorreta && current.opcoes.length > 0) {
      current.opcoes[0].correta = true;
    }
  }

  marcarCorreta(index: number): void {
    const current = this.form();
    current.opcoes?.forEach((op, i) => (op.correta = i === index));
  }
}