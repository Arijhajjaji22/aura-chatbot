import { AfterViewInit, Component, OnDestroy, OnInit, ViewEncapsulation } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { RegistrationRequest, ErrorResponse } from '../../models/auth.model';
import { HttpErrorResponse } from '@angular/common/http';
declare const google: any;
@Component({
  selector: 'app-sign-up',
  templateUrl: './sign-up.component.html',
  styleUrls: ['./sign-up.component.scss'],
    encapsulation: ViewEncapsulation.None
})
export class SignUpComponent implements OnInit, AfterViewInit, OnDestroy {

  signUpForm!: FormGroup;
  loading = false;
  submitted = false;
  errorMessage: string = '';
  successMessage: string = '';
  showPassword = false;
  private animationId: number = 0;


  

  constructor(
    private formBuilder: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {}
  
  ngAfterViewInit(): void {
     this.initCanvasBackground();
    this.initCursorGlow();
      this.initGoogle();
     // --- Initialisation Google Sign-In ---
  
    // Optionnel : afficher le bouton si tu utilises renderButton
    // google.accounts.id.renderButton(document.getElementById('googleBtn'), { theme: 'outline', size: 'large' });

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
   onGoogleSignIn() { google.accounts.id.prompt(); }
 handleGoogleResponse(response: any) {
    this.authService.loginWithGoogle({ idToken: response.credential }).subscribe({
      next: () => this.router.navigate(['/chat']),
      error: () => this.loading = false
    });
  }
  ngOnInit(): void {
    this.createForm();
  }
  // --- Animation du Curseur ---
  private initCursorGlow() {
    const glow = document.getElementById('cursorGlow');
    document.addEventListener('mousemove', (e) => {
      if (glow) {
        glow.style.left = e.clientX + 'px';
        glow.style.top = e.clientY + 'px';
      }
    });
  }

  // --- Animation des Particules (Canvas) ---
  private initCanvasBackground() {
    const canvas = document.getElementById('bg-canvas') as HTMLCanvasElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let w = canvas.width = window.innerWidth;
    let h = canvas.height = window.innerHeight;

    const COLORS = ['rgba(192,38,211,', 'rgba(91,91,214,', 'rgba(124,58,237,'];

    class Particle {
      x!: number; y!: number; r!: number; alpha!: number; speed!: number; color!: string; pulse!: number;
      constructor() { this.reset(true); }
      reset(init = false) {
        this.x = Math.random() * w;
        this.y = init ? Math.random() * h : h + 20;
        this.r = Math.random() * 1.2 + 0.3;
        this.alpha = Math.random() * 0.4 + 0.1;
        this.speed = Math.random() * 0.3 + 0.1;
        this.color = COLORS[Math.floor(Math.random() * COLORS.length)];
        this.pulse = Math.random() * Math.PI * 2;
      }
      update() {
        this.y -= this.speed;
        this.pulse += 0.01;
        if (this.y < -10) this.reset();
      }
      draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
        ctx.fillStyle = `${this.color}${this.alpha * (0.7 + 0.3 * Math.sin(this.pulse))})`;
        ctx.fill();
      }
    }

    const particles = Array.from({ length: 80 }, () => new Particle());
    const animate = () => {
      ctx.clearRect(0, 0, w, h);
      particles.forEach(p => { p.update(); p.draw(); });
      this.animationId = requestAnimationFrame(animate);
    };
    animate();
  }
   createForm(): void {
    this.signUpForm = this.formBuilder.group({
      firstName: ['', [Validators.required, Validators.minLength(1)]],
      lastName: ['', [Validators.required, Validators.minLength(1)]],
      email: ['', [Validators.required, Validators.email]],
      phoneNumber: ['', [Validators.required]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]],
    }, { validator: this.passwordMatchValidator });
  }

  get f() {
    return this.signUpForm.controls;
  }


  

  // Validateur personnalisé pour comparer les mots de passe
  passwordMatchValidator(g: FormGroup) {
    return g.get('password')?.value === g.get('confirmPassword')?.value
      ? null : { 'mismatch': true };
  }
onSubmit(): void {
  this.submitted = true;
  this.errorMessage = '';
  this.successMessage = '';

  if (this.signUpForm.invalid) {
    return;
  }

  this.loading = true;
  const request: RegistrationRequest = this.signUpForm.value;

  this.authService.register(request).subscribe(
    // ✅ Success callback (RxJS 6 style)
    () => {
      this.loading = false;
      this.successMessage = 'Registration successful! Redirecting...';
      setTimeout(() => this.router.navigate(['/login']), 2000);
    },
    // ✅ Error callback (RxJS 6 style)
    (err: HttpErrorResponse) => {
      this.loading = false;

      console.log('========== DEBUG ERREUR COMPLÈTE ==========');
      console.log('1. err:', err);
      console.log('2. err.status:', err.status);
      console.log('3. err.error:', err.error);
      console.log('4. Type de err.error:', typeof err.error);
      console.log('==========================================');

      let backendError: ErrorResponse = { 
        message: 'An unknown error occurred', 
        code: 'UNKNOWN' 
      };

      // Extraction de l'erreur
      if (err.error) {
        if (typeof err.error === 'object' && err.error.message) {
          // L'erreur est déjà un objet JSON
          backendError = {
            message: err.error.message,
            code: err.error.code || 'UNKNOWN',
            validationErrors: err.error.validationErrors
          };
        } else if (typeof err.error === 'string') {
          // L'erreur est une chaîne, essayer de la parser
          try {
            const parsed = JSON.parse(err.error);
            if (parsed.message) {
              backendError = parsed;
            }
          } catch (e) {
            backendError = { message: err.error, code: 'UNKNOWN' };
          }
        }
      } else if (err.message) {
        backendError = { message: err.message, code: 'UNKNOWN' };
      }

      console.log('✅ ERREUR FINALE EXTRAITE:', backendError);

      // Nettoyage des erreurs précédentes
      Object.keys(this.signUpForm.controls).forEach(key => {
        const control = this.signUpForm.get(key);
        if (control?.errors && control.errors['backendError']) {
          const { backendError, ...otherErrors } = control.errors;
          control.setErrors(Object.keys(otherErrors).length ? otherErrors : null);
        }
      });

      // Mapping des erreurs sur les champs
      const fieldMap: { [key: string]: string } = {
        'EMAIL_ALREADY_EXISTS': 'email',
        'PHONE_ALREADY_EXISTS': 'phoneNumber',
        'PASSWORD_MISMATCH': 'confirmPassword',
      };

      if (backendError.code && fieldMap[backendError.code]) {
        const fieldName = fieldMap[backendError.code];
        const control = this.signUpForm.get(fieldName);

        if (control) {
          control.setErrors({ 
            ...control.errors, 
            backendError: backendError.message 
          });
          control.markAsTouched();
        }
      } else {
        this.errorMessage = backendError.message || 'Registration failed';
      }
    }
  );
}

}
