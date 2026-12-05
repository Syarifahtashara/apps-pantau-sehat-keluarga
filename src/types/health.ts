export type Gender = 'Laki-laki' | 'Perempuan';
export type BloodSugarMode = 'sewaktu' | 'puasa' | '2jam_pp';

export interface FamilyMember {
  id: string;
  ownerId: string;
  name: string;
  relation?: string;
  gender: Gender;
  age: number;
  heightCm: number;
  medicalHistory: string[];
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HealthCheckup {
  id: string;
  ownerId: string;
  memberId: string;
  checkDate: string; // YYYY-MM-DD
  weightKg?: number;
  systolic?: number;
  diastolic?: number;
  heartRate?: number;
  bloodSugar?: number;
  bloodSugarMode?: BloodSugarMode;
  cholesterol?: number;
  uricAcid?: number;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HealthAdvice {
  id: string;
  ownerId: string;
  memberId: string;
  summary: string;
  foodsToEat: string[];
  foodsToAvoid: string[];
  exercisePlan: string[];
  warnings: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type HealthCategoryLevel = 'low' | 'normal' | 'elevated' | 'high' | 'very_high' | 'none';

export interface MetricEvaluation {
  level: HealthCategoryLevel;
  label: string;
  shortLabel: string;
  color: string;     // Primary hex color for bars/slices/dots
  bgColor: string;   // Soft tint hex for table cells
  textColor: string; // High-contrast text hex
  referenceNote: string;
}

export interface BmiEvaluation extends MetricEvaluation {
  bmi: number | null;
  idealWeightMin: number;
  idealWeightMax: number;
  idealWeightTarget: number;
}
