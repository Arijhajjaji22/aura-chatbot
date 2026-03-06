import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'app-reset-password',
  templateUrl: './reset-password.component.html',
  styleUrls: ['./reset-password.component.scss'],
  encapsulation: ViewEncapsulation.None   // ✅ dans le décorateur, pas dans la classe
})
export class ResetPasswordComponent implements OnInit {
  token           = '';
  newPassword     = '';
  confirmPassword = '';
  message         = '';
  loading         = false;   // ✅ ajouté
  isSuccess       = false;   // ✅ ajouté

  constructor(
    private http: HttpClient,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit() {
    this.token = this.route.snapshot.queryParamMap.get('token') || '';
  }

  onSubmit() {
    if (this.newPassword !== this.confirmPassword) {
      this.message   = 'Passwords do not match';
      this.isSuccess = false;
      return;
    }

    this.loading   = true;
    this.message   = '';
    this.isSuccess = false;

    this.http.post<{ message: string }>(
      'http://localhost:8081/api/v1/auth/reset-password',
      { token: this.token, newPassword: this.newPassword }
    ).subscribe({
      next: (res) => {
        this.message   = res.message;
        this.isSuccess = true;
        this.loading   = false;
        setTimeout(() => this.router.navigate(['/login']), 2000);
      },
      error: (err) => {
        this.message   = err?.error?.message || 'Something went wrong';
        this.isSuccess = false;
        this.loading   = false;
      }
    });
  }
}