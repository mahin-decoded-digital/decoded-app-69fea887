export interface Horse {
  id: string;
  createdAt: Date;
  name: string;
  breed: string;
  age: number;
  weightKg: number;
  profilePhotoUrl: string | null;
  status: 'active' | 'resting' | 'injured' | 'retired';
  baselineStepsPerDay: number | null;
  notes: string;
}

export interface SensorReading {
  id: string;
  createdAt: Date;
  horseId: string;
  recordedAt: Date;
  stepsCount: number;
  durationMinutes: number;
  accelerometerRawX: number;
  accelerometerRawY: number;
  accelerometerRawZ: number;
  sessionLabel: string;
  syncedAt: Date | null;
  source: 'manual' | 'csv-import' | 'sensor-sync';
}

export interface Alert {
  id: string;
  createdAt: Date;
  horseId: string;
  type: 'health-decline' | 'weight-change' | 'step-deviation' | 'performance-drop';
  severity: 'low' | 'medium' | 'high';
  message: string;
  changeFromBaseline: number;
  acknowledged: boolean;
  acknowledgedAt: Date | null;
}

export interface ImportSession {
  id: string;
  createdAt: Date;
  horseId: string;
  fileName: string;
  rowsImported: number;
  rowsFailed: number;
  status: 'pending' | 'complete' | 'failed';
  errorMessage: string | null;
}

export interface AuthUser {
  id: string;
  email: string;
  password: string;
  name: string;
  createdAt: Date;
}
