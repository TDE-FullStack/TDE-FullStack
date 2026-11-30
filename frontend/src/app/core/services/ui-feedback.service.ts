import { Injectable, signal, computed } from '@angular/core';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: number;
  type: ToastType;
  title: string;
  message?: string;
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}

interface ConfirmState extends ConfirmOptions {
  resolve: (result: boolean) => void;
}

@Injectable({
  providedIn: 'root'
})
export class UiFeedbackService {
  toasts = signal<ToastMessage[]>([]);
  confirmDialog = signal<ConfirmState | null>(null);

  private activeRequests = signal(0);
  isBusy = computed(() => this.activeRequests() > 0);

  private nextId = 1;

  startLoading(): void {
    this.activeRequests.update(n => n + 1);
  }

  stopLoading(): void {
    this.activeRequests.update(n => Math.max(0, n - 1));
  }

  showToast(type: ToastType, title: string, message?: string, duration = 4000): void {
    const id = this.nextId++;
    this.toasts.update(list => [...list, { id, type, title, message }]);

    if (duration > 0) {
      setTimeout(() => this.dismissToast(id), duration);
    }
  }

  success(title: string, message?: string): void {
    this.showToast('success', title, message);
  }

  error(title: string, message?: string): void {
    this.showToast('error', title, message, 5500);
  }

  info(title: string, message?: string): void {
    this.showToast('info', title, message);
  }

  dismissToast(id: number): void {
    this.toasts.update(list => list.filter(t => t.id !== id));
  }

  confirm(options: ConfirmOptions): Promise<boolean> {
    return new Promise<boolean>(resolve => {
      this.confirmDialog.set({
        confirmText: 'Confirmar',
        cancelText: 'Cancelar',
        danger: true,
        ...options,
        resolve
      });
    });
  }

  resolveConfirm(result: boolean): void {
    const current = this.confirmDialog();
    if (current) {
      current.resolve(result);
      this.confirmDialog.set(null);
    }
  }
}