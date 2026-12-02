import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, forkJoin, map, of } from 'rxjs';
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
    const fetchParams = new HttpParams()
      .set('page', 1)
      .set('size', 200);

    if (filters.disciplina_id) {
      return this.http
        .get<PaginatedResponse<Questao>>(`${this.baseUrl}/disciplines/${filters.disciplina_id}/questions`, { params: fetchParams })
        .pipe(map(res => this.filtrarEPaginar(res.items, filters)));
    }

    const ids = filters.disciplinasIds || [];
    if (ids.length === 0) {
      return of({ items: [], total: 0, page: 1, size: filters.size || 10, pages: 1 });
    }

    const requests = ids.map(id =>
      this.http.get<PaginatedResponse<Questao>>(`${this.baseUrl}/disciplines/${id}/questions`, { params: fetchParams })
    );

    return forkJoin(requests).pipe(
      map(responses => {
        const todasQuestoes = responses.flatMap(r => r.items);
        return this.filtrarEPaginar(todasQuestoes, filters);
      })
    );
  }

  private filtrarEPaginar(lista: Questao[], filters: QuestionFilters): PaginatedResponse<Questao> {
    let items = lista;

    if (filters.tipo) {
      items = items.filter(q => q.tipo === filters.tipo);
    }
    if (filters.dificuldade) {
      items = items.filter(q => q.dificuldade === filters.dificuldade);
    }
    if (filters.search?.trim()) {
      const termo = filters.search.trim().toLowerCase();
      items = items.filter(q => q.descricao.toLowerCase().includes(termo));
    }

    const size = filters.size || 10;
    const total = items.length;
    const pages = Math.max(1, Math.ceil(total / size));
    const page = Math.min(Math.max(1, filters.page || 1), pages);
    const start = (page - 1) * size;

    return {
      items: items.slice(start, start + size),
      total,
      page,
      size,
      pages
    };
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