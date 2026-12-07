import { Component, input, output } from '@angular/core';
import { NgClass } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Curso, Disciplina } from '../../../models/api.models';

@Component({
  selector: 'app-discipline-table',
  standalone: true,
  imports: [NgClass, FormsModule],
  template: `
    <section class="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
      <div class="px-6 py-4 border-b border-slate-100 bg-slate-50/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-bold text-slate-900">{{ titulo() }}</h2>
          <p class="text-xs text-slate-500">
            {{ totalItens() || disciplinas().length }} {{ (totalItens() || disciplinas().length) === 1 ? 'disciplina listada' : 'disciplinas listadas' }}
          </p>
        </div>

        <input type="text" [ngModel]="busca()" (ngModelChange)="buscaChange.emit($event)" placeholder="Filtrar disciplina..." class="px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl w-full sm:w-60 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition" />
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-sm">
          <thead>
            <tr class="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/40">
              <th class="py-3.5 px-6">Disciplina</th>
              @if (mostrarColunaCurso()) {
                <th class="py-3.5 px-4">Curso</th>
              }
              <th class="py-3.5 px-4">Carga</th>
              <th class="py-3.5 px-4">Turno</th>
              @if (isAdmin()) {
                <th class="py-3.5 px-6 text-right">Ações</th>
              }
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            @for (d of disciplinas(); track d.id) {
              <tr class="hover:bg-blue-50/30 transition">
                <td class="py-4 px-6">
                  <div class="font-semibold text-slate-900">{{ d.nome }}</div>
                  @if (d.descricao) {
                    <div class="text-xs text-slate-500 mt-0.5 line-clamp-1">{{ d.descricao }}</div>
                  }
                </td>
                @if (mostrarColunaCurso()) {
                  <td class="py-4 px-4 text-xs font-medium text-slate-600">
                    {{ getCursoNome(d.curso_id) }}
                  </td>
                }
                <td class="py-4 px-4 font-semibold text-xs text-slate-700">
                  {{ d.carga_horaria }}h
                </td>
                <td class="py-4 px-4">
                  <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold"
                    [ngClass]="d.turno === 'Noturno'
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'bg-amber-50 text-amber-700'">
                    {{ d.turno }}
                  </span>
                </td>
                @if (isAdmin()) {
                  <td class="py-4 px-6 text-right space-x-3 text-xs font-semibold">
                    <button (click)="editDisciplina.emit(d)" class="text-blue-600 hover:text-blue-800 cursor-pointer">
                      Editar
                    </button>
                    <button (click)="deleteDisciplina.emit(d.id)" class="text-rose-500 hover:text-rose-700 cursor-pointer">
                      Excluir
                    </button>
                  </td>
                }
              </tr>
            } @empty {
              <tr>
                <td colspan="5" class="py-12 text-center text-xs text-slate-400">
                  Nenhuma disciplina encontrada para este filtro.
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      @if (totalPages() > 1) {
        <div class="px-6 py-3.5 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between text-xs">
          <span class="text-slate-500">
            Mostrando {{ disciplinas().length }} de {{ totalItens() || disciplinas().length }} disciplinas (Página {{ page() }} de {{ totalPages() }})
          </span>
          <div class="flex items-center gap-2">
            <button
              type="button"
              (click)="pageChange.emit(page() - 1)"
              [disabled]="page() <= 1"
              class="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer">
              <- Anterior
            </button>
            <button
              type="button"
              (click)="pageChange.emit(page() + 1)"
              [disabled]="page() >= totalPages()"
              class="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer">
              Próxima ->
            </button>
          </div>
        </div>
      }
    </section>
  `
})
export class DisciplineTableComponent {
  titulo = input.required<string>();
  disciplinas = input.required<Disciplina[]>();
  cursos = input.required<Curso[]>();
  mostrarColunaCurso = input<boolean>(true);
  busca = input<string>('');
  isAdmin = input<boolean>(false);
  page = input<number>(1);
  totalPages = input<number>(1);
  totalItens = input<number>(0);

  buscaChange = output<string>();
  pageChange = output<number>();
  editDisciplina = output<Disciplina>();
  deleteDisciplina = output<number>();

  getCursoNome(cursoId: number): string {
    return this.cursos().find(c => c.id === cursoId)?.nome || `Curso #${cursoId}`;
  }
}