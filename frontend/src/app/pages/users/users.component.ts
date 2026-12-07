import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { NgClass } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { UserService, CreateUsuarioPayload } from '../../core/services/user.service';
import { AcademicService } from '../../core/services/academic.service';
import { AuthService } from '../../core/services/auth.service';
import { UiFeedbackService } from '../../core/services/ui-feedback.service';
import { Curso, Disciplina, Usuario } from '../../models/api.models';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [NgClass, FormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <span class="text-[11px] font-bold uppercase tracking-wider text-blue-600">Administração do Sistema</span>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900 mt-0.5">Usuários</h1>
          <p class="text-xs text-slate-500 mt-1">Cadastre docentes, gerencie credenciais e vincule cursos e disciplinas permitidas.</p>
        </div>

        <button (click)="abrirModalNovo()" [disabled]="submitting()" class="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-600/20 transition cursor-pointer self-start sm:self-auto disabled:opacity-50">
          + Novo Usuário
        </button>
      </div>
      
      <div class="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div class="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
          <input type="text" [ngModel]="busca()" (ngModelChange)="busca.set($event)" placeholder="Filtrar por nome ou e-mail..." class="w-full sm:w-72 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-blue-600 transition" />

          <select [ngModel]="filtroPerfil()" (ngModelChange)="filtroPerfil.set($event)" class="w-full sm:w-44 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-blue-600 transition">
            <option value="">Todos os perfis</option>
            <option value="autor">Docente / Autor</option>
            <option value="admin">Administrador</option>
          </select>
        </div>

        <span class="text-xs text-slate-400">
          {{ loading() ? 'Carregando usuários...' : usuariosFiltrados().length + ' usuário(s)' }}
        </span>
      </div>
      
      @if (loading()) {
        <div class="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-3 animate-pulse">
          @for (i of [1, 2, 3, 4]; track i) {
            <div class="h-14 bg-slate-100 rounded-xl"></div>
          }
        </div>
      } @else {
        <div class="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="border-b border-slate-100 bg-slate-50/70 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <th class="py-3.5 px-5">Usuário</th>
                  <th class="py-3.5 px-4">Perfil</th>
                  <th class="py-3.5 px-4">Vínculos Acadêmicos</th>
                  <th class="py-3.5 px-5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 text-xs">
                @for (u of usuariosFiltrados(); track u.id) {
                  <tr class="hover:bg-slate-50/70 transition">
                    <td class="py-4 px-5">
                      <div class="flex items-center gap-3">
                        <div class="w-9 h-9 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs uppercase shrink-0">
                          {{ u.nome.charAt(0) }}
                        </div>
                        <div>
                          <p class="font-bold text-slate-900 flex items-center gap-2">
                            <span>{{ u.nome }}</span>
                            @if (u.id === authService.getCurrentUser()?.id) {
                              <span class="text-[10px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                                Você
                              </span>
                            }
                          </p>
                          <p class="text-slate-400 mt-0.5">{{ u.email }}</p>
                        </div>
                      </div>
                    </td>

                    <td class="py-4 px-4">
                      <span [ngClass]="u.tipo === 'admin' ? 'bg-purple-50 text-purple-700 border-purple-200' : 'bg-blue-50 text-blue-700 border-blue-200'" class="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border">
                        {{ u.tipo === 'admin' ? 'Administrador' : 'Docente / Autor' }}
                      </span>
                    </td>

                    <td class="py-4 px-4">
                      @if (u.tipo === 'admin') {
                        <span class="text-slate-400 italic">Acesso global ao catálogo</span>
                      } @else {
                        <div class="flex flex-wrap items-center gap-1.5">
                          <span class="bg-slate-100 text-slate-700 font-semibold px-2.5 py-1 rounded-lg">
                            {{ u.cursos?.length || 0 }} curso(s)
                          </span>
                          <span class="bg-indigo-50 text-indigo-700 font-semibold px-2.5 py-1 rounded-lg">
                            {{ u.disciplinas?.length || 0 }} disciplina(s)
                          </span>
                        </div>
                      }
                    </td>

                    <td class="py-4 px-5">
                      <div class="flex items-center justify-end gap-2">
                        @if (u.tipo !== 'admin') {
                          <button (click)="abrirModalVinculos(u)" class="px-3 py-1.5 rounded-xl font-semibold bg-blue-50 text-blue-600 hover:bg-blue-100 transition cursor-pointer">
                            Vínculos
                          </button>
                        }

                        @if (u.id !== authService.getCurrentUser()?.id) {
                          <button (click)="abrirModalSenha(u)" class="px-3 py-1.5 rounded-xl font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition cursor-pointer">
                            Redefinir Senha
                          </button>

                          <button (click)="excluirUsuario(u)" [disabled]="submitting()" class="px-3 py-1.5 rounded-xl font-semibold text-rose-600 hover:bg-rose-50 transition cursor-pointer disabled:opacity-40">
                            Excluir
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          @if (usuariosFiltrados().length === 0) {
            <div class="py-14 text-center space-y-1">
              <p class="text-sm font-semibold text-slate-700">Nenhum usuário encontrado</p>
              <p class="text-xs text-slate-400">Ajuste o filtro ou cadastre um novo usuário.</p>
            </div>
          }
        </div>

        @if (totalPages() > 1) {
          <div class="flex items-center justify-between bg-white border border-slate-200/90 rounded-2xl px-5 py-3 text-xs">
            <span class="text-slate-500">Página {{ page() }} de {{ totalPages() }}</span>
            <div class="flex items-center gap-2">
              <button (click)="mudarPagina(page() - 1)" [disabled]="page() <= 1" class="px-3 py-1.5 rounded-xl border border-slate-200 font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer">
                <- Anterior
              </button>
              <button (click)="mudarPagina(page() + 1)" [disabled]="page() >= totalPages()" class="px-3 py-1.5 rounded-xl border border-slate-200 font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer">
                Próxima ->
              </button>
            </div>
          </div>
        }
      }
    </div>
    
    @if (novoModalOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs">
      <div class="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden">
        <div class="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 class="text-base font-bold text-slate-900">Cadastrar Novo Usuário</h2>
            <p class="text-xs text-slate-400 mt-0.5">Crie uma conta de docente ou administrador</p>
          </div>
          <button (click)="novoModalOpen.set(false)" class="text-slate-400 hover:text-slate-700 text-sm cursor-pointer">✕</button>
        </div>

        <form (ngSubmit)="salvarNovoUsuario()" class="p-6 space-y-4 text-xs">
          <div>
            <label class="block font-semibold text-slate-700 mb-1.5">Nome completo</label>
            <input type="text" [(ngModel)]="novoForm.nome" name="nome" required placeholder="Ex: Prof. Carlos Silva" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-blue-600" />
          </div>

          <div>
            <label class="block font-semibold text-slate-700 mb-1.5">E-mail institucional</label>
            <input type="email" [(ngModel)]="novoForm.email" name="email" required placeholder="professor@instituicao.edu.br" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-blue-600" />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-700 mb-1.5">Perfil de acesso</label>
              <select [(ngModel)]="novoForm.tipo" name="tipo" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-blue-600">
                <option value="autor">Docente / Autor</option>
                <option value="admin">Administrador</option>
              </select>
            </div>

            <div>
              <label class="block font-semibold text-slate-700 mb-1.5">Senha inicial</label>
              <input type="password" [(ngModel)]="novoForm.senha" name="senha" required minlength="6" placeholder="Mín. 6 caracteres" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-blue-600" />
            </div>
          </div>

          <div class="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button type="button" (click)="novoModalOpen.set(false)" class="px-4 py-2 rounded-xl font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer">
              Cancelar
            </button>
            <button type="submit" [disabled]="submitting()" class="px-5 py-2 rounded-xl font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-sm cursor-pointer disabled:opacity-50">
              {{ submitting() ? 'Salvando...' : 'Criar Usuário' }}
            </button>
          </div>
        </form>
      </div>
    </div>
    }
    
    @if (senhaUser(); as target) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs">
        <div class="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden">
          <div class="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 class="text-base font-bold text-slate-900">Redefinir Senha</h2>
              <p class="text-xs text-slate-400 mt-0.5">Usuário: <strong class="text-slate-700">{{ target.nome }}</strong></p>
            </div>
            <button (click)="senhaUser.set(null)" class="text-slate-400 hover:text-slate-700 text-sm cursor-pointer">✕</button>
          </div>

          <form (ngSubmit)="confirmarResetSenha()" class="p-6 space-y-4 text-xs">
            <div>
              <div class="flex items-center justify-between mb-1.5">
                <label class="block font-semibold text-slate-700">Nova senha</label>
                <button type="button" (click)="novaSenha = SENHA_PADRAO" class="text-[11px] font-semibold text-blue-600 hover:text-blue-800 cursor-pointer">
                  Usar padrão ({{ SENHA_PADRAO }})
                </button>
              </div>
              <input type="text" [(ngModel)]="novaSenha" name="novaSenha" required minlength="6" placeholder="Digite a nova senha" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-blue-600" />
              <p class="text-[11px] text-slate-400 mt-1.5">
                Senha padrão pré-definida: <strong class="text-slate-600">{{ SENHA_PADRAO }}</strong> (você pode manter a senha padrão ou informar outra com mín. 6 caracteres).
              </p>
            </div>

            <div class="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
              <button type="button" (click)="senhaUser.set(null)" class="px-4 py-2 rounded-xl font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer">
                Cancelar
              </button>
              <button type="submit" [disabled]="submitting() || novaSenha.length < 6" class="px-5 py-2 rounded-xl font-semibold bg-slate-900 text-white hover:bg-slate-800 cursor-pointer disabled:opacity-50">
                {{ submitting() ? 'Atualizando...' : 'Atualizar Senha' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }
    
    @if (vinculoUser(); as docente) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs">
        <div class="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden max-h-[90vh] flex flex-col">
          <div class="px-6 py-5 border-b border-slate-100 flex items-center justify-between shrink-0">
            <div>
              <span class="text-[10px] font-bold uppercase tracking-wider text-blue-600">Permissões Acadêmicas</span>
              <h2 class="text-base font-bold text-slate-900">{{ docente.nome }}</h2>
              <p class="text-xs text-slate-400">Marque ou desmarque os cursos e disciplinas aos quais este docente terá acesso.</p>
            </div>
            <button (click)="fecharModalVinculos()" class="text-slate-400 hover:text-slate-700 text-sm cursor-pointer">✕</button>
          </div>

          <div class="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div class="space-y-3">
              <h3 class="font-bold text-slate-800 uppercase tracking-wider text-[11px]">Cursos ({{ docente.cursos?.length || 0 }})</h3>
              <div class="space-y-2 max-h-72 overflow-y-auto pr-1">
                @for (c of todosCursos(); track c.id) {
                  <label class="flex items-center justify-between p-3 rounded-xl border transition cursor-pointer" [ngClass]="possuiCurso(docente, c.id) ? 'bg-blue-50/70 border-blue-200 text-blue-900' : 'bg-slate-50 border-slate-200/80 text-slate-700 hover:bg-slate-100/70'">
                    <span class="font-medium pr-2">{{ c.nome }}</span>
                    <input type="checkbox" [checked]="possuiCurso(docente, c.id)" [disabled]="togglingLink()" (change)="toggleCurso(docente, c)" class="rounded text-blue-600 focus:ring-blue-500 cursor-pointer" />
                  </label>
                }
              </div>
            </div>
            
            <div class="space-y-3">
              <h3 class="font-bold text-slate-800 uppercase tracking-wider text-[11px]">Disciplinas ({{ docente.disciplinas?.length || 0 }})</h3>
              <div class="space-y-2 max-h-72 overflow-y-auto pr-1">
                @for (d of todasDisciplinas(); track d.id) {
                  <label
                    class="flex items-center justify-between p-3 rounded-xl border transition cursor-pointer"
                    [ngClass]="possuiDisciplina(docente, d.id) ? 'bg-indigo-50/70 border-indigo-200 text-indigo-900' : 'bg-slate-50 border-slate-200/80 text-slate-700 hover:bg-slate-100/70'">
                    <span class="font-medium pr-2">{{ d.nome }}</span>
                    <input type="checkbox" [checked]="possuiDisciplina(docente, d.id)" [disabled]="togglingLink()" (change)="toggleDisciplina(docente, d)" class="rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer" />
                  </label>
                }
              </div>
            </div>
          </div>

          <div class="px-6 py-4 bg-slate-50/70 border-t border-slate-100 flex justify-end shrink-0">
            <button (click)="fecharModalVinculos()" class="px-5 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 cursor-pointer">
              Concluir
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class UsersComponent implements OnInit {
  private userService = inject(UserService);
  private academicService = inject(AcademicService);
  private ui = inject(UiFeedbackService);
  public authService = inject(AuthService);

  usuarios = signal<Usuario[]>([]);
  todosCursos = signal<Curso[]>([]);
  todasDisciplinas = signal<Disciplina[]>([]);

  loading = signal(true);
  submitting = signal(false);
  togglingLink = signal(false);

  page = signal(1);
  totalPages = signal(1);
  busca = signal('');
  filtroPerfil = signal('');

  readonly SENHA_PADRAO = 'mudar123';

  novoModalOpen = signal(false);
  novoForm: CreateUsuarioPayload = { nome: '', email: '', senha: '', tipo: 'autor' };

  senhaUser = signal<Usuario | null>(null);
  novaSenha = '';

  vinculoUser = signal<Usuario | null>(null);

  usuariosFiltrados = computed(() => {
    const termo = this.busca().toLowerCase().trim();
    const perfil = this.filtroPerfil();

    return this.usuarios().filter(u => {
      const matchTexto = !termo || u.nome.toLowerCase().includes(termo) || u.email.toLowerCase().includes(termo);
      const matchPerfil = !perfil || u.tipo === perfil;
      return matchTexto && matchPerfil;
    });
  });

  ngOnInit(): void {
    this.carregarUsuarios();
    this.academicService.getCursos(1, 100).subscribe({ next: res => this.todosCursos.set(res.items) });
    this.academicService.getDisciplinas(1, 100).subscribe({ next: res => this.todasDisciplinas.set(res.items) });
  }

  carregarUsuarios(): void {
    this.loading.set(true);
    this.userService.getUsers(this.page(), 20)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: res => {
          this.usuarios.set(res.items);
          this.totalPages.set(res.pages || 1);
          const aberto = this.vinculoUser();
          if (aberto) {
            const atualizado = res.items.find(u => u.id === aberto.id);
            if (atualizado) this.vinculoUser.set(atualizado);
          }
        },
        error: err => this.ui.error('Erro ao carregar usuários', err.error?.error || 'Não foi possível buscar a lista de usuários.')
      });
  }

  mudarPagina(novaPagina: number): void {
    if (novaPagina < 1 || novaPagina > this.totalPages()) return;
    this.page.set(novaPagina);
    this.carregarUsuarios();
  }

  abrirModalNovo(): void {
    this.novoForm = { nome: '', email: '', senha: '', tipo: 'autor' };
    this.novoModalOpen.set(true);
  }

  salvarNovoUsuario(): void {
    if (!this.novoForm.nome.trim() || !this.novoForm.email.trim() || !this.novoForm.senha || this.submitting()) return;
    this.submitting.set(true);

    this.userService.createUser(this.novoForm)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          this.novoModalOpen.set(false);
          this.carregarUsuarios();
          this.ui.success('Usuário cadastrado', 'A nova conta já está ativa para acesso.');
        },
        error: err => this.ui.error('Erro ao criar usuário', err.error?.error || 'Verifique os dados informados.')
      });
  }

  abrirModalSenha(user: Usuario): void {
    this.novaSenha = this.SENHA_PADRAO;
    this.senhaUser.set(user);
  }

  confirmarResetSenha(): void {
    const target = this.senhaUser();
    if (!target || this.novaSenha.length < 6 || this.submitting()) return;
    this.submitting.set(true);

    this.userService.resetPassword(target.id, this.novaSenha)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          this.senhaUser.set(null);
          this.novaSenha = '';
          this.ui.success('Senha redefinida', `A senha de ${target.nome} foi atualizada.`);
        },
        error: err => this.ui.error('Erro ao redefinir senha', err.error?.error || 'Não foi possível alterar a senha.')
      });
  }

  async excluirUsuario(user: Usuario): Promise<void> {
    if (this.submitting()) return;
    const confirmado = await this.ui.confirm({
      title: `Excluir ${user.nome}?`,
      message: 'Esta ação removerá permanentemente o acesso deste usuário ao sistema.',
      confirmText: 'Sim, excluir',
      danger: true
    });
    if (!confirmado) return;

    this.submitting.set(true);
    this.userService.deleteUser(user.id)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          this.carregarUsuarios();
          this.ui.success('Usuário excluído');
        },
        error: err => this.ui.error('Erro ao excluir usuário', err.error?.error || 'Não foi possível remover o usuário.')
      });
  }

  abrirModalVinculos(user: Usuario): void {
    this.vinculoUser.set(user);
  }

  fecharModalVinculos(): void {
    this.vinculoUser.set(null);
  }

  possuiCurso(user: Usuario, cursoId: number): boolean {
    return (user.cursos || []).some(c => c.id === cursoId);
  }

  possuiDisciplina(user: Usuario, discId: number): boolean {
    return (user.disciplinas || []).some(d => d.id === discId);
  }

  toggleCurso(user: Usuario, curso: Curso): void {
    if (this.togglingLink()) return;
    this.togglingLink.set(true);

    const vinculado = this.possuiCurso(user, curso.id);
    const req$ = vinculado
      ? this.userService.unlinkCourse(user.id, curso.id)
      : this.userService.linkCourse(user.id, curso.id);

    req$
      .pipe(finalize(() => this.togglingLink.set(false)))
      .subscribe({
        next: () => {
          this.carregarUsuarios();
          this.ui.success(vinculado ? 'Curso desvinculado' : 'Curso vinculado', curso.nome);
        },
        error: err => this.ui.error('Erro ao atualizar vínculo', err.error?.error)
      });
  }

  toggleDisciplina(user: Usuario, disc: Disciplina): void {
    if (this.togglingLink()) return;
    this.togglingLink.set(true);

    const vinculado = this.possuiDisciplina(user, disc.id);
    const req$ = vinculado
      ? this.userService.unlinkDiscipline(user.id, disc.id)
      : this.userService.linkDiscipline(user.id, disc.id);

    req$
      .pipe(finalize(() => this.togglingLink.set(false)))
      .subscribe({
        next: () => {
          this.carregarUsuarios();
          this.ui.success(vinculado ? 'Disciplina desvinculada' : 'Disciplina vinculada', disc.nome);
        },
        error: err => this.ui.error('Erro ao atualizar vínculo', err.error?.error)
      });
  }
}