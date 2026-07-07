export interface Emergency {
  id: string;
  patientName: string;
  phoneNumber: string;
  lga: string;
  locationDetail: string;
  symptoms: string;
  severity: 'Critical' | 'High' | 'Moderate';
  status: 'Pending' | 'Dispatched' | 'Resolved';
  assignedAmbulanceId?: string;
  destinationFacilityId?: string;
  createdAt: string;
  resolvedAt?: string;
  notes?: string;
  lat: number;
  lng: number;
  isGpsTracked?: boolean;
}

export interface MidwifeTrack {
  id: string;
  name: string;
  phoneNumber: string;
  lga: string;
  status: 'Roving' | 'At Clinic' | 'Attending Patient';
  lat: number;
  lng: number;
  facilityName: string;
}

export interface ChwTrack {
  id: string;
  name: string;
  phoneNumber: string;
  lga: string;
  status: 'Active Patrol' | 'Near Village' | 'At Clinic';
  lat: number;
  lng: number;
  assignedVillage: string;
}

export interface Facility {
  id: string;
  name: string;
  type: 'PHC' | 'General Hospital' | 'Referral Hub';
  lga: string;
  lat: number;
  lng: number;
  bedsTotal: number;
  bedsAvailable: number;
  doctorsOnDuty: number;
  midwivesOnDuty: number;
  bloodStock: Record<string, number>;
  contactNumber: string;
}

export interface Ambulance {
  id: string;
  plateNumber: string;
  driverName: string;
  driverPhone: string;
  lga: string;
  status: 'Available' | 'En Route' | 'Busy';
  lat: number;
  lng: number;
  currentEmergencyId?: string;
}

export interface MaternalRecord {
  id: string;
  name: string;
  age: number;
  lga: string;
  edd: string; // Estimated Delivery Date
  riskLevel: 'Low' | 'Medium' | 'High';
  phoneNumber: string;
  assignedMidwife: string;
  status: 'Active' | 'Delivered' | 'Referred';
  notes?: string;
}

export interface Statistics {
  registeredPregnantWomen: number;
  newbornRecords: number;
  healthcareFacilities: number;
  primaryHealthCentres: number;
  midwives: number;
  doctors: number;
  ambulances: number;
  bloodUnitsAvailable: number;
  emergencyCasesRespondedTo: number;
  referralHospitals: number;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'Admin' | 'Midwife' | 'Dispatcher' | 'Clinician';
  facilityId?: string | null;
  createdAt: string;
}
