export type PharmacyStatus = 'Pending' | 'Approved' | 'Rejected';

export interface Pharmacy {
  id: number;
  ownerId: string;
  name: string;
  address: string;
  phone: string;
  licenseNumber: string;
  hasLicenseImage: boolean;
  openingTime: string;
  closingTime: string;
  status: PharmacyStatus;
  longitude: number;
  latitude: number;
}

export type PharmacyRequest = Omit<Pharmacy, 'id' | 'ownerId' | 'status' | 'hasLicenseImage'>;
