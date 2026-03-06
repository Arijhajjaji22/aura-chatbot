import {
  Component,
  OnInit,
  OnDestroy,
  ViewEncapsulation,
  AfterViewInit,
} from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';

export type FpStep = 'email' | 'otp' | 'reset' | 'done';

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.scss'],
  encapsulation: ViewEncapsulation.None,
})
export class ForgotPasswordComponent implements OnInit, AfterViewInit, OnDestroy {

  /* ── Step state ─────────────────────────────── */
  currentStep: FpStep = 'email';

  /* ── Step 1 : email ─────────────────────────── */
  email     = '';
  message   = '';
  isSuccess = false;
  loading   = false;

  /* ── Step 2 : OTP ───────────────────────────── */
  otpDigits: string[] = ['', '', '', '', '', ''];
  otpError  = '';
  countdown = 0;
  private countdownTimer: any;

  /* ── Step 3 : new password ──────────────────── */
  newPassword     = '';
  confirmPassword = '';
  resetError      = '';
  showNewPw       = false;
  showConfirmPw   = false;
  otpValue = '';
  private readonly API = 'http://localhost:8081/api/v1/auth';

  constructor(private http: HttpClient, private router: Router) {}

  /* ── Lifecycle ──────────────────────────────── */

  ngOnInit(): void {}

  ngAfterViewInit(): void {
    // DOM is ready — safe to touch canvas / cursor
    this.initCursorGlow();
    this.initCanvas();
  }

  ngOnDestroy(): void {
    clearInterval(this.countdownTimer);
  }

  /* ── Computed ───────────────────────────────── */

 

  /* ══════════════════════════════════════════════
     STEP 1 — Send reset code
  ══════════════════════════════════════════════ */

  onSubmit(): void {
    const trimmed = this.email.trim();
    if (!trimmed) {
      this.message   = 'Please enter your email address.';
      this.isSuccess = false;
      return;
    }

    this.loading   = true;
    this.message   = '';
    this.isSuccess = false;

    this.http
      .post(`${this.API}/forgot-password`, { email: trimmed })
      .subscribe({
        next: (res: any) => {
          this.loading     = false;
          this.isSuccess   = true;
          this.message     = res?.message ?? 'Code sent!';
          this.currentStep = 'otp';
          this.startCountdown();
        },
        error: (err) => {
          this.loading   = false;
          this.isSuccess = false;
          this.message   =
            err?.error?.message ?? 'Something went wrong. Please try again.';
        },
      });
  }
onOtpSingleInput(event: Event): void {
  const input = event.target as HTMLInputElement;
  const val = input.value.replace(/\D/g, '').slice(0, 6);
  input.value = val;
  this.otpValue = val;
  this.otpDigits = val.split('').concat(Array(6 - val.length).fill(''));
  this.otpError = '';
}
  /* ══════════════════════════════════════════════
     STEP 2 — OTP
  ══════════════════════════════════════════════ */
onOtpInput(event: Event, index: number): void {
  const input = event.target as HTMLInputElement;
  const val = input.value.replace(/\D/g, '').slice(0, 1);
  input.value = val;
  this.otpDigits[index] = val;
  this.otpValue = this.otpDigits.join(''); // ← recalcul direct
  this.otpError = '';

  if (val && index < 5) {
    const next = document.getElementById(`fp-otp-${index + 1}`) as HTMLInputElement | null;
    next?.focus();
  }
}
  onOtpKeydown(event: KeyboardEvent, index: number): void {
    if (event.key === 'Backspace' && !this.otpDigits[index] && index > 0) {
      const prev = document.getElementById(`fp-otp-${index - 1}`) as HTMLInputElement | null;
      prev?.focus();
    }
  }

  verifyOtp(): void {
    if (this.otpValue.length < 6) {
      this.otpError = 'Please enter the complete 6-digit code.';
      return;
    }

    this.loading  = true;
    this.otpError = '';

    this.http
      .post(`${this.API}/verify-otp`, { email: this.email,   otp: String(this.otpValue).trim() })
      .subscribe({
        next: () => {
          this.loading     = false;
          this.currentStep = 'reset';
        },
        error: (err) => {
          this.loading  = false;
          this.otpError = err?.error?.message ?? 'Invalid or expired code.';
        },
      });
  }

 resendCode(): void {
  this.otpDigits = ['', '', '', '', '', ''];
  this.otpValue  = '';
  this.otpError  = '';
  this.onSubmit();
}
  startCountdown(seconds = 60): void {
    clearInterval(this.countdownTimer);
    this.countdown = seconds;
    this.countdownTimer = setInterval(() => {
      if (--this.countdown <= 0) {
        this.countdown = 0;
        clearInterval(this.countdownTimer);
      }
    }, 1000);
  }

  /* ══════════════════════════════════════════════
     STEP 3 — Reset password
  ══════════════════════════════════════════════ */

  resetPassword(): void {
    if (this.newPassword.length < 8) {
      this.resetError = 'Password must be at least 8 characters.';
      return;
    }
    if (this.newPassword !== this.confirmPassword) {
      this.resetError = 'Passwords do not match.';
      return;
    }

    this.loading    = true;
    this.resetError = '';

    this.http
      .post(`${this.API}/reset-password`, {
        email:       this.email,
       otp: String(this.otpValue).trim(),
        newPassword: this.newPassword,
      })
      .subscribe({
        next: () => {
          this.loading     = false;
          this.currentStep = 'done';
          setTimeout(() => this.router.navigate(['/login']), 3000);
        },
        error: (err) => {
          this.loading    = false;
          this.resetError =
            err?.error?.message ?? 'Failed to reset password. Please try again.';
        },
      });
  }

  /* ══════════════════════════════════════════════
     Canvas + cursor glow
     (ViewEncapsulation.None — styles are global,
      so plain document queries work fine)
  ══════════════════════════════════════════════ */

  private initCursorGlow(): void {
    const glow = document.getElementById('fpCursorGlow');
    if (!glow) return;
    document.addEventListener('mousemove', (e) => {
      glow.style.left = `${e.clientX}px`;
      glow.style.top  = `${e.clientY}px`;
    });
  }

  private initCanvas(): void {
    const canvas = document.getElementById('fp-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    const resize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const COLORS = [
      'rgba(8,145,178,',
      'rgba(91,91,214,',
      'rgba(124,58,237,',
      'rgba(103,232,249,',
    ];

    /* Shared base for both particle types */
    class Dot {
      x!: number; y!: number; r!: number; alpha!: number;
      speed!: number; drift!: number; color!: string;
      pulse!: number; pulseSpeed!: number;

      constructor(protected floating = true) {
        this.reset(true);
      }

      reset(init = false) {
        this.x         = Math.random() * canvas.width;
        this.y         = init ? Math.random() * canvas.height : canvas.height + 20;
        this.r         = Math.random() * 1.8 + 0.3;
        this.alpha     = Math.random() * 0.5 + 0.1;
        this.speed     = Math.random() * 0.4 + 0.15;
        this.drift     = (Math.random() - 0.5) * 0.3;
        this.color     = COLORS[Math.floor(Math.random() * COLORS.length)];
        this.pulse     = Math.random() * Math.PI * 2;
        this.pulseSpeed = Math.random() * 0.02 + 0.005;
      }

      update(_mx: number, _my: number) {
        this.y     -= this.speed;
        this.x     += this.drift;
        this.pulse += this.pulseSpeed;
        if (this.y < -10) this.reset();
      }

      draw() {
        const a = this.alpha * (0.7 + 0.3 * Math.sin(this.pulse));
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
        ctx.fillStyle = this.color + a + ')';
        ctx.fill();
      }
    }

    class Node extends Dot {
  vx: number; vy: number;
  constructor() {
    super(false);
    this.vx = (Math.random() - 0.5) * 0.5;
    this.vy = (Math.random() - 0.5) * 0.5;
  }

  update(mx: number, my: number) {
    this.x += this.vx;
    this.y += this.vy;
    if (this.x < 0 || this.x > canvas.width)  this.vx *= -1;
    if (this.y < 0 || this.y > canvas.height) this.vy *= -1;
    const dx = this.x - mx, dy = this.y - my;
    const d  = Math.hypot(dx, dy);
    if (d < 100) { this.vx += (dx / d) * 0.3; this.vy += (dy / d) * 0.3; }
    this.vx *= 0.99;
    this.vy *= 0.99;
  }
}

    const particles = Array.from({ length: 120 }, () => new Dot());
    const nodes     = Array.from({ length: 30  }, () => new Node());
    let mx = -9999, my = -9999;
    document.addEventListener('mousemove', (e) => { mx = e.clientX; my = e.clientY; });

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw nodes + connection lines
      nodes.forEach((n) => { n.update(mx, my); n.draw(); });
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
          if (d < 160) {
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.strokeStyle = `rgba(8,145,178,${(1 - d / 160) * 0.1})`;
            ctx.lineWidth   = 0.5;
            ctx.stroke();
          }
        }
      }

      particles.forEach((p) => { p.update(mx, my); p.draw(); });
      requestAnimationFrame(animate);
    };
    animate();
  }
}