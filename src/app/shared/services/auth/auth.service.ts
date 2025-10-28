import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { ScriptsService } from '../client/scripts.service';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly TOKEN_KEY = 'auth_token'; // Key for localStorage
  private tokenSubject = new BehaviorSubject<string | null>(null);
  public token$: Observable<string | null> = this.tokenSubject.asObservable();

  constructor(
    private http: HttpClient,
    private scriptService: ScriptsService
  ) {
    // Initialize the subject with the token from localStorage on service creation
    const savedToken = this.getTokenFromStorage();
    this.tokenSubject.next(savedToken);
  }

  /**
   * Saves the token to localStorage and updates the in-memory observable.
   * @param token The authentication token to save.
   */
  setToken(token: string): void {
    localStorage.setItem(this.TOKEN_KEY, token);
    this.tokenSubject.next(token);
  }

  /**
   * Retrieves the current token. First checks the in-memory observable, falls back to localStorage if needed.
   * @returns The current token or null if none exists.
   */
  getToken(): string | null {
    return this.tokenSubject.value || this.getTokenFromStorage();
  }

  /**
   * Clears the token from localStorage and updates the in-memory observable to null.
   */
  clearToken(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    this.tokenSubject.next(null);
  }

  // Private helper to read from localStorage without triggering observable updates
  private getTokenFromStorage(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }
}