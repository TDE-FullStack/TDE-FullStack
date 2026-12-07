import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Questao, PaginatedResponse } from '../../models/api.models';

export interface QuestionFilters {
  page?: number;
  size?: number;
  disciplina_id?: number | null;
  disciplinasIds?: number[];
  tipo?: string;
  dificuldade?: string;
  search?: string;
}

@Injectable({
  providedIn: 'root'
})
export class QuestionService {
  private http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  getQuestoes(filters: QuestionFilters = {}): Observable<PaginatedResponse<Questao>> {
    let params = new HttpParams()
      .set('page', String(filters.page || 1))
      .set('size', String(filters.size || 10));

    if (filters.disciplina_id) {
      params = params.set('disciplina_id', String(filters.disciplina_id));
    }
    if (filters.tipo?.trim()) {
      params = params.set('tipo', filters.tipo.trim());
    }
    if (filters.dificuldade?.trim()) {
      params = params.set('dificuldade', filters.dificuldade.trim());
    }
    if (filters.search?.trim()) {
      params = params.set('search', filters.search.trim());
    }

    return this.http.get<PaginatedResponse<Questao>>(`${this.baseUrl}/questions`, { params });
  }

  createQuestao(data: Partial<Questao>): Observable<Questao> {
    return this.http.post<Questao>(`${this.baseUrl}/questions`, data);
  }

  updateQuestao(id: number, data: Partial<Questao>): Observable<Questao> {
    return this.http.put<Questao>(`${this.baseUrl}/questions/${id}`, data);
  }

  deleteQuestao(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/questions/${id}`);
  }
}
