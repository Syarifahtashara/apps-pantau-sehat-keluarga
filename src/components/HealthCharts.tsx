import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { FamilyMember, HealthCheckup } from '../types/health';
import {
  evaluateBloodPressure,
  evaluateBloodSugar,
  evaluateBmi,
  evaluateCholesterol,
  evaluateCheckupAll,
  evaluateMemberOverallStatus,
  evaluateUricAcid,
  formatIndonesianDate,
} from '../utils/healthEvaluators';

interface HealthChartsProps {
  members: FamilyMember[];
  selectedMember: FamilyMember;
  memberCheckups: HealthCheckup[];
  allCheckups: HealthCheckup[];
}

type MetricFocus = 'bp' | 'sugar' | 'cholesterol' | 'uric' | 'weight';

const METRIC_TABS: { id: MetricFocus; label: string }[] = [
  { id: 'bp', label: 'Tensi & Detak Jantung' },
  { id: 'sugar', label: 'Gula Darah' },
  { id: 'cholesterol', label: 'Kolesterol Total' },
  { id: 'uric', label: 'Asam Urat' },
  { id: 'weight', label: 'Berat Badan & BMI' },
];

export const HealthCharts: React.FC<HealthChartsProps> = ({
  members,
  selectedMember,
  memberCheckups,
  allCheckups,
}) => {
  const [focusMetric, setFocusMetric] = useState<MetricFocus>('bp');

  const chartSeries = useMemo(() => {
    return memberCheckups.map((c) => {
      const ev = evaluateCheckupAll(selectedMember, c);
      return {
        id: c.id,
        dateLabel: formatIndonesianDate(c.checkDate),
        rawDate: c.checkDate,
        systolic: c.systolic ?? null,
        diastolic: c.diastolic ?? null,
        heartRate: c.heartRate ?? null,
        bpStatus: ev.bloodPressure.label,
        bpColor: ev.bloodPressure.color,
        bloodSugar: c.bloodSugar ?? null,
        sugarStatus: ev.bloodSugar.label,
        sugarColor: ev.bloodSugar.color,
        cholesterol: c.cholesterol ?? null,
        cholStatus: ev.cholesterol.label,
        cholColor: ev.cholesterol.color,
        uricAcid: c.uricAcid ?? null,
        uricStatus: ev.uricAcid.label,
        uricColor: ev.uricAcid.color,
        weightKg: c.weightKg ?? null,
        bmi: ev.bmi.bmi,
        bmiStatus: ev.bmi.label,
        bmiColor: ev.bmi.color,
      };
    });
  }, [memberCheckups, selectedMember]);

  // 1. Pie chart data: Selected member latest 5-metric condition breakdown
  const memberPieData = useMemo(() => {
    if (memberCheckups.length === 0) return [];
    const latest = memberCheckups[memberCheckups.length - 1];
    const bp = evaluateBloodPressure(latest.systolic, latest.diastolic);
    const sugar = evaluateBloodSugar(latest.bloodSugar, latest.bloodSugarMode || 'sewaktu');
    const chol = evaluateCholesterol(latest.cholesterol);
    const uric = evaluateUricAcid(latest.uricAcid, selectedMember.gender);
    const bmi = evaluateBmi(
      latest.weightKg,
      selectedMember.heightCm,
      selectedMember.gender,
      selectedMember.age
    );

    return [
      { name: 'Tekanan Darah', value: 1, status: bp.label, color: bp.color, detail: latest.systolic && latest.diastolic ? `${latest.systolic}/${latest.diastolic} mmHg` : 'Belum diukur' },
      { name: 'Gula Darah', value: 1, status: sugar.label, color: sugar.color, detail: latest.bloodSugar ? `${latest.bloodSugar} mg/dL` : 'Belum diukur' },
      { name: 'Kolesterol', value: 1, status: chol.label, color: chol.color, detail: latest.cholesterol ? `${latest.cholesterol} mg/dL` : 'Belum diukur' },
      { name: 'Asam Urat', value: 1, status: uric.label, color: uric.color, detail: latest.uricAcid ? `${latest.uricAcid} mg/dL` : 'Belum diukur' },
      { name: 'Berat Badan (BMI)', value: 1, status: bmi.label, color: bmi.color, detail: bmi.bmi ? `BMI ${bmi.bmi} (${latest.weightKg} kg)` : 'Belum diukur' },
    ];
  }, [memberCheckups, selectedMember]);

  // 2. Pie chart data: Comparison across all saved family members
  const familyComparisonData = useMemo(() => {
    return members.map((m) => {
      const mCheckups = allCheckups.filter((c) => c.memberId === m.id);
      const latest = mCheckups.length > 0 ? mCheckups[mCheckups.length - 1] : undefined;
      const overall = evaluateMemberOverallStatus(m, latest);
      return {
        memberId: m.id,
        name: m.name,
        relation: m.relation || `${m.gender}, ${m.age} thn`,
        value: overall.measuredCount > 0 ? overall.healthScore : 15,
        healthScore: overall.healthScore,
        categoryLabel: overall.categoryLabel,
        color: overall.color,
        normalCount: overall.normalCount,
        attentionCount: overall.attentionCount,
        alertCount: overall.alertCount,
        measuredCount: overall.measuredCount,
        latestDate: latest ? formatIndonesianDate(latest.checkDate) : 'Belum ada cek',
      };
    });
  }, [members, allCheckups]);

  if (memberCheckups.length === 0) {
    return (
      <div className="bg-[#FFFDF8] border border-[#DCE8DC] rounded-2xl p-10 text-center space-y-2">
        <h3 className="font-display text-base font-extrabold text-[#213629]">
          Belum Ada Data Pemeriksaan untuk {selectedMember.name}
        </h3>
        <p className="text-sm text-[#5A7263] max-w-md mx-auto">
          Klik tombol <span className="font-bold text-[#2F6F4E]">Input Cek Baru</span> atau <span className="font-bold text-[#2F6F4E]">Catat Cek</span> di atas untuk memasukkan hasil alat ukur berat badan, tensi darah, gula darah, kolesterol, atau asam urat.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Metric Focus Segmented Bar */}
      <div className="bg-[#FFFDF8] border border-[#DCE8DC] rounded-2xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-[#EDF3EA]">
          <div>
            <h3 className="font-display text-base font-extrabold text-[#213629]">
              Grafik Tren &amp; Kategori Warna ({selectedMember.name})
            </h3>
            <p className="text-xs text-[#5E7666] mt-0.5">
              Grafik garis menampilkan perkembangan angka dari waktu ke waktu; grafik batang berubah warna otomatis mengikuti kategori indikator.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F3EFE4] rounded-xl">
            {METRIC_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFocusMetric(tab.id)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  focusMetric === tab.id
                    ? 'bg-[#3B7A57] text-white shadow-xs'
                    : 'text-[#4F6858] hover:text-[#213629]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Excel-style Dual Charts: Line Trend + Color-Coded Bar Chart */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 pt-5">
          {/* Left: Excel-style Line Chart */}
          <div className="border border-[#E3EBDF] rounded-2xl p-4 bg-[#FBF8F1]/70">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-800">
                Grafik Garis Tren Perkembangan
              </span>
              <span className="text-[11px] text-slate-500 font-mono-tabular">
                {chartSeries.length} titik pemeriksaan
              </span>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {focusMetric === 'bp' ? (
                  <LineChart data={chartSeries} margin={{ top: 10, right: 16, left: -8, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" />
                    <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#475569' }} domain={[40, 'auto']} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div className="bg-white border border-slate-300 rounded-lg p-2.5 shadow-md text-xs space-y-1">
                            <div className="font-bold text-slate-900">{d.dateLabel}</div>
                            <div className="font-mono-tabular">
                              Tensi: <span className="font-semibold">{d.systolic ?? '-'}/{d.diastolic ?? '-'} mmHg</span>
                            </div>
                            {d.heartRate !== null && (
                              <div className="font-mono-tabular">Detak Jantung: {d.heartRate} bpm</div>
                            )}
                            <div className="font-semibold" style={{ color: d.bpColor }}>
                              Kategori: {d.bpStatus}
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <ReferenceLine y={120} stroke="#65A30D" strokeDasharray="4 4" label={{ value: '120', fontSize: 10, fill: '#65A30D' }} />
                    <ReferenceLine y={140} stroke="#EA580C" strokeDasharray="4 4" label={{ value: '140', fontSize: 10, fill: '#EA580C' }} />
                    <Line type="monotone" dataKey="systolic" name="Sistolik (mmHg)" stroke="#0F172A" strokeWidth={2.5} dot={{ r: 4 }} connectNulls />
                    <Line type="monotone" dataKey="diastolic" name="Diastolik (mmHg)" stroke="#2563EB" strokeWidth={2} dot={{ r: 3.5 }} connectNulls />
                    <Line type="monotone" dataKey="heartRate" name="Heart Rate (bpm)" stroke="#DB2777" strokeWidth={1.8} strokeDasharray="5 3" dot={{ r: 3 }} connectNulls />
                  </LineChart>
                ) : focusMetric === 'sugar' ? (
                  <LineChart data={chartSeries} margin={{ top: 10, right: 16, left: -8, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" />
                    <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#475569' }} domain={[40, 'auto']} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div className="bg-white border border-slate-300 rounded-lg p-2.5 shadow-md text-xs space-y-1">
                            <div className="font-bold text-slate-900">{d.dateLabel}</div>
                            <div className="font-mono-tabular">Gula Darah: <span className="font-semibold">{d.bloodSugar ?? '-'} mg/dL</span></div>
                            <div className="font-semibold" style={{ color: d.sugarColor }}>{d.sugarStatus}</div>
                          </div>
                        );
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <ReferenceLine y={70} stroke="#0284C7" strokeDasharray="4 4" />
                    <ReferenceLine y={140} stroke="#F59E0B" strokeDasharray="4 4" />
                    <ReferenceLine y={200} stroke="#DC2626" strokeDasharray="4 4" />
                    <Line type="monotone" dataKey="bloodSugar" name="Gula Darah (mg/dL)" stroke="#0F172A" strokeWidth={2.5} dot={{ r: 4 }} connectNulls />
                  </LineChart>
                ) : focusMetric === 'cholesterol' ? (
                  <LineChart data={chartSeries} margin={{ top: 10, right: 16, left: -8, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" />
                    <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#475569' }} domain={[60, 'auto']} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div className="bg-white border border-slate-300 rounded-lg p-2.5 shadow-md text-xs space-y-1">
                            <div className="font-bold text-slate-900">{d.dateLabel}</div>
                            <div className="font-mono-tabular">Kolesterol: <span className="font-semibold">{d.cholesterol ?? '-'} mg/dL</span></div>
                            <div className="font-semibold" style={{ color: d.cholColor }}>{d.cholStatus}</div>
                          </div>
                        );
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <ReferenceLine y={200} stroke="#EAB308" strokeDasharray="4 4" label={{ value: '200 (Tinggi)', fontSize: 10, fill: '#854D0E' }} />
                    <ReferenceLine y={240} stroke="#DC2626" strokeDasharray="4 4" />
                    <Line type="monotone" dataKey="cholesterol" name="Kolesterol Total (mg/dL)" stroke="#0F172A" strokeWidth={2.5} dot={{ r: 4 }} connectNulls />
                  </LineChart>
                ) : focusMetric === 'uric' ? (
                  <LineChart data={chartSeries} margin={{ top: 10, right: 16, left: -8, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" />
                    <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#475569' }} domain={[0, 'auto']} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div className="bg-white border border-slate-300 rounded-lg p-2.5 shadow-md text-xs space-y-1">
                            <div className="font-bold text-slate-900">{d.dateLabel}</div>
                            <div className="font-mono-tabular">Asam Urat: <span className="font-semibold">{d.uricAcid ?? '-'} mg/dL</span></div>
                            <div className="font-semibold" style={{ color: d.uricColor }}>{d.uricStatus}</div>
                          </div>
                        );
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <ReferenceLine
                      y={selectedMember.gender === 'Perempuan' ? 6.0 : 7.2}
                      stroke="#EAB308"
                      strokeDasharray="4 4"
                      label={{
                        value: selectedMember.gender === 'Perempuan' ? '6.0' : '7.2',
                        fontSize: 10,
                        fill: '#854D0E',
                      }}
                    />
                    <Line type="monotone" dataKey="uricAcid" name="Asam Urat (mg/dL)" stroke="#0F172A" strokeWidth={2.5} dot={{ r: 4 }} connectNulls />
                  </LineChart>
                ) : (
                  <LineChart data={chartSeries} margin={{ top: 10, right: 16, left: -8, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" />
                    <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#475569' }} domain={['auto', 'auto']} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div className="bg-white border border-slate-300 rounded-lg p-2.5 shadow-md text-xs space-y-1">
                            <div className="font-bold text-slate-900">{d.dateLabel}</div>
                            <div className="font-mono-tabular">Berat Badan: <span className="font-semibold">{d.weightKg ?? '-'} kg</span></div>
                            <div className="font-mono-tabular">BMI: <span className="font-semibold">{d.bmi ?? '-'}</span></div>
                            <div className="font-semibold" style={{ color: d.bmiColor }}>{d.bmiStatus}</div>
                          </div>
                        );
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Line type="monotone" dataKey="weightKg" name="Berat Badan (kg)" stroke="#0F172A" strokeWidth={2.5} dot={{ r: 4 }} connectNulls />
                    <Line type="monotone" dataKey="bmi" name="Indeks BMI" stroke="#0284C7" strokeWidth={2} dot={{ r: 3.5 }} connectNulls />
                  </LineChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>

          {/* Right: Color-Coded Category Bar Chart */}
          <div className="border border-[#E3EBDF] rounded-2xl p-4 bg-[#FBF8F1]/70">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-[#213629]">
                Grafik Batang Berkode Warna Kategori Indikator
              </span>
              <span className="text-[11px] text-[#5E7666]">
                Warna berubah otomatis per hasil cek
              </span>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {focusMetric === 'bp' ? (
                  <BarChart data={chartSeries} margin={{ top: 10, right: 16, left: -8, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#DCE8DC" />
                    <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: '#4F6858' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#4F6858' }} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div className="bg-[#FFFDF8] border border-[#CBE0CC] rounded-xl p-2.5 shadow-md text-xs space-y-1">
                            <div className="font-bold text-[#213629]">{d.dateLabel}</div>
                            <div className="font-mono-tabular">Tensi: {d.systolic ?? '-'}/{d.diastolic ?? '-'} mmHg</div>
                            <div className="font-semibold" style={{ color: d.bpColor }}>{d.bpStatus}</div>
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="systolic" name="Sistolik (Warna = Kategori Tensi)" radius={[6, 6, 0, 0]}>
                      {chartSeries.map((entry) => (
                        <Cell key={entry.id} fill={entry.bpColor} />
                      ))}
                    </Bar>
                  </BarChart>
                ) : focusMetric === 'sugar' ? (
                  <BarChart data={chartSeries} margin={{ top: 10, right: 16, left: -8, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#DCE8DC" />
                    <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: '#4F6858' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#4F6858' }} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div className="bg-[#FFFDF8] border border-[#CBE0CC] rounded-xl p-2.5 shadow-md text-xs space-y-1">
                            <div className="font-bold text-[#213629]">{d.dateLabel}</div>
                            <div className="font-mono-tabular">Gula Darah: {d.bloodSugar ?? '-'} mg/dL</div>
                            <div className="font-semibold" style={{ color: d.sugarColor }}>{d.sugarStatus}</div>
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="bloodSugar" name="Gula Darah (mg/dL)" radius={[6, 6, 0, 0]}>
                      {chartSeries.map((entry) => (
                        <Cell key={entry.id} fill={entry.sugarColor} />
                      ))}
                    </Bar>
                  </BarChart>
                ) : focusMetric === 'cholesterol' ? (
                  <BarChart data={chartSeries} margin={{ top: 10, right: 16, left: -8, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#DCE8DC" />
                    <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: '#4F6858' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#4F6858' }} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div className="bg-[#FFFDF8] border border-[#CBE0CC] rounded-xl p-2.5 shadow-md text-xs space-y-1">
                            <div className="font-bold text-[#213629]">{d.dateLabel}</div>
                            <div className="font-mono-tabular">Kolesterol: {d.cholesterol ?? '-'} mg/dL</div>
                            <div className="font-semibold" style={{ color: d.cholColor }}>{d.cholStatus}</div>
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="cholesterol" name="Kolesterol Total (mg/dL)" radius={[6, 6, 0, 0]}>
                      {chartSeries.map((entry) => (
                        <Cell key={entry.id} fill={entry.cholColor} />
                      ))}
                    </Bar>
                  </BarChart>
                ) : focusMetric === 'uric' ? (
                  <BarChart data={chartSeries} margin={{ top: 10, right: 16, left: -8, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#DCE8DC" />
                    <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: '#4F6858' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#4F6858' }} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div className="bg-[#FFFDF8] border border-[#CBE0CC] rounded-xl p-2.5 shadow-md text-xs space-y-1">
                            <div className="font-bold text-[#213629]">{d.dateLabel}</div>
                            <div className="font-mono-tabular">Asam Urat: {d.uricAcid ?? '-'} mg/dL</div>
                            <div className="font-semibold" style={{ color: d.uricColor }}>{d.uricStatus}</div>
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="uricAcid" name="Asam Urat (mg/dL)" radius={[6, 6, 0, 0]}>
                      {chartSeries.map((entry) => (
                        <Cell key={entry.id} fill={entry.uricColor} />
                      ))}
                    </Bar>
                  </BarChart>
                ) : (
                  <BarChart data={chartSeries} margin={{ top: 10, right: 16, left: -8, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#DCE8DC" />
                    <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: '#4F6858' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#4F6858' }} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div className="bg-[#FFFDF8] border border-[#CBE0CC] rounded-xl p-2.5 shadow-md text-xs space-y-1">
                            <div className="font-bold text-[#213629]">{d.dateLabel}</div>
                            <div className="font-mono-tabular">Berat: {d.weightKg ?? '-'} kg (BMI {d.bmi ?? '-'})</div>
                            <div className="font-semibold" style={{ color: d.bmiColor }}>{d.bmiStatus}</div>
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="weightKg" name="Berat Badan (kg)" radius={[6, 6, 0, 0]}>
                      {chartSeries.map((entry) => (
                        <Cell key={entry.id} fill={entry.bmiColor} />
                      ))}
                    </Bar>
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Pie Charts Section: Selected Member 5-Metric Breakdown + All Family Members Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie 1: Selected Member 5-Parameter Status */}
        <div className="bg-[#FFFDF8] border border-[#DCE8DC] rounded-2xl p-5">
          <h3 className="font-display text-base font-extrabold text-[#213629]">
            Grafik Lingkaran Status Kesehatan ({selectedMember.name})
          </h3>
          <p className="text-xs text-[#5E7666] mt-0.5 mb-4">
            Ringkasan kategori 5 indikator dari pemeriksaan terakhir ({formatIndonesianDate(memberCheckups[memberCheckups.length - 1].checkDate)}).
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={memberPieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {memberPieData.map((item) => (
                      <Cell key={item.name} fill={item.color} stroke="#FFFFFF" strokeWidth={2} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const item = payload[0].payload;
                      return (
                        <div className="bg-white border border-slate-300 rounded-lg p-2.5 shadow-md text-xs">
                          <div className="font-bold text-slate-900">{item.name}</div>
                          <div className="font-mono-tabular text-slate-700">{item.detail}</div>
                          <div className="font-semibold mt-0.5" style={{ color: item.color }}>{item.status}</div>
                        </div>
                      );
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2">
              {memberPieData.map((item) => (
                <div
                  key={item.name}
                  className="flex items-start justify-between gap-2 text-xs border-b border-slate-100 pb-1.5"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3 h-3 rounded-sm shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-800 truncate">{item.name}</div>
                      <div className="text-[11px] text-slate-500 font-mono-tabular">{item.detail}</div>
                    </div>
                  </div>
                  <span
                    className="text-[11px] font-semibold shrink-0 text-right"
                    style={{ color: item.color }}
                  >
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Pie 2: Family Members Comparison */}
        <div className="bg-[#FFFDF8] border border-[#DCE8DC] rounded-2xl p-5">
          <h3 className="font-display text-base font-extrabold text-[#213629]">
            Grafik Lingkaran Perbandingan Kondisi Anggota Keluarga
          </h3>
          <p className="text-xs text-[#5E7666] mt-0.5 mb-4">
            Membandingkan skor keseimbangan indikator terkini seluruh anggota keluarga ({members.length} anggota tersimpan).
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={familyComparisonData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={82}
                    paddingAngle={2}
                  >
                    {familyComparisonData.map((item) => (
                      <Cell key={item.memberId} fill={item.color} stroke="#FFFFFF" strokeWidth={2} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const item = payload[0].payload;
                      return (
                        <div className="bg-white border border-slate-300 rounded-lg p-2.5 shadow-md text-xs space-y-1">
                          <div className="font-bold text-slate-900">{item.name} ({item.relation})</div>
                          <div>Cek Terakhir: {item.latestDate}</div>
                          <div className="font-mono-tabular">Skor Sehat: {item.healthScore}/100</div>
                          <div className="font-semibold" style={{ color: item.color }}>{item.categoryLabel}</div>
                        </div>
                      );
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {familyComparisonData.map((item) => (
                <div
                  key={item.memberId}
                  className="flex items-start justify-between gap-2 text-xs border-b border-slate-100 pb-1.5"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3 h-3 rounded-sm shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-800 truncate">{item.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {item.relation} · {item.latestDate}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-tabular font-bold text-slate-900">
                      {item.measuredCount > 0 ? `${item.healthScore}%` : '-'}
                    </div>
                    <div className="text-[11px] font-semibold" style={{ color: item.color }}>
                      {item.categoryLabel}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
