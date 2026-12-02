import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { StockService } from '../../../core/services/stock';
import { RealtimeService } from '../../../core/services/realtime';
import { StockManager } from './stockmanagment';

describe('StockManager', () => {
  let component: StockManager;
  let fixture: ComponentFixture<StockManager>;
  let loadCount: number;
  let stockChanged: Subject<{ pharmacyId: number; operation: 'added' | 'updated' | 'removed' }>;

  beforeEach(async () => {
    loadCount = 0;
    stockChanged = new Subject();
    await TestBed.configureTestingModule({
      imports: [StockManager],
      providers: [
        {
          provide: StockService,
          useValue: {
            getByPharmacy: () => {
              loadCount++;
              return of([]);
            },
          },
        },
        { provide: RealtimeService, useValue: { stockChanged$: stockChanged } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(StockManager);
    fixture.componentRef.setInput('pharmacyId', 1);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('reloads only when its pharmacy stock changes', () => {
    fixture.detectChanges();
    const initialLoadCount = loadCount;

    stockChanged.next({ pharmacyId: 2, operation: 'updated' });
    expect(loadCount).toBe(initialLoadCount);

    stockChanged.next({ pharmacyId: 1, operation: 'updated' });
    expect(loadCount).toBe(initialLoadCount + 1);
  });
});
