import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import {
  RegistrationRequest,
  AuthenticationRequest,
  AuthenticationResponse,
  RefreshRequest,
} from '../models/auth.model';
import { GoogleAuthRequest } from '../models/auth.model';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private apiUrl = environment.apiUrl;
  private currentUserSubject = new BehaviorSubject<any>(
    JSON.parse(localStorage.getItem('currentUser') || 'null')
  );
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient) {}

  // auth.service.ts
register(request: RegistrationRequest): Observable<any> {
  // Supprimez le pipe catchError ici, laissez le composant gérer l'erreur HTTP
  return this.http.post(`${this.apiUrl}/auth/register`, request);
}

 login(request: AuthenticationRequest): Observable<any> {
  return this.http
    .post<any>(`${this.apiUrl}/auth/login`, request)
    .pipe(
      tap((response: any) => {
        // ✅ Log pour voir exactement ce que retourne le backend
        console.log('Login response:', response);
        
        // ✅ Accepte les deux formats
        const accessToken = response.accessToken ?? response.access_token;
        const refreshToken = response.refreshToken ?? response.refresh_token;

        console.log('accessToken resolved:', accessToken);
        console.log('refreshToken resolved:', refreshToken);

        if (!accessToken) {
          console.error('❌ accessToken is undefined! Full response:', response);
          return;
        }

        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);
        this.currentUserSubject.next(response);
      })
    );
}

  refreshToken(refreshToken: string): Observable<AuthenticationResponse> {
    const request: RefreshRequest = { refreshToken };
    return this.http
      .post<AuthenticationResponse>(`${this.apiUrl}/auth/refresh`, request)
      .pipe(
        tap((response) => {
          localStorage.setItem('accessToken', response.accessToken);
          localStorage.setItem('refreshToken', response.refreshToken);
        })
      );
  }
loginWithGoogle(request: GoogleAuthRequest): Observable<AuthenticationResponse> {
  return this.http
    .post<any>(`${this.apiUrl}/auth/google`, request)
    .pipe(
      tap(response => {
        console.log('🔍 Google full response:', response);

        const accessToken  = response?.accessToken  ?? response?.access_token;
        const refreshToken = response?.refreshToken ?? response?.refresh_token;

        console.log('✅ accessToken:', accessToken);

        if (!accessToken) {
          console.error('❌ accessToken is undefined!', response);
          return;
        }

        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);
        this.currentUserSubject.next(response);
      })
    );
}






  logout(): void {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('currentUser');
    this.currentUserSubject.next(null);
  }

  isLoggedIn(): boolean {
    return !!localStorage.getItem('accessToken');
  }

  getAccessToken(): string | null {
    return localStorage.getItem('accessToken');
  }

  getRefreshToken(): string | null {
    return localStorage.getItem('refreshToken');
  }
}
