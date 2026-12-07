import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AsyncPipe, NgClass } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize, switchMap } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';
import { UiFeedbackService } from '../../core/services/ui-feedback.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [AsyncPipe, NgClass, FormsModule],
  template: `
    @if (authService.currentUser$ | async; as user) {
      <div class="max-w-4xl mx-auto space-y-6">
        <div class="border-b border-slate-200 pb-5">
          <span class="text-[11px] font-bold uppercase tracking-wider text-blue-600">Configurações da Conta</span>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900 mt-0.5">Meu Perfil</h1>
          <p class="text-xs text-slate-500 mt-1">Atualize seus dados cadastrais e mantenha sua senha de acesso segura.</p>
        </div>
        
        <div class="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div class="flex items-center gap-4">
            <div class="w-14 h-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center font-bold text-xl uppercase shrink-0">
              {{ user.nome.charAt(0) }}
            </div>
            <div>
              <h2 class="text-base font-bold text-slate-900">{{ user.nome }}</h2>
              <p class="text-xs text-slate-500">{{ user.email }}</p>
              <div class="mt-2 flex items-center gap-2">
                <span [ngClass]="user.tipo === 'admin' ? 'bg-purple-50 text-purple-700 border-purple-200' : 'bg-blue-50 text-blue-700 border-blue-200'" class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border">
                  {{ user.tipo === 'admin' ? 'Administrador' : 'Docente / Autor' }}
                </span>
                @if (user.tipo !== 'admin') {
                  <span class="text-[11px] text-slate-400">
                    {{ user.cursos?.length || 0 }} curso(s) e {{ user.disciplinas?.length || 0 }} disciplina(s) vinculada(s)
                  </span>
                }
              </div>
            </div>
          </div>
        </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div class="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs space-y-5">
          <div>
            <h3 class="text-sm font-bold text-slate-900">Dados Pessoais</h3>
            <p class="text-xs text-slate-400 mt-0.5">Informações exibidas no cabeçalho e nas avaliações elaboradas.</p>
          </div>

          <form (ngSubmit)="salvarDados()" class="space-y-4 text-xs">
            <div>
              <label class="block font-semibold text-slate-700 mb-1.5">Nome completo</label>
              <input type="text" [(ngModel)]="nome" name="nome" required maxlength="255" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-blue-600 transition" />
            </div>

            <div>
              <label class="block font-semibold text-slate-700 mb-1.5">E-mail de acesso</label>
              <input type="email" [(ngModel)]="email" name="email" required maxlength="255" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-blue-600 transition" />
            </div>

            <div class="pt-2 flex justify-end">
              <button type="submit" [disabled]="savingProfile() || !nome.trim() || !email.trim()" class="px-5 py-2.5 rounded-xl font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-600/20 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
                {{ savingProfile() ? 'Salvando...' : 'Salvar Alterações' }}
              </button>
            </div>
          </form>
        </div>
        
        <div class="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs space-y-5">
          <div>
            <h3 class="text-sm font-bold text-slate-900">Alterar Senha</h3>
            <p class="text-xs text-slate-400 mt-0.5">Informe sua senha atual para definir uma nova credencial.</p>
          </div>

          <form (ngSubmit)="alterarSenha()" class="space-y-4 text-xs">
            <div>
              <label class="block font-semibold text-slate-700 mb-1.5">Senha atual</label>
              <input type="password" [(ngModel)]="senhaAtual" name="senhaAtual" required placeholder="••••••••" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-blue-600 transition" />
            </div>

            <div>
              <label class="block font-semibold text-slate-700 mb-1.5">Nova senha</label>
              <input type="password" [(ngModel)]="novaSenha" name="novaSenha" required minlength="6" placeholder="Mínimo 6 caracteres" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-blue-600 transition" />
            </div>

            <div>
              <label class="block font-semibold text-slate-700 mb-1.5">Confirmar nova senha</label>
              <input type="password" [(ngModel)]="confirmarSenha" name="confirmarSenha" required placeholder="Repita a nova senha" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-blue-600 transition" />
              @if (confirmarSenha && novaSenha !== confirmarSenha) {
                <p class="text-[11px] text-rose-600 mt-1">
                  As senhas informadas não coincidem.
                </p>
              }
            </div>

            <div class="pt-2 flex justify-end">
              <button type="submit" [disabled]="savingPassword() || !senhaAtual || novaSenha.length < 6 || novaSenha !== confirmarSenha" class="px-5 py-2.5 rounded-xl font-semibold bg-slate-900 text-white hover:bg-slate-800 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
                {{ savingPassword() ? 'Atualizando...' : 'Atualizar Senha' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
    }
  `
})
export class ProfileComponent implements OnInit {
  public authService = inject(AuthService);
  private userService = inject(UserService);
  private ui = inject(UiFeedbackService);
  private destroyRef = inject(DestroyRef);

  nome = '';
  email = '';

  senhaAtual = '';
  novaSenha = '';
  confirmarSenha = '';

  savingProfile = signal(false);
  savingPassword = signal(false);

  ngOnInit(): void {
    this.authService.currentUser$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(user => {
        if (user && !this.nome && !this.email) {
          this.nome = user.nome;
          this.email = user.email;
        }
      });
  }

  salvarDados(): void {
    const user = this.authService.getCurrentUser();
    if (!user || this.savingProfile() || !this.nome.trim() || !this.email.trim()) return;

    this.savingProfile.set(true);
    this.userService.updateProfile(user.id, {
      nome: this.nome.trim(),
      email: this.email.trim()
    })
      .pipe(
        switchMap(() => this.authService.fetchCurrentUser()),
        finalize(() => this.savingProfile.set(false))
      )
      .subscribe({
        next: updated => {
          this.nome = updated.nome;
          this.email = updated.email;
          this.ui.success('Perfil atualizado', 'Seus dados pessoais foram salvos.');
        },
        error: err => this.ui.error('Erro ao atualizar perfil', err.error?.error || 'Não foi possível salvar os dados.')
      });
  }

  alterarSenha(): void {
    const user = this.authService.getCurrentUser();
    if (!user || this.savingPassword() || !this.senhaAtual || this.novaSenha.length < 6) return;

    if (this.novaSenha !== this.confirmarSenha) {
      this.ui.error('Senhas diferentes', 'A confirmação deve ser igual à nova senha.');
      return;
    }

    this.savingPassword.set(true);
    this.userService.changePassword(user.id, {
      senha_atual: this.senhaAtual,
      nova_senha: this.novaSenha
    })
      .pipe(finalize(() => this.savingPassword.set(false)))
      .subscribe({
        next: () => {
          this.senhaAtual = '';
          this.novaSenha = '';
          this.confirmarSenha = '';
          this.ui.success('Senha alterada', 'Sua nova senha já está ativa.');
        },
        error: err => this.ui.error('Erro ao alterar senha', err.error?.error || 'Verifique sua senha atual e tente novamente.')
      });
  }
}