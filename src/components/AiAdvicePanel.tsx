import React, { useState } from 'react';
import { RefreshCw, CheckCircle2, Ban, Activity, AlertCircle } from 'lucide-react';
import type { FamilyMember, HealthAdvice, HealthCheckup } from '../types/health';
import { evaluateCheckupAll, formatIndonesianDate } from '../utils/healthEvaluators';

interface AiAdvicePanelProps {
  member: FamilyMember;
  memberCheckups: HealthCheckup[];
  savedAdvice?: HealthAdvice;
  onSaveAdvice: (
    memberId: string,
    advice: Omit<HealthAdvice, 'id' | 'ownerId' | 'memberId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
}

export const AiAdvicePanel: React.FC<AiAdvicePanelProps> = ({
  member,
  memberCheckups,
  savedAdvice,
  onSaveAdvice,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const latestCheckup = memberCheckups.length > 0 ? memberCheckups[memberCheckups.length - 1] : undefined;

  const generatePersonalizedAdvice = async () => {
    setLoading(true);
    setError(null);
    try {
      const evaluations = latestCheckup ? evaluateCheckupAll(member, latestCheckup) : null;
      const recentSlice = memberCheckups.slice(-5);
      const trendLines = recentSlice.map((c) => {
        const parts: string[] = [c.checkDate];
        if (c.weightKg !== undefined) parts.push(`BB ${c.weightKg}kg`);
        if (c.systolic !== undefined && c.diastolic !== undefined) parts.push(`TD ${c.systolic}/${c.diastolic}`);
        if (c.bloodSugar !== undefined) parts.push(`Gula ${c.bloodSugar}`);
        if (c.cholesterol !== undefined) parts.push(`Kol ${c.cholesterol}`);
        if (c.uricAcid !== undefined) parts.push(`AU ${c.uricAcid}`);
        return parts.join(', ');
      });

      const response = await fetch('/api/ai-advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          member,
          latestCheckup,
          recentTrendSummary: trendLines.join(' | '),
          evaluations,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Gagal mendapatkan saran AI.');
      }

      await onSaveAdvice(member.id, {
        summary: data.summary,
        foodsToEat: data.foodsToEat,
        foodsToAvoid: data.foodsToAvoid,
        exercisePlan: data.exercisePlan,
        warnings: data.warnings,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat menganalisis data.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFDF8] border border-[#DCE8DC] rounded-2xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-extrabold text-[#213629]">
            Saran Diet Makanan &amp; Olahraga Personal ({member.name})
          </h2>
          <p className="text-xs text-[#587060] mt-1">
            Analisis disesuaikan dengan usia ({member.age} thn), jenis kelamin ({member.gender}), riwayat penyakit ({member.medicalHistory.length ? member.medicalHistory.join(', ') : 'tidak ada'}), dan hasil cek terbaru{latestCheckup ? ` (${formatIndonesianDate(latestCheckup.checkDate)})` : ''}.
          </p>
        </div>

        <button
          type="button"
          onClick={generatePersonalizedAdvice}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold bg-[#3B7A57] text-white rounded-xl hover:bg-[#316849] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          {loading
            ? 'Menganalisis Data...'
            : savedAdvice
              ? 'Perbarui Saran AI'
              : 'Buat Saran Diet & Olahraga'}
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-800 font-medium">
          {error}
        </div>
      )}

      {!savedAdvice && !loading && (
        <div className="bg-[#FFFDF8] border border-[#DCE8DC] rounded-2xl p-10 text-center">
          <h3 className="font-display text-base font-extrabold text-[#213629]">
            Belum Ada Panduan Diet &amp; Olahraga Tersimpan
          </h3>
          <p className="text-xs text-[#5E7666] mt-1.5 max-w-lg mx-auto">
            Klik tombol Buat Saran Diet &amp; Olahraga di atas untuk menyusun menu makanan yang dianjurkan, makanan yang wajib dihindari, serta jadwal olahraga aman bagi {member.name}.
          </p>
        </div>
      )}

      {savedAdvice && (
        <div className="space-y-6">
          {/* Summary */}
          <div className="bg-[#EAF5EC] border border-[#CBE4CE] rounded-2xl p-5">
            <h3 className="font-display text-sm font-extrabold text-[#213629] mb-2">
              Ringkasan Evaluasi Kondisi
            </h3>
            <p className="text-sm text-[#2F4E3C] leading-relaxed">
              {savedAdvice.summary}
            </p>
          </div>

          {/* Diet Allowed vs Avoid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[#FFFDF8] border border-[#DCE8DC] rounded-2xl p-5">
              <div className="flex items-center gap-2 text-emerald-700 mb-3 pb-2.5 border-b border-slate-100">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900">
                  Makanan &amp; Minuman yang Dianjurkan
                </h3>
              </div>
              <ul className="space-y-2.5">
                {savedAdvice.foodsToEat.map((item, idx) => (
                  <li key={idx} className="text-xs text-slate-700 leading-relaxed flex items-start gap-2">
                    <span className="font-mono-tabular font-bold text-emerald-700 shrink-0">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#FFFDF8] border border-[#DCE8DC] rounded-2xl p-5">
              <div className="flex items-center gap-2 text-red-700 mb-3 pb-2.5 border-b border-[#EDF3EA]">
                <Ban className="w-4 h-4 shrink-0" />
                <h3 className="font-display text-sm font-extrabold text-[#213629]">
                  Makanan &amp; Minuman yang Dihindari / Dibatasi
                </h3>
              </div>
              <ul className="space-y-2.5">
                {savedAdvice.foodsToAvoid.map((item, idx) => (
                  <li key={idx} className="text-xs text-[#374F40] leading-relaxed flex items-start gap-2">
                    <span className="font-mono-tabular font-bold text-red-700 shrink-0">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Exercise Plan & Medical Warnings */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[#FFFDF8] border border-[#DCE8DC] rounded-2xl p-5">
              <div className="flex items-center gap-2 text-[#2F6F4E] mb-3 pb-2.5 border-b border-[#EDF3EA]">
                <Activity className="w-4 h-4 shrink-0" />
                <h3 className="font-display text-sm font-extrabold text-[#213629]">
                  Rekomendasi Olahraga Aman
                </h3>
              </div>
              <ul className="space-y-2.5">
                {savedAdvice.exercisePlan.map((item, idx) => (
                  <li key={idx} className="text-xs text-[#374F40] leading-relaxed flex items-start gap-2">
                    <span className="font-mono-tabular font-bold text-[#2F6F4E] shrink-0">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#FFFDF8] border border-[#DCE8DC] rounded-2xl p-5">
              <div className="flex items-center gap-2 text-amber-700 mb-3 pb-2.5 border-b border-[#EDF3EA]">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <h3 className="font-display text-sm font-extrabold text-[#213629]">
                  Perhatian &amp; Kapan Konsultasi ke Dokter
                </h3>
              </div>
              <ul className="space-y-2.5">
                {savedAdvice.warnings.map((item, idx) => (
                  <li key={idx} className="text-xs text-slate-700 leading-relaxed flex items-start gap-2">
                    <span className="font-mono-tabular font-bold text-amber-700 shrink-0">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
