import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject } from 'rxjs';
import { ActivityService } from '../../../core/services/activity';
import { PharmacyService } from '../../../core/services/pharmacy';
import { RealtimeService } from '../../../core/services/realtime';
import { StockService } from '../../../core/services/stock';
import { AdminDashboard } from './admin-dashboard';

describe('AdminDashboard', () => {
  let component: AdminDashboard;
  let fixture: ComponentFixture<AdminDashboard>;

  beforeEach(async () => {
    const realtime = {
      pharmacyChanged$: new Subject(),
      stockChanged$: new Subject(),
      activityChanged$: new Subject(),
    };
    await TestBed.configureTestingModule({
      imports: [AdminDashboard],
      providers: [
        provideRouter([]),
        {
          provide: PharmacyService,
          useValue: { getAll: () => of([]), setStatus: () => of({}), getLicenseImage: () => of(new Blob()) },
        },
        { provide: RealtimeService, useValue: realtime },
        { provide: StockService, useValue: { getAll: () => of([]) } },
        { provide: ActivityService, useValue: { getAll: () => of([]) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminDashboard);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
