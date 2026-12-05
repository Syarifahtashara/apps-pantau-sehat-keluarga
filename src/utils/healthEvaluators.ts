import type {
  BloodSugarMode,
  BmiEvaluation,
  FamilyMember,
  Gender,
  HealthCategoryLevel,
  HealthCheckup,
  MetricEvaluation,
} from '../types/health';

export const PRESET_MEDICAL_CONDITIONS = [
  'Hipertensi',
  'Darah Rendah',
  'Diabetes / Gula Tinggi',
  'Kolesterol Tinggi',
  'Asam Urat',
  'Berat Badan Rendah',
  'Obesitas',
  'Menopause',
  'Masalah Rahim / Kista / Miom',
  'Penyakit Jantung',
  'Gangguan Ginjal',
  'Maag / GERD',
];

export const NONE_EVAL: MetricEvaluation = {
  level: 'none',
  label: 'Belum Diukur',
  shortLabel: '-',
  color: '#CBD5E1',
  bgColor: '#F8FAFC',
  textColor: '#64748B',
  referenceNote: 'Tidak ada data pengukuran.',
};

/**
 * Evaluasi BMI dan Berat Badan Ideal berdasarkan Jenis Kelamin dan Usia
 */
export function evaluateBmi(
  weightKg: number | undefined,
  heightCm: number,
  gender: Gender,
  age: number
): BmiEvaluation {
  const heightM = Math.max(heightCm, 50) / 100;
  const h2 = heightM * heightM;

  // Penyesuaian rentang BMI sehat berdasarkan usia (dewasa <65 vs lansia >=65) & gender
  const isSenior = age >= 65;
  const minNormalBmi = isSenior ? 20.0 : 18.5;
  const maxNormalBmi = isSenior ? 26.9 : 24.9;
  const idealMidBmi = isSenior
    ? gender === 'Laki-laki' ? 23.5 : 23.0
    : gender === 'Laki-laki' ? 22.0 : 21.0;

  const idealWeightMin = Math.round(minNormalBmi * h2 * 10) / 10;
  const idealWeightMax = Math.round(maxNormalBmi * h2 * 10) / 10;
  const idealWeightTarget = Math.round(idealMidBmi * h2 * 10) / 10;

  if (weightKg === undefined || weightKg === null || Number.isNaN(weightKg)) {
    return {
      ...NONE_EVAL,
      bmi: null,
      idealWeightMin,
      idealWeightMax,
      idealWeightTarget,
    };
  }

  const bmi = Math.round((weightKg / h2) * 10) / 10;

  if (bmi < minNormalBmi) {
    return {
      bmi,
      idealWeightMin,
      idealWeightMax,
      idealWeightTarget,
      level: 'low',
      label: 'Berat Badan Rendah',
      shortLabel: 'BB Rendah',
      color: '#0284C7',
      bgColor: '#E0F2FE',
      textColor: '#0369A1',
      referenceNote: `BMI < ${minNormalBmi} (${isSenior ? 'Lansia' : gender}, ideal ${idealWeightMin}–${idealWeightMax} kg)`,
    };
  }

  if (bmi <= maxNormalBmi) {
    return {
      bmi,
      idealWeightMin,
      idealWeightMax,
      idealWeightTarget,
      level: 'normal',
      label: 'Berat Badan Normal',
      shortLabel: 'Normal',
      color: '#16A34A',
      bgColor: '#DCFCE7',
      textColor: '#15803D',
      referenceNote: `BMI ${minNormalBmi}–${maxNormalBmi} (Ideal: ${idealWeightMin}–${idealWeightMax} kg)`,
    };
  }

  if (bmi < 30.0) {
    return {
      bmi,
      idealWeightMin,
      idealWeightMax,
      idealWeightTarget,
      level: 'elevated',
      label: 'Berat Badan Di Atas Normal',
      shortLabel: 'BB Berlebih',
      color: '#F59E0B',
      bgColor: '#FEF3C7',
      textColor: '#92400E',
      referenceNote: `BMI ${maxNormalBmi + 0.1}–29.9 (Target ideal: ${idealWeightTarget} kg)`,
    };
  }

  return {
    bmi,
    idealWeightMin,
    idealWeightMax,
    idealWeightTarget,
    level: 'very_high',
    label: 'Obesitas (Jauh Di Atas Normal)',
    shortLabel: 'Obesitas',
    color: '#DC2626',
    bgColor: '#FEE2E2',
    textColor: '#991B1B',
    referenceNote: `BMI ≥ 30.0 (Target ideal: ${idealWeightTarget} kg)`,
  };
}

/**
 * Evaluasi Tekanan Darah mengikuti gambar Kategori Tekanan Darah (AHA) + Darah Rendah
 */
export function evaluateBloodPressure(
  systolic: number | undefined,
  diastolic: number | undefined
): MetricEvaluation {
  if (systolic === undefined || diastolic === undefined) {
    return NONE_EVAL;
  }

  // Krisis Hipertensi: > 180 and/or > 120 (Merah Tua #B91C1C)
  if (systolic > 180 || diastolic > 120) {
    return {
      level: 'very_high',
      label: 'Krisis Hipertensi (Darah Sangat Tinggi)',
      shortLabel: 'Krisis HT',
      color: '#B91C1C',
      bgColor: '#FEE2E2',
      textColor: '#991B1B',
      referenceNote: 'Sistolik > 180 dan/atau Diastolik > 120 mmHg',
    };
  }

  // Hipertensi Tahap 2: >= 140 or >= 90 (Oranye Merah #EA580C)
  if (systolic >= 140 || diastolic >= 90) {
    return {
      level: 'high',
      label: 'Darah Tinggi (Hipertensi Tahap 2)',
      shortLabel: 'HT Tahap 2',
      color: '#EA580C',
      bgColor: '#FFEDD5',
      textColor: '#9A3412',
      referenceNote: 'Sistolik ≥ 140 atau Diastolik ≥ 90 mmHg',
    };
  }

  // Hipertensi Tahap 1: 130-139 or 80-89 (Oranye Kuning #F59E0B)
  if ((systolic >= 130 && systolic <= 139) || (diastolic >= 80 && diastolic <= 89)) {
    return {
      level: 'elevated',
      label: 'Darah Tinggi (Hipertensi Tahap 1)',
      shortLabel: 'HT Tahap 1',
      color: '#F59E0B',
      bgColor: '#FEF3C7',
      textColor: '#92400E',
      referenceNote: 'Sistolik 130–139 atau Diastolik 80–89 mmHg',
    };
  }

  // Elevated (Meningkat): 120-129 and < 80 (Kuning #EAB308)
  if (systolic >= 120 && systolic <= 129 && diastolic < 80) {
    return {
      level: 'elevated',
      label: 'Tekanan Darah Meningkat',
      shortLabel: 'Meningkat',
      color: '#EAB308',
      bgColor: '#FEF9C3',
      textColor: '#854D0E',
      referenceNote: 'Sistolik 120–129 dan Diastolik < 80 mmHg',
    };
  }

  // Darah Rendah (Hipotensi): < 90 or < 60 (Biru #0284C7)
  if (systolic < 90 || diastolic < 60) {
    return {
      level: 'low',
      label: 'Darah Rendah (Hipotensi)',
      shortLabel: 'Darah Rendah',
      color: '#0284C7',
      bgColor: '#E0F2FE',
      textColor: '#0369A1',
      referenceNote: 'Sistolik < 90 atau Diastolik < 60 mmHg',
    };
  }

  // Normal: < 120 and < 80 (Hijau Limau AHA #65A30D)
  return {
    level: 'normal',
    label: 'Tekanan Darah Normal',
    shortLabel: 'Normal',
    color: '#65A30D',
    bgColor: '#ECFCCB',
    textColor: '#3F6212',
    referenceNote: 'Sistolik < 120 dan Diastolik < 80 mmHg',
  };
}

/**
 * Evaluasi Gula Darah (Sewaktu / Puasa / 2 Jam PP)
 */
export function evaluateBloodSugar(
  value: number | undefined,
  mode: BloodSugarMode = 'sewaktu'
): MetricEvaluation {
  if (value === undefined || value === null || Number.isNaN(value)) {
    return NONE_EVAL;
  }

  if (value < 70) {
    return {
      level: 'low',
      label: 'Gula Darah Rendah (Hipoglikemia)',
      shortLabel: 'Gula Rendah',
      color: '#0284C7',
      bgColor: '#E0F2FE',
      textColor: '#0369A1',
      referenceNote: 'Gula darah < 70 mg/dL',
    };
  }

  const normalMax = mode === 'puasa' ? 99 : 139;
  const preMax = mode === 'puasa' ? 125 : 199;
  const modeLabel = mode === 'puasa' ? 'Puasa' : mode === '2jam_pp' ? '2 Jam PP' : 'Sewaktu';

  if (value <= normalMax) {
    return {
      level: 'normal',
      label: 'Gula Darah Normal',
      shortLabel: 'Normal',
      color: '#16A34A',
      bgColor: '#DCFCE7',
      textColor: '#15803D',
      referenceNote: `${modeLabel}: 70–${normalMax} mg/dL`,
    };
  }

  if (value <= preMax) {
    return {
      level: 'elevated',
      label: 'Gula Darah Waspada (Pra-Diabetes)',
      shortLabel: 'Waspada',
      color: '#F59E0B',
      bgColor: '#FEF3C7',
      textColor: '#92400E',
      referenceNote: `${modeLabel}: ${normalMax + 1}–${preMax} mg/dL`,
    };
  }

  return {
    level: 'very_high',
    label: 'Gula Darah Sangat Tinggi',
    shortLabel: 'Sangat Tinggi',
    color: '#DC2626',
    bgColor: '#FEE2E2',
    textColor: '#991B1B',
    referenceNote: `${modeLabel}: ≥ ${preMax + 1} mg/dL`,
  };
}

/**
 * Evaluasi Kolesterol Total mengikuti gambar Total Cholesterol Indicator Card
 * Biru: 77 - 185 (Normal < 200), Kuning Emas: >= 200 (Tinggi), Merah untuk >= 240 (Sangat Tinggi)
 */
export function evaluateCholesterol(value: number | undefined): MetricEvaluation {
  if (value === undefined || value === null || Number.isNaN(value)) {
    return NONE_EVAL;
  }

  if (value < 100) {
    return {
      level: 'low',
      label: 'Kolesterol Rendah',
      shortLabel: 'Rendah',
      color: '#38BDF8',
      bgColor: '#E0F2FE',
      textColor: '#0369A1',
      referenceNote: 'Kolesterol total < 100 mg/dL',
    };
  }

  if (value < 200) {
    return {
      level: 'normal',
      label: 'Kolesterol Normal',
      shortLabel: 'Normal',
      color: '#0EA5E9',
      bgColor: '#E0F2FE',
      textColor: '#0369A1',
      referenceNote: 'Indikator kartu Normal (77–185 / < 200 mg/dL)',
    };
  }

  if (value < 240) {
    return {
      level: 'high',
      label: 'Kolesterol Tinggi (Batas Tinggi)',
      shortLabel: 'Tinggi',
      color: '#EAB308',
      bgColor: '#FEF9C3',
      textColor: '#854D0E',
      referenceNote: 'Indikator kartu High (200–239 mg/dL)',
    };
  }

  return {
    level: 'very_high',
    label: 'Kolesterol Sangat Tinggi',
    shortLabel: 'Sangat Tinggi',
    color: '#DC2626',
    bgColor: '#FEE2E2',
    textColor: '#991B1B',
    referenceNote: '≥ 240 mg/dL (Perlu kontrol medis)',
  };
}

/**
 * Evaluasi Asam Urat mengikuti gambar Uric Acid Indicator Card & jenis kelamin
 * Biru: Normal (2.9-7.2 kartu; disesuaikan gender Pria <=7.2, Wanita <=6.0), Kuning Emas: Tinggi, Merah: Sangat Tinggi
 */
export function evaluateUricAcid(
  value: number | undefined,
  gender: Gender
): MetricEvaluation {
  if (value === undefined || value === null || Number.isNaN(value)) {
    return NONE_EVAL;
  }

  const lowCutoff = gender === 'Perempuan' ? 2.4 : 2.9;
  const highCutoff = gender === 'Perempuan' ? 6.0 : 7.2;

  if (value < lowCutoff) {
    return {
      level: 'low',
      label: 'Asam Urat Rendah',
      shortLabel: 'Rendah',
      color: '#38BDF8',
      bgColor: '#E0F2FE',
      textColor: '#0369A1',
      referenceNote: `${gender}: < ${lowCutoff} mg/dL`,
    };
  }

  if (value <= highCutoff) {
    return {
      level: 'normal',
      label: 'Asam Urat Normal',
      shortLabel: 'Normal',
      color: '#0EA5E9',
      bgColor: '#E0F2FE',
      textColor: '#0369A1',
      referenceNote: `${gender}: ${lowCutoff}–${highCutoff} mg/dL (Kartu Biru)`,
    };
  }

  if (value < 8.6) {
    return {
      level: 'high',
      label: 'Asam Urat Tinggi',
      shortLabel: 'Tinggi',
      color: '#EAB308',
      bgColor: '#FEF9C3',
      textColor: '#854D0E',
      referenceNote: `Indikator kartu Kuning (> ${highCutoff}–8.5 mg/dL)`,
    };
  }

  return {
    level: 'very_high',
    label: 'Asam Urat Sangat Tinggi',
    shortLabel: 'Sangat Tinggi',
    color: '#DC2626',
    bgColor: '#FEE2E2',
    textColor: '#991B1B',
    referenceNote: '≥ 8.6 mg/dL (Risiko serangan gout tinggi)',
  };
}

export function evaluateCheckupAll(member: FamilyMember, checkup: HealthCheckup) {
  return {
    bmi: evaluateBmi(checkup.weightKg, member.heightCm, member.gender, member.age),
    bloodPressure: evaluateBloodPressure(checkup.systolic, checkup.diastolic),
    bloodSugar: evaluateBloodSugar(checkup.bloodSugar, checkup.bloodSugarMode || 'sewaktu'),
    cholesterol: evaluateCholesterol(checkup.cholesterol),
    uricAcid: evaluateUricAcid(checkup.uricAcid, member.gender),
  };
}

/**
 * Menghitung skor kesehatan ringkas (0-100) dan status agregat seorang anggota keluarga
 * dari pemeriksaan terbaru untuk grafik lingkaran perbandingan antar anggota keluarga.
 */
export function evaluateMemberOverallStatus(
  member: FamilyMember,
  latestCheckup: HealthCheckup | undefined
): {
  categoryLabel: string;
  color: string;
  normalCount: number;
  attentionCount: number;
  alertCount: number;
  measuredCount: number;
  healthScore: number;
} {
  if (!latestCheckup) {
    return {
      categoryLabel: 'Belum Ada Cek',
      color: '#94A3B8',
      normalCount: 0,
      attentionCount: 0,
      alertCount: 0,
      measuredCount: 0,
      healthScore: 0,
    };
  }

  const evals = evaluateCheckupAll(member, latestCheckup);
  const metrics = [
    evals.bmi,
    evals.bloodPressure,
    evals.bloodSugar,
    evals.cholesterol,
    evals.uricAcid,
  ].filter((m) => m.level !== 'none');

  if (metrics.length === 0) {
    return {
      categoryLabel: 'Belum Ada Cek',
      color: '#94A3B8',
      normalCount: 0,
      attentionCount: 0,
      alertCount: 0,
      measuredCount: 0,
      healthScore: 0,
    };
  }

  let normalCount = 0;
  let attentionCount = 0;
  let alertCount = 0;
  let points = 0;

  for (const m of metrics) {
    if (m.level === 'normal') {
      normalCount++;
      points += 100;
    } else if (m.level === 'low' || m.level === 'elevated') {
      attentionCount++;
      points += 60;
    } else if (m.level === 'high') {
      alertCount++;
      points += 35;
    } else {
      alertCount++;
      points += 15;
    }
  }

  const healthScore = Math.round(points / metrics.length);

  if (alertCount >= 2 || metrics.some((m) => m.level === 'very_high')) {
    return {
      categoryLabel: 'Perlu Perhatian Medis',
      color: '#DC2626',
      normalCount,
      attentionCount,
      alertCount,
      measuredCount: metrics.length,
      healthScore,
    };
  }

  if (alertCount === 1 || attentionCount >= 2) {
    return {
      categoryLabel: 'Waspada / Tinggi',
      color: '#F59E0B',
      normalCount,
      attentionCount,
      alertCount,
      measuredCount: metrics.length,
      healthScore,
    };
  }

  if (attentionCount === 1) {
    return {
      categoryLabel: 'Cukup Baik (Pantau)',
      color: '#EAB308',
      normalCount,
      attentionCount,
      alertCount,
      measuredCount: metrics.length,
      healthScore,
    };
  }

  return {
    categoryLabel: 'Semua Normal',
    color: '#16A34A',
    normalCount,
    attentionCount,
    alertCount,
    measuredCount: metrics.length,
    healthScore,
  };
}

export function formatIndonesianDate(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [y, m, d] = parts;
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
  ];
  const mIdx = Number(m) - 1;
  return `${Number(d)} ${months[mIdx] || m} ${y}`;
}

export function levelOrderValue(level: HealthCategoryLevel): number {
  switch (level) {
    case 'normal': return 1;
    case 'low': return 2;
    case 'elevated': return 3;
    case 'high': return 4;
    case 'very_high': return 5;
    default: return 0;
  }
}
