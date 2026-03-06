declare const google: any;

import { AfterViewInit, Component, ViewEncapsulation, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-sign-in',
  templateUrl: './sign-in.component.html',
  styleUrls: ['./sign-in.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class SignInComponent implements AfterViewInit, OnDestroy {
  email = '';
  password = '';
  loading = false;
  rememberMe = false;
  showPassword = false;
  errorMessage = '';
  
  private animationId: number = 0;

  constructor(private authService: AuthService, private router: Router) {
    if (this.authService.isLoggedIn()) {
      this.router.navigate(['/chat']);
    }

    // Initialisation Google
  }

  ngAfterViewInit(): void {
    this.initCanvasBackground();
    this.initCursorGlow();
    this.initGoogle();
  }
private initGoogle() {
  const checkGoogle = setInterval(() => {
    if (typeof google !== 'undefined' && google.accounts) {
      google.accounts.id.initialize({
        client_id: '486067366460-j545b6nuicqjbgh3je67m3n5pbit4ku9.apps.googleusercontent.com',
        callback: (response: any) => this.handleGoogleResponse(response),
      });

      clearInterval(checkGoogle);
      console.log('Google initialized');
    }
  }, 200);
}
  ngOnDestroy(): void {
    cancelAnimationFrame(this.animationId);
  }

  // --- Logic ---
  clearError() { this.errorMessage = ''; }
  updateCounter() { /* géré par password.length dans le HTML */ }
  togglePassword() { this.showPassword = !this.showPassword; }

  onSubmit(): void {
    if (!this.email || this.password.length < 8) {
      this.errorMessage = "Email requis et mot de passe de 8 caractères min.";
      return;
    }
    this.loading = true;
    this.authService.login({ email: this.email, password: this.password, rememberMe: this.rememberMe }).subscribe({
      next: () => this.router.navigate(['/chat']),
      error: (err) => {
        this.loading = false;
        this.errorMessage = err.error?.message || 'Login failed';
      }
    });
  }

  onGoogleSignIn() { google.accounts.id.prompt(); }

  handleGoogleResponse(response: any) {
    this.authService.loginWithGoogle({ idToken: response.credential }).subscribe({
      next: () => this.router.navigate(['/chat']),
      error: () => this.loading = false
    });
  }

  // --- Animations (Canvas) ---
  private initCursorGlow() {
    const glow = document.getElementById('cursorGlow');
    document.addEventListener('mousemove', (e) => {
      if (glow) {
        glow.style.left = e.clientX + 'px';
        glow.style.top = e.clientY + 'px';
      }
    });
  }

  private initCanvasBackground() {
    const canvas = document.getElementById('bg-canvas') as HTMLCanvasElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    
    let w = canvas.width = window.innerWidth;
    let h = canvas.height = window.innerHeight;

    const COLORS = ['rgba(91,91,214,', 'rgba(124,58,237,', 'rgba(192,38,211,', 'rgba(8,145,178,'];

    class Particle {
      x!: number; y!: number; r!: number; alpha!: number; speed!: number; drift!: number; color!: string; pulse!: number; pulseSpeed!: number;
      constructor() { this.reset(true); }
      reset(init = false) {
        this.x = Math.random() * w;
        this.y = init ? Math.random() * h : h + 20;
        this.r = Math.random() * 1.5 + 0.5;
        this.alpha = Math.random() * 0.5 + 0.1;
        this.speed = Math.random() * 0.5 + 0.2;
        this.drift = (Math.random() - 0.5) * 0.2;
        this.color = COLORS[Math.floor(Math.random() * COLORS.length)];
        this.pulse = Math.random() * Math.PI * 2;
        this.pulseSpeed = Math.random() * 0.02 + 0.005;
      }
      update() {
        this.y -= this.speed;
        this.x += this.drift;
        this.pulse += this.pulseSpeed;
        if (this.y < -10) this.reset();
      }
      draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
        ctx.fillStyle = `${this.color}${this.alpha * (0.7 + 0.3 * Math.sin(this.pulse))})`;
        ctx.fill();
      }
    }

    const particles = Array.from({ length: 100 }, () => new Particle());

    const animate = () => {
      ctx.clearRect(0, 0, w, h);
      particles.forEach(p => { p.update(); p.draw(); });
      this.animationId = requestAnimationFrame(animate);
    };
    animate();

    window.addEventListener('resize', () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    });
  }
}