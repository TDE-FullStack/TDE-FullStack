import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Curso, Disciplina, PaginatedResponse } from '../../models/api.models';

@Injectable({
  providedIn: 'root'
})
export class AcademicService {
  private http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;
  
  getCursos(page = 1, size = 50): Observable<PaginatedResponse<Curso>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PaginatedResponse<Curso>>(`${this.apiUrl}/courses`, { params });
  }

  createCurso(data: Partial<Curso>): Observable<Curso> {
    return this.http.post<Curso>(`${this.apiUrl}/courses`, data);
  }

  updateCurso(id: number, data: Partial<Curso>): Observable<Curso> {
    return this.http.put<Curso>(`${this.apiUrl}/courses/${id}`, data);
  }

  deleteCurso(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/courses/${id}`);
  }
  
  getDisciplinas(page = 1, size = 50): Observable<PaginatedResponse<Disciplina>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PaginatedResponse<Disciplina>>(`${this.apiUrl}/disciplines`, { params });
  }

  getDisciplinasPorCurso(cursoId: number, page = 1, size = 10): Observable<PaginatedResponse<Disciplina>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PaginatedResponse<Disciplina>>(`${this.apiUrl}/courses/${cursoId}/disciplines`, { params });
  }

  createDisciplina(data: Partial<Disciplina>): Observable<Disciplina> {
    return this.http.post<Disciplina>(`${this.apiUrl}/disciplines`, data);
  }

  updateDisciplina(id: number, data: Partial<Disciplina>): Observable<Disciplina> {
    return this.http.put<Disciplina>(`${this.apiUrl}/disciplines/${id}`, data);
  }

  deleteDisciplina(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/disciplines/${id}`);
  }
}