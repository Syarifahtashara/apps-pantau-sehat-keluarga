import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { X, Plus } from 'lucide-react';
import type { FamilyMember, Gender } from '../types/health';
import { PRESET_MEDICAL_CONDITIONS } from '../utils/healthEvaluators';

interface MemberModalProps {
  isOpen: boolean;
  editingMember?: FamilyMember | null;
  onClose: () => void;
  onSave: (
    data: Omit<FamilyMember, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
}

export const MemberModal: React.FC<MemberModalProps> = ({
  isOpen,
  editingMember,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('Ibu');
  const [gender, setGender] = useState<Gender>('Perempuan');
  const [age, setAge] = useState('55');
  const [heightCm, setHeightCm] = useState('158');
  const [medicalHistory, setMedicalHistory] = useState<string[]>([]);
  const [customCondition, setCustomCondition] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingMember) {
      setName(editingMember.name);
      setRelation(editingMember.relation || '');
      setGender(editingMember.gender);
      setAge(String(editingMember.age));
      setHeightCm(String(editingMember.heightCm));
      setMedicalHistory(editingMember.medicalHistory || []);
      setNotes(editingMember.notes || '');
    } else {
      setName('');
      setRelation('Ibu');
      setGender('Perempuan');
      setAge('55');
      setHeightCm('158');
      setMedicalHistory([]);
      setNotes('');
    }
    setCustomCondition('');
    setError(null);
  }, [isOpen, editingMember]);

  if (!isOpen) return null;

  const toggleCondition = (cond: string) => {
    setMedicalHistory((prev) =>
      prev.includes(cond) ? prev.filter((c) => c !== cond) : prev.length < 15 ? [...prev, cond] : prev
    );
  };

  const addCustomCondition = () => {
    const trimmed = customCondition.trim().slice(0, 60);
    if (!trimmed) return;
    if (!medicalHistory.includes(trimmed) && medicalHistory.length < 15) {
      setMedicalHistory((prev) => [...prev, trimmed]);
    }
    setCustomCondition('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedAge = Number(age);
    const parsedHeight = Number(heightCm);
    if (!name.trim()) {
      setError('Nama wajib diisi.');
      return;
    }
    if (Number.isNaN(parsedAge) || parsedAge < 1 || parsedAge > 130) {
      setError('Usia harus antara 1 hingga 130 tahun.');
      return;
    }
    if (Number.isNaN(parsedHeight) || parsedHeight < 50 || parsedHeight > 250) {
      setError('Tinggi badan harus antara 50 hingga 250 cm.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        relation: relation.trim() || undefined,
        gender,
        age: parsedAge,
        heightCm: parsedHeight,
        medicalHistory,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan data anggota keluarga.');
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
              {editingMember ? 'Edit Profil Anggota Keluarga' : 'Tambah Anggota Keluarga / Orang Tua'}
            </h2>
            <p className="text-xs text-[#5E7666] mt-0.5">
              Data jenis kelamin, usia, tinggi badan, dan riwayat penyakit digunakan untuk menghitung BMI ideal dan saran AI.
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Lengkap *
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Ibu Siti Aminah"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Hubungan Keluarga
              </label>
              <input
                type="text"
                maxLength={40}
                value={relation}
                onChange={(e) => setRelation(e.target.value)}
                placeholder="Contoh: Ibu, Ayah, Nenek, Diri Sendiri"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Jenis Kelamin *
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['Perempuan', 'Laki-laki'] as Gender[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender(g)}
                    className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      gender === g
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Umur (Tahun) *
              </label>
              <input
                type="number"
                required
                min={1}
                max={130}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tinggi Badan (cm) *
              </label>
              <input
                type="number"
                required
                min={50}
                max={250}
                step="0.5"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Riwayat Penyakit / Kondisi Khusus (Maks 15)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PRESET_MEDICAL_CONDITIONS.map((cond) => {
                const active = medicalHistory.includes(cond);
                return (
                  <button
                    key={cond}
                    type="button"
                    onClick={() => toggleCondition(cond)}
                    className={`text-left px-3 py-2 text-xs rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-900 font-semibold'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {active ? '✓ ' : '+ '}
                    {cond}
                  </button>
                );
              })}
            </div>

            {/* Custom conditions not in preset */}
            {medicalHistory.filter((c) => !PRESET_MEDICAL_CONDITIONS.includes(c)).length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {medicalHistory
                  .filter((c) => !PRESET_MEDICAL_CONDITIONS.includes(c))
                  .map((cond) => (
                    <button
                      key={cond}
                      type="button"
                      onClick={() => toggleCondition(cond)}
                      className="px-2.5 py-1 text-xs font-semibold bg-slate-900 text-white rounded-md cursor-pointer"
                    >
                      {cond} ×
                    </button>
                  ))}
              </div>
            )}

            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                maxLength={60}
                value={customCondition}
                onChange={(e) => setCustomCondition(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomCondition();
                  }
                }}
                placeholder="Tambah riwayat penyakit lainnya (misal: Tiroid, Osteoporosis)..."
                className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15"
              />
              <button
                type="button"
                onClick={addCustomCondition}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-200 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Catatan Tambahan (Alergi / Obat Rutin)
            </label>
            <textarea
              rows={2}
              maxLength={300}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Minum Amlodipine 5mg pagi hari, alergi udang..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15"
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
              {saving ? 'Menyimpan...' : editingMember ? 'Simpan Perubahan' : 'Simpan Anggota Keluarga'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};
