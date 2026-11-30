import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Curso, Disciplina } from '../../../models/api.models';

@Component({
  selector: 'app-academic-drawers',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div *ngIf="mode() === 'curso'" (click)="close.emit()" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
      <div (click)="$event.stopPropagation()" class="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div class="px-7 pt-6 pb-4 flex items-start justify-between border-b border-slate-100">
          <div>
            <span class="text-[10px] font-bold uppercase tracking-wider text-blue-600">Catálogo Acadêmico</span>
            <h3 class="text-lg font-bold text-slate-900 mt-0.5">
              {{ editingId() ? 'Editar Curso' : 'Cadastrar Novo Curso' }}
            </h3>
          </div>
          <button (click)="close.emit()" class="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition cursor-pointer">✕</button>
        </div>
        
        <form (ngSubmit)="saveCurso.emit()" class="p-7 space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div class="sm:col-span-2">
              <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Nome do Curso *</label>
              <input type="text" [(ngModel)]="cursoForm().nome" name="cursoNome" required placeholder="Ex: Engenharia de Computação"
                class="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition" />
            </div>

            <div>
              <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Modalidade *</label>
              <select [(ngModel)]="cursoForm().formato_aula" name="formatoAula" required
                class="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition">
                <option value="presencial">Presencial</option>
                <option value="EAD">EAD</option>
                <option value="semi-presencial">Semi-presencial</option>
              </select>
            </div>
          </div>

          <div>
            <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Descrição / Ementa</label>
            <textarea [(ngModel)]="cursoForm().descricao" name="cursoDesc" rows="3" placeholder="Ementa resumida ou observações sobre o curso..."
              class="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition"></textarea>
          </div>
          
          <div class="pt-4 flex items-center justify-between border-t border-slate-100">
            <button type="button" (click)="close.emit()" class="text-xs font-semibold text-slate-500 hover:text-slate-800 px-3 py-2 rounded-xl hover:bg-slate-100 transition cursor-pointer">
              Cancelar
            </button>
            <button type="submit" class="px-5 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-600/20 transition cursor-pointer">
              {{ editingId() ? 'Salvar Alterações' : 'Criar Curso' }}
            </button>
          </div>
        </form>
      </div>
    </div>
    
    <div *ngIf="mode() === 'disciplina'" (click)="close.emit()" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
      <div (click)="$event.stopPropagation()" class="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div class="px-7 pt-6 pb-4 flex items-start justify-between border-b border-slate-100">
          <div>
            <span class="text-[10px] font-bold uppercase tracking-wider text-blue-600">Grade Curricular</span>
            <h3 class="text-lg font-bold text-slate-900 mt-0.5">
              {{ editingId() ? 'Editar Disciplina' : 'Cadastrar Nova Disciplina' }}
            </h3>
          </div>
          <button (click)="close.emit()" class="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition cursor-pointer">✕</button>
        </div>
        
        <form (ngSubmit)="saveDisciplina.emit()" class="p-7 space-y-4">
          <div>
            <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Curso Vinculado *</label>
            <select [(ngModel)]="discForm().curso_id" name="discCurso" required
              class="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition">
              <option [ngValue]="0" disabled>Selecione um curso</option>
              <option *ngFor="let c of cursos()" [ngValue]="c.id">{{ c.nome }}</option>
            </select>
          </div>

          <div>
            <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Nome da Disciplina *</label>
            <input type="text" [(ngModel)]="discForm().nome" name="discNome" required placeholder="Ex: Arquitetura de Computadores"
              class="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition" />
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Carga Horária (h) *</label>
              <input type="number" [(ngModel)]="discForm().carga_horaria" name="cargaHoraria" required min="1"
                class="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition" />
            </div>

            <div>
              <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Turno *</label>
              <select [(ngModel)]="discForm().turno" name="turno" required
                class="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition">
                <option value="Vespertino">Vespertino</option>
                <option value="Noturno">Noturno</option>
              </select>
            </div>
          </div>

          <div>
            <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">Descrição / Ementa</label>
            <textarea [(ngModel)]="discForm().descricao" name="discDesc" rows="3" placeholder="Conteúdo programático resumido..."
              class="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition"></textarea>
          </div>
          
          <div class="pt-4 flex items-center justify-between border-t border-slate-100">
            <button type="button" (click)="close.emit()" class="text-xs font-semibold text-slate-500 hover:text-slate-800 px-3 py-2 rounded-xl hover:bg-slate-100 transition cursor-pointer">
              Cancelar
            </button>
            <button type="submit" class="px-5 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-600/20 transition cursor-pointer">
              {{ editingId() ? 'Salvar Alterações' : 'Criar Disciplina' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class AcademicDrawersComponent {
  mode = input.required<'none' | 'curso' | 'disciplina'>();
  editingId = input<number | null>(null);
  cursos = input.required<Curso[]>();
  cursoForm = input.required<Partial<Curso>>();
  discForm = input.required<Partial<Disciplina>>();

  close = output<void>();
  saveCurso = output<void>();
  saveDisciplina = output<void>();
}