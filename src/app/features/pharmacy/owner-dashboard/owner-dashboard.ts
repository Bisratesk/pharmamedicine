import { Component,signal, OnDestroy } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Pharmacy } from '../../../core/models/pharmacy.model';
import { PharmacyService } from '../../../core/services/pharmacy';
import { StockManager } from '../../stock/stockmanagment/stockmanagment';
import { RealtimeService } from '../../../core/services/realtime';
import { Subscription } from 'rxjs';

@Component({
  imports: [ReactiveFormsModule,StockManager],
  selector: 'app-owner-dashboard',
  styleUrl: './owner-dashboard.css',
  templateUrl: './owner-dashboard.html',
})
export class OwnerDashboard implements OnDestroy {pharmacy = signal<Pharmacy | null>(null);
loadingPharmacy = signal(true);
saving = signal(false);
error = signal('');
licenseImageError = signal('');
licenseImage = signal<File | null>(null);
licenseImagePreview = signal<string | null>(null);
locating = signal(false);
locationSet = signal(false);
form;
private realtimeSubscription: Subscription;

constructor(
  private fb: FormBuilder,
  private pharmacyService: PharmacyService,
  realtime: RealtimeService
) {
  this.form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    address: ['', Validators.required],
    phone: ['', [Validators.required, Validators.minLength(7)]],
    licenseNumber: ['', Validators.required],
    openingTime: ['08:00', Validators.required],
    closingTime: ['20:00', Validators.required],
    longitude: [0, [Validators.required, Validators.min(-180), Validators.max(180)]],
    latitude: [0, [Validators.required, Validators.min(-90), Validators.max(90)]],
   
  });

  this.pharmacyService.getMine().subscribe({
  next: p => {
    this.pharmacy.set(p);
    this.loadingPharmacy.set(false);
  },
  error: err => {
    this.error.set(err.message);
    this.loadingPharmacy.set(false);
  },
});
this.realtimeSubscription = realtime.pharmacyChanged$.subscribe(event => {
  this.pharmacy.update(current =>
    current?.id === event.pharmacyId ? { ...current, status: event.status } : current
  );
});
}

ngOnDestroy() {
  this.realtimeSubscription.unsubscribe();
  this.releaseLicensePreview();
}

onLicenseImageSelected(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0] ?? null;
  this.releaseLicensePreview();
  this.licenseImage.set(null);
  this.licenseImageError.set('');

  if (!file) return;

  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    this.licenseImageError.set('Choose a JPG, PNG, or WebP image of the license.');
    input.value = '';
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    this.licenseImageError.set('The license image must be 5 MB or smaller.');
    input.value = '';
    return;
  }

  this.licenseImage.set(file);
  this.licenseImagePreview.set(URL.createObjectURL(file));
}

private releaseLicensePreview() {
  const preview = this.licenseImagePreview();
  if (preview) URL.revokeObjectURL(preview);
  this.licenseImagePreview.set(null);
}

submit() {
  if (this.form.invalid || !this.locationSet() || !this.licenseImage()) {
    if (!this.licenseImage()) this.licenseImageError.set('Upload a clear image of your pharmacy license.');
    return;
  }

  this.saving.set(true);//starts the saving spinner and disables the submit button.
  this.error.set('');//clears any previous error message.

  const payload = this.form.getRawValue();

  this.pharmacyService.register(payload, this.licenseImage()!).subscribe({
    next: p => {
      this.pharmacy.set(p);
      this.saving.set(false);
    },
    error: err => {
      this.saving.set(false);
      this.error.set(err.message);
    },
  });}
  useMyLocation() {
  if (!navigator.geolocation) {
    this.error.set('Your browser does not support location.');
    return;
  }

  this.locating.set(true);
  this.error.set('');

  navigator.geolocation.getCurrentPosition(
    pos => {
      this.form.patchValue({
        latitude: Number(pos.coords.latitude.toFixed(6)),
        longitude: Number(pos.coords.longitude.toFixed(6)),
      });//the browser fills the two hidden form fields with the user's current latitude and longitude, rounded to 6 decimal places.
      this.locationSet.set(true);//marks the location as captured.
      this.locating.set(false);//stops the locating spinner.
    },
    () => {
      this.error.set('Could not get your location. Please allow location access.');
      this.locating.set(false);
    } //: it asks the browser for the position, fills the two hidden form fields, and marks the location as captured.
  );
}

}

