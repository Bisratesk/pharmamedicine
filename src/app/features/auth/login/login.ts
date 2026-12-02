import { Component, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  form;
  error = signal('');
  loading = signal(false);
  showPassword = signal(false);

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router
  ) {
    this.form = this.fb.nonNullable.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(4)]],
    });
  }

  togglePassword() {
    this.showPassword.update(v => !v);
  }

  fillDemo(email: string) {
    this.form.patchValue({ email, password: '1234' });
    this.submit();
  }

  submit() {

    if (this.form.invalid) return;

    this.loading.set(true);
    this.error.set('');

    console.log('Login email:', this.form.getRawValue().email);
console.log('Password length:', this.form.getRawValue().password.length);

    this.auth.login(this.form.getRawValue()).subscribe({
      next: res => {
        this.loading.set(false);
        const routes = { Admin: '/admin', PharmacyOwner: '/owner', Customer: '/search' };
        this.router.navigate([routes[res.user.role]]);
      },
      error: err => {
        this.loading.set(false);
        this.error.set(err.message);
      },
    });
  }
}
