import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, forkJoin, map, of } from 'rxjs';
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
  private readonly baseUrl = 'http://localhost:5001/api';

  getQuestoes(filters: QuestionFilters = {}): Observable<PaginatedResponse<Questao>> {
    const params = new HttpParams()
      .set('page', filters.page || 1)
      .set('size', filters.size || 100);
      
    if (filters.disciplina_id) {
      return this.http
        .get<PaginatedResponse<Questao>>(`${this.baseUrl}/disciplines/${filters.disciplina_id}/questions`, { params })
        .pipe(map(res => this.aplicarFiltrosLocais(res, filters)));
    }
    
    const ids = filters.disciplinasIds || [];
    if (ids.length === 0) {
      return of({ items: [], total: 0, page: 1, size: 50, pages: 1 });
    }

    const requests = ids.map(id =>
      this.http.get<PaginatedResponse<Questao>>(`${this.baseUrl}/disciplines/${id}/questions`, { params })
    );

    return forkJoin(requests).pipe(
      map(responses => {
        const todasQuestoes = responses.flatMap(r => r.items);
        const paginado: PaginatedResponse<Questao> = {
          items: todasQuestoes,
          total: todasQuestoes.length,
          page: 1,
          size: todasQuestoes.length,
          pages: 1
        };
        return this.aplicarFiltrosLocais(paginado, filters);
      })
    );
  }

  private aplicarFiltrosLocais(res: PaginatedResponse<Questao>, filters: QuestionFilters): PaginatedResponse<Questao> {
    let items = res.items;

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

    return {
      ...res,
      items,
      total: items.length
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