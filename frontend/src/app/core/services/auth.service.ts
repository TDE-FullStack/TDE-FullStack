import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap, switchMap, throwError } from 'rxjs';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { Usuario } from '../../models/api.models';

interface JwtPayload {
  sub?: string;
  exp?: number;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private readonly apiUrl = environment.apiUrl;
  private readonly TOKEN_KEY = 'avaliacoes_jwt_token';
  private readonly USER_KEY = 'avaliacoes_user_data';

  private currentUserSubject = new BehaviorSubject<Usuario | null>(this.getStoredUser());
  public currentUser$ = this.currentUserSubject.asObservable();
  public currentUser = signal<Usuario | null>(this.getStoredUser());

  constructor() {
    this.loadStoredUser();
  }

  login(email: string, senha: string): Observable<Usuario> {
    return this.http.post<{ access_token: string }>(`${this.apiUrl}/login`, { email, senha }).pipe(
      tap(res => localStorage.setItem(this.TOKEN_KEY, res.access_token)),
      switchMap(() => this.fetchCurrentUser())
    );
  }

  fetchCurrentUser(): Observable<Usuario> {
    const userId = this.getUserIdFromToken();
    if (!userId) {
      this.clearSession();
      return throwError(() => new Error('Token de autenticação inválido ou expirado'));
    }
    return this.http.get<Usuario>(`${this.apiUrl}/users/${userId}`).pipe(
      tap(user => {
        localStorage.setItem(this.USER_KEY, JSON.stringify(user));
        this.currentUserSubject.next(user);
        this.currentUser.set(user);
      })
    );
  }

  clearSession(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.currentUserSubject.next(null);
    this.currentUser.set(null);
  }

  logout(): void {
    this.clearSession();
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  isAuthenticated(): boolean {
    const payload = this.decodeTokenPayload();
    if (!payload || this.isTokenExpired(payload)) {
      if (this.getToken() || localStorage.getItem(this.USER_KEY)) {
        this.clearSession();
      }
      return false;
    }
    return true;
  }

  getCurrentUser(): Usuario | null {
    return this.currentUserSubject.value;
  }

  isAdmin(): boolean {
    return this.currentUserSubject.value?.tipo === 'admin';
  }

  private getStoredUser(): Usuario | null {
    const raw = localStorage.getItem(this.USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as Usuario;
    } catch {
      return null;
    }
  }

  private decodeTokenPayload(): JwtPayload | null {
    const token = this.getToken();
    if (!token) return null;
    try {
      const payloadBase64Url = token.split('.')[1];
      if (!payloadBase64Url) return null;
      const payloadBase64 = payloadBase64Url.replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(payloadBase64)) as JwtPayload;
    } catch {
      return null;
    }
  }

  private isTokenExpired(payload: JwtPayload): boolean {
    return typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now();
  }

  private getUserIdFromToken(): string | null {
    const payload = this.decodeTokenPayload();
    if (!payload || this.isTokenExpired(payload)) {
      return null;
    }
    return payload.sub ?? null;
  }

  private loadStoredUser(): void {
    if (!this.isAuthenticated()) {
      return;
    }
    const userId = this.getUserIdFromToken();
    if (userId) {
      this.fetchCurrentUser().subscribe({
        error: (err) => {
          if (err.status === 401) {
            this.logout();
          }
        }
      });
    }
  }
}