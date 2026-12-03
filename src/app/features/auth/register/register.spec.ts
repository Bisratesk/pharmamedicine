import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../core/services/auth';
import { Register } from './register';

describe('Register', () => {
  let component: Register;
  let fixture: ComponentFixture<Register>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Register],
      providers: [
        { provide: AuthService, useValue: { register: () => of({}) } },
        provideRouter([]),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Register);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('blocks registration when passwords do not match', () => {
    component.form.patchValue({
      fullName: 'Test User',
      email: 'test@example.com',
      password: 'pass1234',
      confirmPassword: 'different',
    });

    expect(component.form.hasError('passwordsMismatch')).toBe(true);
    expect(component.form.invalid).toBe(true);
  });

  it('accepts matching passwords', () => {
    component.form.patchValue({
      fullName: 'Test User',
      email: 'test@example.com',
      password: 'pass1234',
      confirmPassword: 'pass1234',
    });

    expect(component.form.valid).toBe(true);
  });
});
