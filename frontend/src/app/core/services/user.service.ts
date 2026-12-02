import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PaginatedResponse, Usuario } from '../../models/api.models';

export interface CreateUsuarioPayload {
  nome: string;
  email: string;
  senha: string;
  tipo: 'admin' | 'autor';
}

export interface UpdateProfilePayload {
  nome: string;
  email: string;
}

export interface ChangePasswordPayload {
  senha_atual: string;
  nova_senha: string;
}

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/users`;

  getUsers(page = 1, size = 20): Observable<PaginatedResponse<Usuario>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get<PaginatedResponse<Usuario>>(this.apiUrl, { params });
  }

  getUserById(id: number): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.apiUrl}/${id}`);
  }

  createUser(payload: CreateUsuarioPayload): Observable<Usuario> {
    return this.http.post<Usuario>(this.apiUrl, payload);
  }

  updateProfile(id: number, payload: UpdateProfilePayload): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(`${this.apiUrl}/${id}`, payload);
  }

  changePassword(id: number, payload: ChangePasswordPayload): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(`${this.apiUrl}/${id}/change-password`, payload);
  }

  deleteUser(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  resetPassword(id: number, novaSenha: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/${id}/reset-password`, { nova_senha: novaSenha });
  }

  linkCourse(userId: number, courseId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/${userId}/courses/${courseId}`, {});
  }

  unlinkCourse(userId: number, courseId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${userId}/courses/${courseId}`);
  }

  linkDiscipline(userId: number, disciplineId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/${userId}/disciplines/${disciplineId}`, {});
  }

  unlinkDiscipline(userId: number, disciplineId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${userId}/disciplines/${disciplineId}`);
  }
}