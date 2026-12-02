import { Component, inject } from '@angular/core';
import { NgClass } from '@angular/common';
import { UiFeedbackService } from '../../core/services/ui-feedback.service';

@Component({
  selector: 'app-ui-feedback-container',
  standalone: true,
  imports: [NgClass],
  template: `
    @if (ui.isBusy()) {
      <div class="fixed top-0 left-0 right-0 z-[120] h-1 bg-blue-100 overflow-hidden">
        <div class="h-full bg-blue-600 animate-pulse w-full"></div>
      </div>
    }
    
    <div class="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 w-full max-w-sm pointer-events-none px-4 sm:px-0">
      @for (toast of ui.toasts(); track toast.id) {
        <div [ngClass]="{ 'border-emerald-200 bg-white text-slate-800': toast.type === 'success', 'border-rose-200 bg-white text-slate-800': toast.type === 'error', 'border-blue-200 bg-white text-slate-800': toast.type === 'info' }" class="pointer-events-auto border rounded-2xl p-4 shadow-xl shadow-slate-900/10 flex items-start gap-3 transition-all">
          <span [ngClass]="{ 'bg-emerald-100 text-emerald-600': toast.type === 'success', 'bg-rose-100 text-rose-600': toast.type === 'error', 'bg-blue-100 text-blue-600': toast.type === 'info' }" class="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold mt-0.5">
            @switch (toast.type) {
              @case ('success') { <span>✓</span> }
              @case ('error') { <span>!</span> }
              @default { <span>i</span> }
            }
          </span>

          <div class="flex-1 min-w-0">
            <p class="text-xs font-bold text-slate-900">{{ toast.title }}</p>
            @if (toast.message) {
              <p class="text-xs text-slate-500 mt-0.5 leading-relaxed">
                {{ toast.message }}
              </p>
            }
          </div>

          <button type="button" (click)="ui.dismissToast(toast.id)" class="text-slate-400 hover:text-slate-700 text-xs p-1 rounded-lg hover:bg-slate-100 transition cursor-pointer">
            ✕
          </button>
        </div>
      }
    </div>
    
    @if (ui.confirmDialog(); as dialog) {
      <div class="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs">
        <div class="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden">
          <div class="p-6 space-y-3">
            <div class="flex items-center gap-3">
              <span [ngClass]="dialog.danger ? 'bg-rose-50 text-rose-600' : 'bg-blue-50 text-blue-600'" class="w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-base shrink-0">
                {{ dialog.danger ? '!' : '?' }}
              </span>
              <h3 class="text-base font-bold text-slate-900">{{ dialog.title }}</h3>
            </div>

            <p class="text-xs text-slate-500 leading-relaxed pl-[52px]">
              {{ dialog.message }}
            </p>
          </div>

          <div class="px-6 py-4 bg-slate-50/70 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button type="button" (click)="ui.resolveConfirm(false)" class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200/70 transition cursor-pointer">
              {{ dialog.cancelText }}
            </button>

            <button type="button" (click)="ui.resolveConfirm(true)" [ngClass]="dialog.danger ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20' : 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20'" class="px-4 py-2 rounded-xl text-xs font-semibold text-white shadow-sm transition cursor-pointer">
              {{ dialog.confirmText }}
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class UiFeedbackContainerComponent {
  public ui = inject(UiFeedbackService);
}
