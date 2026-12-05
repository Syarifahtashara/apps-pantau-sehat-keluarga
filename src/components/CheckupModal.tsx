import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { X } from 'lucide-react';
import type { BloodSugarMode, FamilyMember, HealthCheckup } from '../types/health';
import {
  evaluateBloodPressure,
  evaluateBloodSugar,
  evaluateBmi,
  evaluateCholesterol,
  evaluateUricAcid,
} from '../utils/healthEvaluators';

interface CheckupModalProps {
  isOpen: boolean;
  members: FamilyMember[];
  defaultMemberId: string;
  onClose: () => void;
  onSave: (
    data: Omit<HealthCheckup, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
}

export const CheckupModal: React.FC<CheckupModalProps> = ({
  isOpen,
  members,
  defaultMemberId,
  onClose,
  onSave,
}) => {
  const todayIso = new Date().toISOString().slice(0, 10);

  const [memberId, setMemberId] = useState(defaultMemberId);
  const [checkDate, setCheckDate] = useState(todayIso);
  const [weightKg, setWeightKg] = useState('');
  const [systolic, setSystolic] = useState('');
  const [diastolic, setDiastolic] = useState('');
  const [heartRate, setHeartRate] = useState('');
  const [bloodSugar, setBloodSugar] = useState('');
  const [bloodSugarMode, setBloodSugarMode] = useState<BloodSugarMode>('sewaktu');
  const [cholesterol, setCholesterol] = useState('');
  const [uricAcid, setUricAcid] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setMemberId(defaultMemberId || members[0]?.id || '');
    setCheckDate(new Date().toISOString().slice(0, 10));
    setWeightKg('');
    setSystolic('');
    setDiastolic('');
    setHeartRate('');
    setBloodSugar('');
    setBloodSugarMode('sewaktu');
    setCholesterol('');
    setUricAcid('');
    setNotes('');
    setError(null);
  }, [isOpen, defaultMemberId, members]);

  if (!isOpen) return null;

  const activeMember = members.find((m) => m.id === memberId) || members[0];

  const parseOpt = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return undefined;
    const n = Number(trimmed);
    return Number.isNaN(n) ? undefined : n;
  };

  const wNum = parseOpt(weightKg);
  const sysNum = parseOpt(systolic);
  const diaNum = parseOpt(diastolic);
  const hrNum = parseOpt(heartRate);
  const sugarNum = parseOpt(bloodSugar);
  const cholNum = parseOpt(cholesterol);
  const uricNum = parseOpt(uricAcid);

  const bmiPreview = activeMember
    ? evaluateBmi(wNum, activeMember.heightCm, activeMember.gender, activeMember.age)
    : null;
  const bpPreview = evaluateBloodPressure(sysNum, diaNum);
  const sugarPreview = evaluateBloodSugar(sugarNum, bloodSugarMode);
  const cholPreview = evaluateCholesterol(cholNum);
  const uricPreview = activeMember
    ? evaluateUricAcid(uricNum, activeMember.gender)
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!memberId) {
      setError('Pilih anggota keluarga terlebih dahulu.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(checkDate)) {
      setError('Tanggal pemeriksaan tidak valid.');
      return;
    }
    if (
      wNum === undefined &&
      sysNum === undefined &&
      diaNum === undefined &&
      sugarNum === undefined &&
      cholNum === undefined &&
      uricNum === undefined
    ) {
      setError('Masukkan minimal satu angka hasil pengecekan kesehatan.');
      return;
    }
    if ((sysNum !== undefined && diaNum === undefined) || (sysNum === undefined && diaNum !== undefined)) {
      setError('Untuk tekanan darah, masukkan angka Sistolik dan Diastolik secara lengkap.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        memberId,
        checkDate,
        weightKg: wNum,
        systolic: sysNum,
        diastolic: diaNum,
        heartRate: hrNum,
        bloodSugar: sugarNum,
        bloodSugarMode: sugarNum !== undefined ? bloodSugarMode : undefined,
        cholesterol: cholNum,
        uricAcid: uricNum,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan catatan pemeriksaan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.16 }}
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="bg-[#FFFDF8] border border-[#DCE8DC] rounded-3xl w-full max-w-2xl shadow-xl my-8"
      >
        <div className="px-6 py-4 border-b border-[#E6EEE4] flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#213629]">
              Catat Hasil Cek Kesehatan
            </h2>
            <p className="text-xs text-[#5E7666] mt-0.5">
              Masukkan hasil dari alat cek Anda. Anda bisa mengisi semua parameter atau sebagian saja sesuai pemeriksaan hari ini.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#6D8575] hover:text-[#213629] rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          {/* Member & Date/Month/Year */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Anggota Keluarga *
              </label>
              <select
                value={memberId}
                onChange={(e) => setMemberId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/15"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.gender}, {m.age} thn)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tanggal, Bulan &amp; Tahun Pengecekan *
              </label>
              <input
                type="date"
                required
                value={checkDate}
                onChange={(e) => setCheckDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15"
              />
            </div>
          </div>

          {/* 1. Weight & BMI */}
          <div className="p-4 border border-slate-200 rounded-lg space-y-2 bg-slate-50/50">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-800">
                1. Berat Badan (kg) &amp; Kalkulasi BMI Otomatis
              </label>
              {bmiPreview && bmiPreview.bmi !== null && (
                <span
                  className="text-xs font-semibold px-2 py-0.5 rounded"
                  style={{ backgroundColor: bmiPreview.bgColor, color: bmiPreview.textColor }}
                >
                  BMI {bmiPreview.bmi} · {bmiPreview.label}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <input
                type="number"
                min={10}
                max={350}
                step="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="Contoh: 62.5"
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15"
              />
              {activeMember && bmiPreview && (
                <div className="text-xs text-slate-600">
                  Tinggi: <span className="font-mono-tabular font-semibold">{activeMember.heightCm} cm</span> · Berat ideal ({activeMember.gender}, {activeMember.age} thn):{' '}
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    {bmiPreview.idealWeightMin}–{bmiPreview.idealWeightMax} kg
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* 2. Blood Pressure & Heart Rate */}
          <div className="p-4 border border-slate-200 rounded-lg space-y-2 bg-slate-50/50">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-800">
                2. Tekanan Darah (mmHg) &amp; Heart Rate (Opsional)
              </label>
              {bpPreview.level !== 'none' && (
                <span
                  className="text-xs font-semibold px-2 py-0.5 rounded"
                  style={{ backgroundColor: bpPreview.bgColor, color: bpPreview.textColor }}
                >
                  {bpPreview.label}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <span className="block text-[11px] text-slate-500 mb-1">Sistolik (Atas)</span>
                <input
                  type="number"
                  min={40}
                  max={300}
                  value={systolic}
                  onChange={(e) => setSystolic(e.target.value)}
                  placeholder="120"
                  className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <span className="block text-[11px] text-slate-500 mb-1">Diastolik (Bawah)</span>
                <input
                  type="number"
                  min={20}
                  max={200}
                  value={diastolic}
                  onChange={(e) => setDiastolic(e.target.value)}
                  placeholder="80"
                  className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <span className="block text-[11px] text-slate-500 mb-1">Heart Rate / Nadi (Opsional)</span>
                <input
                  type="number"
                  min={25}
                  max={250}
                  value={heartRate}
                  onChange={(e) => setHeartRate(e.target.value)}
                  placeholder="75 bpm"
                  className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* 3. Blood Sugar */}
          <div className="p-4 border border-slate-200 rounded-lg space-y-2 bg-slate-50/50">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-800">
                3. Gula Darah (mg/dL)
              </label>
              {sugarPreview.level !== 'none' && (
                <span
                  className="text-xs font-semibold px-2 py-0.5 rounded"
                  style={{ backgroundColor: sugarPreview.bgColor, color: sugarPreview.textColor }}
                >
                  {sugarPreview.label}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="number"
                min={20}
                max={900}
                value={bloodSugar}
                onChange={(e) => setBloodSugar(e.target.value)}
                placeholder="Contoh: 115"
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg"
              />
              <select
                value={bloodSugarMode}
                onChange={(e) => setBloodSugarMode(e.target.value as BloodSugarMode)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              >
                <option value="sewaktu">Gula Darah Sewaktu (GDS)</option>
                <option value="puasa">Gula Darah Puasa (GDP 8 Jam)</option>
                <option value="2jam_pp">2 Jam Setelah Makan (2J PP)</option>
              </select>
            </div>
          </div>

          {/* 4. Cholesterol & 5. Uric Acid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 border border-slate-200 rounded-lg space-y-2 bg-slate-50/50">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-800">
                  4. Kolesterol Total (mg/dL)
                </label>
                {cholPreview.level !== 'none' && (
                  <span
                    className="text-[11px] font-semibold px-2 py-0.5 rounded"
                    style={{ backgroundColor: cholPreview.bgColor, color: cholPreview.textColor }}
                  >
                    {cholPreview.shortLabel}
                  </span>
                )}
              </div>
              <input
                type="number"
                min={30}
                max={1000}
                step="0.1"
                value={cholesterol}
                onChange={(e) => setCholesterol(e.target.value)}
                placeholder="Contoh: 185"
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg"
              />
            </div>

            <div className="p-4 border border-slate-200 rounded-lg space-y-2 bg-slate-50/50">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-800">
                  5. Asam Urat (mg/dL)
                </label>
                {uricPreview && uricPreview.level !== 'none' && (
                  <span
                    className="text-[11px] font-semibold px-2 py-0.5 rounded"
                    style={{ backgroundColor: uricPreview.bgColor, color: uricPreview.textColor }}
                  >
                    {uricPreview.shortLabel}
                  </span>
                )}
              </div>
              <input
                type="number"
                min={0.5}
                max={30}
                step="0.1"
                value={uricAcid}
                onChange={(e) => setUricAcid(e.target.value)}
                placeholder="Contoh: 5.8"
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Catatan Kondisi / Keluhan Hari Ini (Opsional)
            </label>
            <input
              type="text"
              maxLength={300}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Cek pagi hari sebelum sarapan, terasa sedikit pusing..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-bold text-white bg-[#3B7A57] rounded-xl hover:bg-[#316849] disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Menyimpan ke Cloud...' : 'Simpan Hasil Cek Kesehatan'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};
