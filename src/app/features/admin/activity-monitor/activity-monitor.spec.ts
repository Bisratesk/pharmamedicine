import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject } from 'rxjs';
import { ActivityService } from '../../../core/services/activity';
import { RealtimeService } from '../../../core/services/realtime';
import { ActivityMonitor } from './activity-monitor';

describe('ActivityMonitor', () => {
  let component: ActivityMonitor;
  let fixture: ComponentFixture<ActivityMonitor>;
  let activityChanged: Subject<{ id: number; message: string; timestamp: string }>;

  beforeEach(async () => {
    activityChanged = new Subject();
    await TestBed.configureTestingModule({
      imports: [ActivityMonitor],
      providers: [
        provideRouter([]),
        { provide: ActivityService, useValue: { getAll: () => of([]) } },
        { provide: RealtimeService, useValue: { activityChanged$: activityChanged } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ActivityMonitor);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('adds activity events received from other portals immediately', async () => {
    fixture.detectChanges();
    await fixture.whenStable();

    activityChanged.next({
      id: 12,
      message: 'A pharmacy updated stock',
      timestamp: '2026-12-02T10:00:00Z',
    });

    expect(component.activities()[0].message).toBe('A pharmacy updated stock');
    expect(component.unreadCount()).toBe(1);
  });
});
