import { Component, input, output } from '@angular/core';
import { NgClass } from '@angular/common';
import { Questao } from '../../../models/api.models';

@Component({
  selector: 'app-question-card',
  standalone: true,
  imports: [NgClass],
  template: `
    <article class="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs hover:border-slate-300 transition space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-[11px] font-mono text-slate-400">#{{ questao().id }}</span>

          <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700">
            {{ disciplinaNome() }}
          </span>

          <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
            [ngClass]="questao().tipo === 'multipla_escolha'
              ? 'bg-indigo-50 text-indigo-700'
              : 'bg-slate-100 text-slate-700'">
            {{ questao().tipo === 'multipla_escolha' ? 'Múltipla Escolha' : 'Discursiva / Aberta' }}
          </span>

          @if (questao().tipo === 'multipla_escolha') {
            <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
              {{ questao().opcoes?.length || 0 }} opções
            </span>
          }

          <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full capitalize"
            [ngClass]="{
              'bg-emerald-50 text-emerald-700': questao().dificuldade === 'facil',
              'bg-amber-50 text-amber-700': questao().dificuldade === 'media',
              'bg-rose-50 text-rose-700': questao().dificuldade === 'dificil'
            }">
            {{ formatarDificuldade(questao().dificuldade) }}
          </span>
        </div>

        @if (canEdit()) {
          <div class="flex items-center gap-3 text-xs font-semibold">
            <button (click)="edit.emit(questao())" class="text-blue-600 hover:text-blue-800 cursor-pointer">
              Editar
            </button>
            <button (click)="delete.emit(questao().id)" class="text-rose-500 hover:text-rose-700 cursor-pointer">
              Excluir
            </button>
          </div>
        }
      </div>
      
      <p class="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
        {{ questao().descricao }}
      </p>
      
      @if (questao().tipo === 'multipla_escolha' && questao().opcoes?.length) {
        <div class="pt-2 space-y-2">
          @for (op of questao().opcoes || []; track op.id ?? $index; let i = $index) {
            <div [ngClass]="op.correta ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950' : 'bg-slate-50/70 border-slate-200/70 text-slate-700'" class="px-3.5 py-2 rounded-xl border text-xs flex items-center justify-between gap-3">
              <div class="flex items-center gap-2.5">
                <span class="font-bold uppercase text-slate-400">{{ getLetra(i) }})</span>
                <span>{{ op.texto }}</span>
              </div>
              @if (op.correta) {
                <span class="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full shrink-0">
                  Correta
                </span>
              }
            </div>
          }
        </div>
      }
    </article>
  `
})
export class QuestionCardComponent {
  questao = input.required<Questao>();
  disciplinaNome = input.required<string>();
  canEdit = input<boolean>(false);

  edit = output<Questao>();
  delete = output<number>();

  getLetra(index: number): string {
    return String.fromCharCode(65 + index);
  }

  formatarDificuldade(dif: string): string {
    const mapa: Record<string, string> = {
      facil: 'Fácil',
      media: 'Média',
      dificil: 'Difícil'
    };
    return mapa[dif] || dif;
  }
}