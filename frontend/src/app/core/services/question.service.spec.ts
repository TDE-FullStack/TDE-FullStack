import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { QuestionService } from './question.service';
import { environment } from '../../../environments/environment';

describe('QuestionService', () => {
  let service: QuestionService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(QuestionService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('envia filtros e paginação diretamente para /questions', () => {
    service
      .getQuestoes({
        page: 2,
        size: 15,
        disciplina_id: 7,
        tipo: 'aberta',
        dificuldade: 'media',
        search: '  banco de dados  ',
      })
      .subscribe();

    const req = httpMock.expectOne(
      r => r.url === `${environment.apiUrl}/questions`
    );
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('size')).toBe('15');
    expect(req.request.params.get('disciplina_id')).toBe('7');
    expect(req.request.params.get('tipo')).toBe('aberta');
    expect(req.request.params.get('dificuldade')).toBe('media');
    expect(req.request.params.get('search')).toBe('banco de dados');

    req.flush({ items: [], total: 0, page: 2, size: 15, pages: 0 });
  });
});
