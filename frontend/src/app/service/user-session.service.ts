import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { ThemeService } from './theme.service';
import { TranslationService } from './translation.service';

export interface SessionUser {
  _id: string;
  id?: string;
  name: string;
  email: string;
  gender?: string;
  profilepicture?: string;
  isVerified?: boolean;
  isDemo?: boolean;
  preferredTheme?: 'light' | 'dark';
  preferredLanguage?: 'en' | 'hi' | 'mr';
}

const SESSION_KEY = 'Loggedinuser';

@Injectable({
  providedIn: 'root'
})
export class UserSessionService {
  private readonly userSubject = new BehaviorSubject<SessionUser | null>(null);
  readonly currentUser$ = this.userSubject.asObservable();

  constructor(
    private themeService: ThemeService,
    private translationService: TranslationService
  ) {
    this.restoreSession();
  }

  get currentUser(): SessionUser | null {
    return this.userSubject.value;
  }

  get isLoggedIn(): boolean {
    return !!this.userSubject.value;
  }

  get isVerified(): boolean {
    const user = this.userSubject.value;
    return !!user && user.isVerified !== false;
  }

  restoreSession(): void {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && (parsed._id || parsed.email)) {
          const normalized: SessionUser = {
            ...parsed,
            _id: parsed._id || parsed.id || parsed.email,
            isVerified: parsed.isVerified !== false
          };
          this.userSubject.next(normalized);
          return;
        }
      }
    } catch {
      // Ignore malformed storage
    }
    this.userSubject.next(null);
  }

  setUser(user: any): void {
    if (!user) {
      this.clearUser();
      return;
    }
    const normalized: SessionUser = {
      ...user,
      _id: user._id || user.id || user.email,
      isVerified: true
    };
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore storage errors
    }
    this.userSubject.next(normalized);
    this.themeService.syncFromUserProfile(normalized);
    this.translationService.syncFromUserProfile(normalized);
  }

  clearUser(): void {
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore
    }
    this.userSubject.next(null);
  }

  promptGoogleSignIn(): void {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    const googleApi = (window as any)?.google?.accounts?.id;
    if (googleApi?.prompt) {
      try {
        googleApi.prompt();
      } catch {
        // Ignore if One Tap prompt is suppressed
      }
    }
  }
}
