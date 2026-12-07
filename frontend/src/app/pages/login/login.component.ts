import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="min-h-screen flex items-center justify-center p-4">
      <div class="w-full max-w-md bg-white rounded-xl shadow-md p-8 border border-slate-200">
        <h2 class="text-2xl font-bold text-slate-900">Gestão de Avaliações</h2>
        <p class="text-sm text-slate-500 mt-1 mb-6">Acesse o sistema com suas credenciais</p>

        @if (errorMessage()) {
          <div class="bg-red-50 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-sm mb-4">
            {{ errorMessage() }}
          </div>
        }

        <form (ngSubmit)="onSubmit()" class="space-y-4">
          <div>
            <label for="email" class="block text-sm font-semibold text-slate-700 mb-1">E-mail</label>
            <input id="email" type="email" [(ngModel)]="email" name="email" placeholder="admin@email.com" required class="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
          </div>

          <div>
            <label for="senha" class="block text-sm font-semibold text-slate-700 mb-1">Senha</label>
            <input id="senha" type="password" [(ngModel)]="senha" name="senha" placeholder="••••••••" required class="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
          </div>

          <button type="submit" [disabled]="loading()" class="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold py-2.5 px-4 rounded-lg text-sm transition cursor-pointer">
            {{ loading() ? 'Entrando...' : 'Entrar' }}
          </button>
        </form>
      </div>
    </div>
  `
})
export class LoginComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  email = '';
  senha = '';
  loading = signal(false);
  errorMessage = signal('');

  onSubmit(): void {
    if (this.loading()) return;

    if (!this.email.trim() || !this.senha.trim()) {
      this.errorMessage.set('Preencha e-mail e senha.');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    this.authService.login(this.email, this.senha).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(err.error?.error || 'Falha na autenticação. Verifique suas credenciais.');
      }
    });
  }
}
