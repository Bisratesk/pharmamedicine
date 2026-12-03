import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { PharmacyService } from './pharmacy';

describe('PharmacyService license documents', () => {
  let service: PharmacyService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PharmacyService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('submits registration fields and the required license image as multipart form data', () => {
    const request = {
      name: 'Test Pharmacy',
      address: 'Main Street',
      phone: '+251900000000',
      licenseNumber: 'LIC-123',
      latitude: 9.0,
      longitude: 38.7,
      openingTime: '08:00',
      closingTime: '20:00',
    };
    const image = new File(['image'], 'license.png', { type: 'image/png' });

    service.register(request, image).subscribe();

    const httpRequest = http.expectOne('http://localhost:5160/api/pharmacies');
    expect(httpRequest.request.method).toBe('POST');
    expect(httpRequest.request.body instanceof FormData).toBe(true);
    expect(httpRequest.request.body.get('licenseImage')).toBe(image);
    expect(httpRequest.request.body.get('licenseNumber')).toBe('LIC-123');
    httpRequest.flush({});
  });

  it('requests a license image through the authenticated API route', () => {
    service.getLicenseImage(42).subscribe();

    const httpRequest = http.expectOne('http://localhost:5160/api/pharmacies/42/license-image');
    expect(httpRequest.request.method).toBe('GET');
    expect(httpRequest.request.responseType).toBe('blob');
    httpRequest.flush(new Blob(['image'], { type: 'image/png' }));
  });
});
