import { Component, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Avaliacao, TemplateAvaliacao } from '../../../core/services/evaluation.service';

@Component({
  selector: 'app-exam-card',
  standalone: true,
  imports: [FormsModule],
  template: `
    <article class="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs hover:border-slate-300 transition space-y-4">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="space-y-1.5">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-[11px] font-mono text-slate-400">#{{ avaliacao().id }}</span>
            <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700">
              {{ avaliacao().tipo }}
            </span>
            <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
              Semestre {{ avaliacao().semestre }}
            </span>
            <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
              {{ avaliacao().valor }} pts
            </span>
          </div>

          <h3 class="text-base font-bold text-slate-900">
            {{ disciplinaNome() }} <span class="text-xs font-normal text-slate-400">• {{ cursoNome() }}</span>
          </h3>

          <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span>Docente: <strong class="text-slate-700">{{ avaliacao().docente || ('Autor #' + avaliacao().autor_id) }}</strong></span>
            <span>Aplicação: <strong class="text-slate-700">{{ formatarData(avaliacao().data_avaliacao) }}</strong></span>
            <span>Elaboração: <strong class="text-slate-700">{{ formatarData(avaliacao().data_elaboracao) }}</strong></span>
            <span>{{ avaliacao().qtd_multipla_escolha }} objetiva(s) • {{ avaliacao().qtd_abertas }} discursiva(s)</span>
          </div>
        </div>
        
        <div class="flex flex-wrap items-center gap-2.5">
          <select [(ngModel)]="templateSelecionadoId" class="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600">
            @for (t of templates(); track t.id) {
              <option [ngValue]="t.id">{{ t.nome }}</option>
            }
          </select>

          <button (click)="baixarPdf()" [disabled]="!templateSelecionadoId || baixando()" class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 transition cursor-pointer flex items-center gap-1.5">
            <span>{{ baixando() ? 'Gerando...' : 'Baixar PDF' }}</span>
          </button>

          <button (click)="expandido.set(!expandido())" class="px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 text-slate-600 hover:bg-slate-50 transition cursor-pointer">
            {{ expandido() ? 'Ocultar questões' : 'Ver questões (' + avaliacao().questoes.length + ')' }}
          </button>

          @if (canDelete()) {
            <button (click)="delete.emit(avaliacao().id)" class="px-2.5 py-2 text-xs font-semibold text-rose-500 hover:text-rose-700 cursor-pointer">
              Excluir
            </button>
          }

          @if (canEdit()) {
            <button (click)="edit.emit(avaliacao())" class="px-2.5 py-2 text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer">
              Editar
            </button>
          }
        </div>
      </div>

      @if (expandido()) {
        <div class="pt-4 border-t border-slate-100 space-y-2.5">
          @for (q of avaliacao().questoes; track q.questao_id; let i = $index) {
            <div class="bg-slate-50/80 border border-slate-200/70 rounded-xl px-4 py-3 flex items-start justify-between gap-4 text-xs">
              <div class="space-y-1">
                <div class="flex items-center gap-2">
                  <span class="font-bold text-slate-700">Questão {{ i + 1 }}</span>
                  <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                    {{ q.tipo === 'multipla_escolha' ? 'Múltipla Escolha' : 'Aberta' }}
                  </span>
                </div>
                <p class="text-slate-600 leading-relaxed">{{ q.descricao }}</p>
              </div>
              <span class="font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg shrink-0">
                {{ q.valor_questao }} pts
              </span>
            </div>
          }
        </div>
      }
    </article>
  `
})
export class ExamCardComponent {
  avaliacao = input.required<Avaliacao>();
  cursoNome = input.required<string>();
  disciplinaNome = input.required<string>();
  templates = input.required<TemplateAvaliacao[]>();
  canDelete = input<boolean>(false);
  canEdit = input<boolean>(false);

  exportPdf = output<{ avaliacaoId: number; templateId: number }>();
  delete = output<number>();
  edit = output<Avaliacao>();

  expandido = signal(false);
  baixando = signal(false);
  templateSelecionadoId: number | null = null;

  ngOnChanges(): void {
    if (!this.templateSelecionadoId && this.templates().length > 0) {
      this.templateSelecionadoId = this.templates()[0].id;
    }
  }

  formatarData(isoDate: string): string {
    if (!isoDate) return '';
    const [ano, mes, dia] = isoDate.split('-');
    return `${dia}/${mes}/${ano}`;
  }

  baixarPdf(): void {
    if (!this.templateSelecionadoId) return;
    this.exportPdf.emit({
      avaliacaoId: this.avaliacao().id,
      templateId: this.templateSelecionadoId
    });
  }
}