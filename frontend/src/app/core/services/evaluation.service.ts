import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PaginatedResponse } from '../../models/api.models';

export interface AvaliacaoQuestaoItem {
  questao_id: number;
  valor_questao: number;
  tipo?: 'aberta' | 'multipla_escolha';
  descricao?: string;
}

export interface Avaliacao {
  id: number;
  curso_id: number;
  disciplina_id: number;
  autor_id: number;
  docente?: string;
  semestre: string;
  data_avaliacao: string;
  data_elaboracao: string;
  tipo: string;
  valor: number;
  qtd_multipla_escolha: number;
  qtd_abertas: number;
  questoes: AvaliacaoQuestaoItem[];
}

export interface TemplateAvaliacao {
  id: number;
  nome: string;
  nome_arquivo: string;
}

@Injectable({
  providedIn: 'root'
})
export class EvaluationService {
  private http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  getAvaliacoes(page = 1, size = 50, disciplinaId?: number | null): Observable<PaginatedResponse<Avaliacao>> {
    const params = new HttpParams().set('page', page).set('size', size);
    const url = disciplinaId
      ? `${this.baseUrl}/disciplines/${disciplinaId}/evaluations`
      : `${this.baseUrl}/evaluations`;
    return this.http.get<PaginatedResponse<Avaliacao>>(url, { params });
  }

  getAvaliacaoById(id: number): Observable<Avaliacao> {
    return this.http.get<Avaliacao>(`${this.baseUrl}/evaluations/${id}`);
  }

  createAvaliacao(data: Partial<Avaliacao>): Observable<{ message: string; id: number }> {
    return this.http.post<{ message: string; id: number }>(`${this.baseUrl}/evaluations`, data);
  }

  updateAvaliacao(id: number, data: Partial<Avaliacao>): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(`${this.baseUrl}/evaluations/${id}`, data);
  }

  deleteAvaliacao(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/evaluations/${id}`);
  }

  getTemplates(page = 1, size = 50): Observable<PaginatedResponse<TemplateAvaliacao>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PaginatedResponse<TemplateAvaliacao>>(`${this.baseUrl}/templates`, { params });
  }

  createTemplate(data: Partial<TemplateAvaliacao>): Observable<{ message: string; id: number }> {
    return this.http.post<{ message: string; id: number }>(`${this.baseUrl}/templates`, data);
  }

  updateTemplate(id: number, data: Partial<TemplateAvaliacao>): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(`${this.baseUrl}/templates/${id}`, data);
  }

  deleteTemplate(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/templates/${id}`);
  }

  gerarPdf(avaliacaoId: number, templateId: number): Observable<Blob> {
    return this.http.post(
      `${this.baseUrl}/evaluations/${avaliacaoId}/generate-pdf`,
      { template_id: templateId },
      { responseType: 'blob' }
    );
  }
}