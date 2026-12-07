import { Component, input, output } from '@angular/core';
import { NgClass } from '@angular/common';
import { Curso, Disciplina } from '../../../models/api.models';

@Component({
  selector: 'app-course-sidebar',
  standalone: true,
  imports: [NgClass],
  template: `
    <aside class="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
      <div class="px-5 py-3.5 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between">
        <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Cursos ({{ totalCursos() || cursos().length }})
        </span>
      </div>

      <div class="divide-y divide-slate-100">
        <div (click)="selectCurso.emit(null)" [ngClass]="selectedCursoId() === null ? 'bg-blue-50/70 border-l-4 border-l-blue-600' : 'hover:bg-slate-50 border-l-4 border-l-transparent'" class="px-4 py-3.5 cursor-pointer transition flex items-center justify-between">
          <div>
            <p class="text-sm font-semibold" [ngClass]="selectedCursoId() === null ? 'text-blue-950' : 'text-slate-800'">
              Todos os cursos
            </p>
            <p class="text-xs text-slate-500">Exibir grade completa</p>
          </div>
          <span [ngClass]="selectedCursoId() === null ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'" class="text-xs font-bold px-2.5 py-0.5 rounded-full transition">
            {{ disciplinas().length }}
          </span>
        </div>
        
        @for (c of cursos(); track c.id) {
          <div (click)="selectCurso.emit(c.id)" [ngClass]="selectedCursoId() === c.id ? 'bg-blue-50/70 border-l-4 border-l-blue-600' : 'hover:bg-slate-50 border-l-4 border-l-transparent'" class="px-4 py-4 cursor-pointer transition group">
            <div class="flex items-start justify-between gap-2">
              <div class="space-y-1.5">
                <p class="text-sm font-semibold leading-snug" [ngClass]="selectedCursoId() === c.id ? 'text-blue-950' : 'text-slate-900'">
                  {{ c.nome }}
                </p>
                <div class="flex items-center gap-2">
                  <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
                    [ngClass]="{
                      'bg-emerald-50 text-emerald-700': c.formato_aula === 'presencial',
                      'bg-sky-50 text-sky-700': c.formato_aula === 'EAD',
                      'bg-violet-50 text-violet-700': c.formato_aula === 'semi-presencial'
                    }">
                    {{ c.formato_aula }}
                  </span>
                  <span class="text-[11px] text-slate-400 font-mono">#{{ c.id }}</span>
                </div>
              </div>

              <span [ngClass]="selectedCursoId() === c.id ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'" class="text-xs font-bold px-2.5 py-0.5 rounded-full shrink-0 transition">
                {{ contarDisciplinas(c.id) }}
              </span>
            </div>

            @if (c.descricao) {
              <p class="text-xs text-slate-500 mt-2 line-clamp-2">{{ c.descricao }}</p>
            }
            
            @if (isAdmin()) {
              <div class="mt-3 pt-2 border-t border-slate-100 flex items-center gap-4 text-xs">
                <button (click)="onEdit(c, $event)" class="text-blue-600 hover:text-blue-800 font-semibold cursor-pointer">
                  Editar
                </button>
                <button (click)="onDelete(c.id, $event)" class="text-rose-500 hover:text-rose-700 font-semibold cursor-pointer">
                  Excluir
                </button>
              </div>
            }
          </div>
        } @empty {
          <div class="p-8 text-center text-xs text-slate-400">
            Nenhum curso cadastrado.
          </div>
        }
      </div>

      @if (totalPages() > 1) {
        <div class="px-4 py-3 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between text-xs">
          <button
            type="button"
            (click)="pageChange.emit(page() - 1)"
            [disabled]="page() <= 1"
            class="px-2.5 py-1 rounded-lg border border-slate-200 font-semibold text-slate-600 hover:bg-white disabled:opacity-40 cursor-pointer">
            <- Anterior
          </button>
          <span class="text-slate-500 font-medium">Pág. {{ page() }}/{{ totalPages() }}</span>
          <button
            type="button"
            (click)="pageChange.emit(page() + 1)"
            [disabled]="page() >= totalPages()"
            class="px-2.5 py-1 rounded-lg border border-slate-200 font-semibold text-slate-600 hover:bg-white disabled:opacity-40 cursor-pointer">
            Próxima ->
          </button>
        </div>
      }
    </aside>
  `
})
export class CourseSidebarComponent {
  cursos = input.required<Curso[]>();
  disciplinas = input.required<Disciplina[]>();
  selectedCursoId = input.required<number | null>();
  isAdmin = input<boolean>(false);
  page = input<number>(1);
  totalPages = input<number>(1);
  totalCursos = input<number>(0);

  selectCurso = output<number | null>();
  pageChange = output<number>();
  editCurso = output<Curso>();
  deleteCurso = output<number>();

  contarDisciplinas(cursoId: number): number {
    return this.disciplinas().filter(d => d.curso_id === cursoId).length;
  }

  onEdit(curso: Curso, event: Event): void {
    event.stopPropagation();
    this.editCurso.emit(curso);
  }

  onDelete(id: number, event: Event): void {
    event.stopPropagation();
    this.deleteCurso.emit(id);
  }
}