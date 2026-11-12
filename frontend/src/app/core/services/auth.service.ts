import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap, switchMap } from 'rxjs';
import { Router } from '@angular/router';
import { Usuario } from '../../models/api.models';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private readonly apiUrl = 'http://localhost:5001/api';
  private readonly TOKEN_KEY = 'avaliacoes_jwt_token';
  private readonly USER_KEY = 'avaliacoes_user_data';

  private currentUserSubject = new BehaviorSubject<Usuario | null>(this.getStoredUser());
  public currentUser$ = this.currentUserSubject.asObservable();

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
    return this.http.get<Usuario>(`${this.apiUrl}/users/${userId}`).pipe(
      tap(user => {
        localStorage.setItem(this.USER_KEY, JSON.stringify(user));
        this.currentUserSubject.next(user);
      })
    );
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.currentUserSubject.next(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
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

  private getUserIdFromToken(): string | null {
    const token = this.getToken();
    if (!token) return null;
    try {
      const payloadBase64Url = token.split('.')[1];
      const payloadBase64 = payloadBase64Url.replace(/-/g, '+').replace(/_/g, '/');
      const decoded = JSON.parse(atob(payloadBase64));
      return decoded.sub;
    } catch {
      return null;
    }
  }

  private loadStoredUser(): void {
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