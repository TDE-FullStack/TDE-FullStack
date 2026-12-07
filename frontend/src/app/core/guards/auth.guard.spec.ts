import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { adminGuard, authGuard } from './auth.guard';

function buildJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.signature`;
}

describe('authGuard e adminGuard', () => {
  const dummyRoute = {} as ActivatedRouteSnapshot;
  const dummyState = {} as RouterStateSnapshot;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('bloqueia acesso quando não há token ou o JWT está expirado', () => {
    const noTokenResult = TestBed.runInInjectionContext(() => authGuard(dummyRoute, dummyState));
    expect(noTokenResult instanceof UrlTree).toBe(true);
    expect((noTokenResult as UrlTree).toString()).toBe('/login');

    const expiredExp = Math.floor(Date.now() / 1000) - 60;
    localStorage.setItem('avaliacoes_jwt_token', buildJwt({ sub: '1', exp: expiredExp }));

    const expiredResult = TestBed.runInInjectionContext(() => authGuard(dummyRoute, dummyState));
    expect(expiredResult instanceof UrlTree).toBe(true);
    expect((expiredResult as UrlTree).toString()).toBe('/login');
    expect(localStorage.getItem('avaliacoes_jwt_token')).toBeNull();
  });

  it('libera acesso quando o JWT é válido e não expirou', () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    localStorage.setItem('avaliacoes_jwt_token', buildJwt({ sub: '1', exp: futureExp }));

    const result = TestBed.runInInjectionContext(() => authGuard(dummyRoute, dummyState));
    expect(result).toBe(true);
  });

  it('redireciona autor para /dashboard e libera admin no adminGuard', () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    localStorage.setItem('avaliacoes_jwt_token', buildJwt({ sub: '2', exp: futureExp }));
    localStorage.setItem(
      'avaliacoes_user_data',
      JSON.stringify({ id: 2, nome: 'Autor', email: 'a@e.com', tipo: 'autor' })
    );

    const autorResult = TestBed.runInInjectionContext(() => adminGuard(dummyRoute, dummyState));
    expect(autorResult instanceof UrlTree).toBe(true);
    expect((autorResult as UrlTree).toString()).toBe('/dashboard');

    localStorage.setItem(
      'avaliacoes_user_data',
      JSON.stringify({ id: 1, nome: 'Admin', email: 'adm@e.com', tipo: 'admin' })
    );
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });

    const adminResult = TestBed.runInInjectionContext(() => adminGuard(dummyRoute, dummyState));
    expect(adminResult).toBe(true);
  });
});
