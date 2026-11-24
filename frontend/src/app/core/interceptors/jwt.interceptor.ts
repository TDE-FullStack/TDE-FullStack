import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, finalize, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { UiFeedbackService } from '../services/ui-feedback.service';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const ui = inject(UiFeedbackService);
  const token = authService.getToken();

  const isLoginRequest = req.url.endsWith('/login');
  const authReq = token && !isLoginRequest
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  ui.startLoading();

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && !isLoginRequest) {
        authService.logout();
        ui.info('Sessão expirada', 'Faça login novamente para continuar.');
      }
      return throwError(() => error);
    }),
    finalize(() => ui.stopLoading())
  );
};