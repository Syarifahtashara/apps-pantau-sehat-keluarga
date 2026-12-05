import React from 'react';
import { evaluateBmi } from '../utils/healthEvaluators';
import type { FamilyMember } from '../types/health';

interface IndicatorGuideProps {
  selectedMember?: FamilyMember;
  latestWeight?: number;
}

export const IndicatorGuide: React.FC<IndicatorGuideProps> = ({
  selectedMember,
  latestWeight,
}) => {
  const bmiPreview = selectedMember
    ? evaluateBmi(
        latestWeight,
        selectedMember.heightCm,
        selectedMember.gender,
        selectedMember.age
      )
    : null;

  return (
    <div className="space-y-8">
      <div className="border-b border-[#DDE8DC] pb-4">
        <h2 className="font-display text-xl font-extrabold text-[#213629]">
          Panduan Indikator Warna &amp; Kategori Medis
        </h2>
        <p className="text-sm text-[#587060] mt-1">
          Acuan kategori warna yang digunakan pada grafik batang, grafik lingkaran, dan log tabel harian agar mudah memantau perubahan kondisi kesehatan.
        </p>
      </div>

      {/* 3 Attached Reference Images + Blood Sugar Structured Card */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Blood Pressure Card */}
        <div className="bg-[#FFFDF8] border border-[#DCE8DC] rounded-2xl p-5 flex flex-col">
          <div className="mb-3">
            <h3 className="font-display text-base font-extrabold text-[#213629]">
              1. Kategori Tekanan Darah (AHA)
            </h3>
            <p className="text-xs text-[#5E7666] mt-0.5">
              Ditambah kategori Darah Rendah (Hipotensi: Sistolik &lt; 90 atau Diastolik &lt; 60 mmHg) berwarna biru langit.
            </p>
          </div>
          <div className="rounded-xl overflow-hidden border border-[#E4EDE2] bg-[#FBF8F1] flex-1 flex items-center justify-center p-2">
            <img
              src="/assets/aistudio/Kategori_Tekanan_darah_8ffe1402.jpg"
              alt="Kategori Tekanan Darah American Heart Association"
              referrerPolicy="no-referrer"
              className="w-full h-auto max-h-72 object-contain rounded"
            />
          </div>
          <div className="mt-3 grid grid-cols-3 sm:grid-cols-6 gap-1.5 text-[11px] font-medium text-center">
            <div className="rounded px-1.5 py-1 bg-sky-100 text-sky-800">Darah Rendah</div>
            <div className="rounded px-1.5 py-1 bg-lime-100 text-lime-800">Normal</div>
            <div className="rounded px-1.5 py-1 bg-yellow-100 text-yellow-800">Meningkat</div>
            <div className="rounded px-1.5 py-1 bg-amber-100 text-amber-800">HT Tahap 1</div>
            <div className="rounded px-1.5 py-1 bg-orange-100 text-orange-800">HT Tahap 2</div>
            <div className="rounded px-1.5 py-1 bg-red-100 text-red-800">Krisis HT</div>
          </div>
        </div>

        {/* 2. Blood Sugar Indicator (Clinical Table) */}
        <div className="bg-[#FFFDF8] border border-[#DCE8DC] rounded-2xl p-5 flex flex-col">
          <div className="mb-3">
            <h3 className="font-display text-base font-extrabold text-[#213629]">
              2. Indikator Gula Darah (mg/dL)
            </h3>
            <p className="text-xs text-[#5E7666] mt-0.5">
              Mengikuti standar gula darah sewaktu, puasa (8 jam), dan 2 jam setelah makan.
            </p>
          </div>
          <div className="border border-[#DCE8DC] rounded-xl overflow-hidden flex-1">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-[#3B7A57] text-white">
                  <th className="py-2.5 px-3 font-semibold">Kategori &amp; Warna</th>
                  <th className="py-2.5 px-3 font-semibold">Puasa</th>
                  <th className="py-2.5 px-3 font-semibold">Sewaktu / 2 Jam PP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EBE1] font-mono-tabular">
                <tr className="bg-sky-50 text-sky-900">
                  <td className="py-3 px-3 font-sans font-semibold flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm bg-sky-600 shrink-0" />
                    Gula Darah Rendah
                  </td>
                  <td className="py-3 px-3">&lt; 70</td>
                  <td className="py-3 px-3">&lt; 70</td>
                </tr>
                <tr className="bg-emerald-50 text-emerald-900">
                  <td className="py-3 px-3 font-sans font-semibold flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm bg-emerald-600 shrink-0" />
                    Normal
                  </td>
                  <td className="py-3 px-3">70 – 99</td>
                  <td className="py-3 px-3">70 – 139</td>
                </tr>
                <tr className="bg-amber-50 text-amber-900">
                  <td className="py-3 px-3 font-sans font-semibold flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm bg-amber-500 shrink-0" />
                    Waspada (Pra-Diabetes)
                  </td>
                  <td className="py-3 px-3">100 – 125</td>
                  <td className="py-3 px-3">140 – 199</td>
                </tr>
                <tr className="bg-red-50 text-red-900">
                  <td className="py-3 px-3 font-sans font-semibold flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm bg-red-600 shrink-0" />
                    Sangat Tinggi (Diabetes)
                  </td>
                  <td className="py-3 px-3">≥ 126</td>
                  <td className="py-3 px-3">≥ 200</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-[#5E7666] mt-3">
            Catatan: Nilai di bawah 70 mg/dL (hipoglikemia) perlu segera ditangani dengan asupan manis terukur.
          </p>
        </div>

        {/* 3. Total Cholesterol Card */}
        <div className="bg-[#FFFDF8] border border-[#DCE8DC] rounded-2xl p-5 flex flex-col">
          <div className="mb-3">
            <h3 className="font-display text-base font-extrabold text-[#213629]">
              3. Indikator Kolesterol Total (mg/dL)
            </h3>
            <p className="text-xs text-[#5E7666] mt-0.5">
              Kartu referensi alat cek: Biru untuk Normal (77–185 / &lt; 200), Kuning Emas untuk Tinggi (≥ 200), Merah untuk Sangat Tinggi (≥ 240).
            </p>
          </div>
          <div className="rounded-xl overflow-hidden border border-[#E4EDE2] bg-[#FBF8F1] flex-1 flex items-center justify-center p-2">
            <img
              src="/assets/aistudio/colestrol_indicator_d7595468.jpg"
              alt="Total Cholesterol Indicator Card"
              referrerPolicy="no-referrer"
              className="w-full h-auto max-h-72 object-contain rounded"
            />
          </div>
          <div className="mt-3 grid grid-cols-4 gap-1.5 text-[11px] font-medium text-center">
            <div className="rounded px-1.5 py-1 bg-sky-100 text-sky-800">Rendah (&lt;100)</div>
            <div className="rounded px-1.5 py-1 bg-sky-200 text-sky-900">Normal (&lt;200)</div>
            <div className="rounded px-1.5 py-1 bg-yellow-100 text-yellow-800">Tinggi (200–239)</div>
            <div className="rounded px-1.5 py-1 bg-red-100 text-red-800">Sangat Tinggi (≥240)</div>
          </div>
        </div>

        {/* 4. Uric Acid Card */}
        <div className="bg-[#FFFDF8] border border-[#DCE8DC] rounded-2xl p-5 flex flex-col">
          <div className="mb-3">
            <h3 className="font-display text-base font-extrabold text-[#213629]">
              4. Indikator Asam Urat (mg/dL)
            </h3>
            <p className="text-xs text-[#5E7666] mt-0.5">
              Mengikuti kartu indikator (Biru Normal 2.9–7.2, Kuning Tinggi) dengan penyesuaian batas normal klinis wanita (≤ 6.0) dan pria (≤ 7.2).
            </p>
          </div>
          <div className="rounded-xl overflow-hidden border border-[#E4EDE2] bg-[#FBF8F1] flex-1 flex items-center justify-center p-2">
            <img
              src="/assets/aistudio/Uric_acid_indicator_5bcc7fb7.jpg"
              alt="Uric Acid Indicator Card"
              referrerPolicy="no-referrer"
              className="w-full h-auto max-h-72 object-contain rounded"
            />
          </div>
          <div className="mt-3 grid grid-cols-4 gap-1.5 text-[11px] font-medium text-center">
            <div className="rounded px-1.5 py-1 bg-sky-100 text-sky-800">Rendah</div>
            <div className="rounded px-1.5 py-1 bg-sky-200 text-sky-900">Normal (Biru)</div>
            <div className="rounded px-1.5 py-1 bg-yellow-100 text-yellow-800">Tinggi (Kuning)</div>
            <div className="rounded px-1.5 py-1 bg-red-100 text-red-800">Sangat Tinggi (≥8.6)</div>
          </div>
        </div>
      </div>

      {/* 5. BMI Guide adjusted by Age & Gender */}
      <div className="bg-[#FFFDF8] border border-[#DCE8DC] rounded-2xl p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              5. Panduan Berat Badan &amp; BMI Ideal (Disesuaikan Jenis Kelamin &amp; Usia)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Rentang BMI sehat berbeda antara dewasa (&lt; 65 tahun) dan lansia (≥ 65 tahun) untuk menjaga massa otot dan mencegah kerentanan.
            </p>
          </div>
          {selectedMember && bmiPreview && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-xs">
              <div className="font-semibold text-slate-900">
                Target Ideal {selectedMember.name} ({selectedMember.gender}, {selectedMember.age} thn · {selectedMember.heightCm} cm)
              </div>
              <div className="text-slate-600 mt-0.5 font-mono-tabular">
                Rentang sehat: <span className="font-semibold text-slate-900">{bmiPreview.idealWeightMin}–{bmiPreview.idealWeightMax} kg</span> · Target ideal: <span className="font-semibold text-emerald-700">{bmiPreview.idealWeightTarget} kg</span>
              </div>
            </div>
          )}
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                <th className="py-2.5 px-3 font-semibold">Kategori Berat Badan</th>
                <th className="py-2.5 px-3 font-semibold">Dewasa (&lt; 65 Tahun)</th>
                <th className="py-2.5 px-3 font-semibold">Lansia (≥ 65 Tahun)</th>
                <th className="py-2.5 px-3 font-semibold">Keterangan Warna Grafik</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr>
                <td className="py-2.5 px-3 font-semibold text-sky-800">Berat Badan Rendah</td>
                <td className="py-2.5 px-3 font-mono-tabular">BMI &lt; 18.5</td>
                <td className="py-2.5 px-3 font-mono-tabular">BMI &lt; 20.0</td>
                <td className="py-2.5 px-3">Biru Langit (Risiko kurang gizi / massa otot rendah)</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-emerald-800">Berat Badan Normal</td>
                <td className="py-2.5 px-3 font-mono-tabular">BMI 18.5 – 24.9</td>
                <td className="py-2.5 px-3 font-mono-tabular">BMI 20.0 – 26.9</td>
                <td className="py-2.5 px-3">Hijau (Ideal: Pria ~22.0 / Wanita ~21.0; Lansia ~23.0–23.5)</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-amber-800">Berat Badan Di Atas Normal</td>
                <td className="py-2.5 px-3 font-mono-tabular">BMI 25.0 – 29.9</td>
                <td className="py-2.5 px-3 font-mono-tabular">BMI 27.0 – 29.9</td>
                <td className="py-2.5 px-3">Kuning / Oranye (Waspada metabolik)</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-red-800">Obesitas</td>
                <td className="py-2.5 px-3 font-mono-tabular">BMI ≥ 30.0</td>
                <td className="py-2.5 px-3 font-mono-tabular">BMI ≥ 30.0</td>
                <td className="py-2.5 px-3">Merah (Perlu program penurunan berat badan aman)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
