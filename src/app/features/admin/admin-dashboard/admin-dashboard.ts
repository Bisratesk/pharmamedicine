import { Component, signal, computed, OnDestroy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PharmacyService } from '../../../core/services/pharmacy';
import { Pharmacy, PharmacyStatus } from '../../../core/models/pharmacy.model';
import { MedicineManager } from '../medicine-manager/medicine-manager';
import { ActivityLog } from '../activity-log/activity-log';
import { RealtimeService } from '../../../core/services/realtime';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-admin-dashboard',
  imports: [MedicineManager, ActivityLog, RouterLink],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.css',
})
export class AdminDashboard implements OnDestroy {
  pharmacies = signal<Pharmacy[]>([]);
  filters = ['All', 'Pending', 'Approved', 'Rejected'] as const;
  filter = signal<'All' | PharmacyStatus>('All');
  query = signal('');
  loading = signal(true);
  licenseLoadingId = signal<number | null>(null);
  licenseError = signal('');
  licensePreview = signal<{ name: string; url: string; downloadName: string } | null>(null);
  private realtimeSubscription: Subscription;
  private licenseRequestId = 0;

  totalCount = computed(() => this.pharmacies().length);
  pendingCount = computed(() => this.pharmacies().filter(p => p.status === 'Pending').length);
  approvedCount = computed(() => this.pharmacies().filter(p => p.status === 'Approved').length);
  rejectedCount = computed(() => this.pharmacies().filter(p => p.status === 'Rejected').length);

  shown = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.pharmacies().filter(p =>
      (this.filter() === 'All' || p.status === this.filter()) &&
      (!q ||
        p.name.toLowerCase().includes(q) ||
        p.licenseNumber.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q) ||
        p.phone.includes(q))
    );
  });

  constructor(private pharmacyService: PharmacyService, realtime: RealtimeService) {
    this.load();
    this.realtimeSubscription = realtime.pharmacyChanged$.subscribe(() => this.load());
  }

  ngOnDestroy() {
    this.realtimeSubscription.unsubscribe();
    this.closeLicensePreview();
  }

  load() {
    this.loading.set(true);
    this.pharmacyService.getAll().subscribe(list => {
      this.pharmacies.set(list);
      this.loading.set(false);
    });
  }

  getFilterCount(f: 'All' | PharmacyStatus): number {
    if (f === 'All') return this.totalCount();
    if (f === 'Pending') return this.pendingCount();
    if (f === 'Approved') return this.approvedCount();
    return this.rejectedCount();
  }

  decide(id: number, status: PharmacyStatus) {
    this.pharmacyService.setStatus(id, status).subscribe(() => this.load());
  }

  openLicense(pharmacy: Pharmacy) {
    if (!pharmacy.hasLicenseImage) {
      this.licenseError.set('No license image was uploaded for this pharmacy.');
      return;
    }

    const requestId = ++this.licenseRequestId;
    this.licenseLoadingId.set(pharmacy.id);
    this.licenseError.set('');
    this.pharmacyService.getLicenseImage(pharmacy.id).subscribe({
      next: blob => {
        if (requestId !== this.licenseRequestId) return;
        this.closeLicensePreview();
        const extension = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
        this.licensePreview.set({
          name: `${pharmacy.name} - license`,
          url: URL.createObjectURL(blob),
          downloadName: `${pharmacy.name} - license.${extension}`,
        });
        this.licenseLoadingId.set(null);
      },
      error: err => {
        if (requestId !== this.licenseRequestId) return;
        this.licenseLoadingId.set(null);
        this.licenseError.set(err.message || 'Unable to open the license image.');
      },
    });
  }

  closeLicensePreview() {
    const preview = this.licensePreview();
    if (preview) URL.revokeObjectURL(preview.url);
    this.licensePreview.set(null);
  }
}
