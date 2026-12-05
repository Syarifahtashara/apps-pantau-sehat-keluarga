import React, { useMemo, useState } from 'react';
import { Trash2, Plus, Search } from 'lucide-react';
import type { FamilyMember, HealthCheckup } from '../types/health';
import { evaluateCheckupAll, formatIndonesianDate } from '../utils/healthEvaluators';

interface ExcelLogTableProps {
  members: FamilyMember[];
  checkups: HealthCheckup[];
  selectedMemberId: string;
  onAddCheckup: () => void;
  onDeleteCheckup: (checkupId: string) => Promise<void>;
}

export const ExcelLogTable: React.FC<ExcelLogTableProps> = ({
  members,
  checkups,
  selectedMemberId,
  onAddCheckup,
  onDeleteCheckup,
}) => {
  const [scope, setScope] = useState<'selected' | 'all'>('selected');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const memberMap = useMemo(() => {
    const map: Record<string, FamilyMember> = {};
    for (const m of members) map[m.id] = m;
    return map;
  }, [members]);

  const filteredRows = useMemo(() => {
    const base = scope === 'selected'
      ? checkups.filter((c) => c.memberId === selectedMemberId)
      : checkups;

    const q = searchQuery.trim().toLowerCase();
    const list = base
      .filter((c) => {
        if (!q) return true;
        const mName = memberMap[c.memberId]?.name.toLowerCase() || '';
        return (
          c.checkDate.includes(q) ||
          mName.includes(q) ||
          (c.notes || '').toLowerCase().includes(q)
        );
      })
      .slice()
      .sort((a, b) => b.checkDate.localeCompare(a.checkDate));

    return list;
  }, [checkups, scope, selectedMemberId, searchQuery, memberMap]);

  const handleConfirmDelete = async (id: string) => {
    setDeleting(true);
    try {
      await onDeleteCheckup(id);
      setConfirmDeleteId(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="bg-[#FFFDF8] border border-[#DCE8DC] rounded-2xl overflow-hidden">
      <div className="p-5 border-b border-[#E3EBDF] flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-extrabold text-[#213629]">
            Log Riwayat Kesehatan Harian (Tabel Excel &amp; Progres Warna)
          </h3>
          <p className="text-xs text-[#5E7666] mt-0.5">
            Pantau perubahan warna tiap indikator dari hari ke hari untuk melihat perkembangan kondisi keluarga.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#F3EFE4] rounded-xl">
            <button
              type="button"
              onClick={() => setScope('selected')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                scope === 'selected' ? 'bg-[#3B7A57] text-white shadow-xs' : 'text-[#4F6858]'
              }`}
            >
              Anggota Terpilih
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                scope === 'all' ? 'bg-[#3B7A57] text-white shadow-xs' : 'text-[#4F6858]'
              }`}
            >
              Semua Anggota
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#6D8575] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari tanggal / catatan..."
              className="pl-8 pr-3 py-1.5 text-xs bg-white border border-[#D4E2D4] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#3B7A57]/20 w-44"
            />
          </div>

          <button
            type="button"
            onClick={onAddCheckup}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold bg-[#3B7A57] text-white rounded-xl hover:bg-[#316849] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Data
          </button>
        </div>
      </div>

      {filteredRows.length === 0 ? (
        <div className="p-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            Belum ada catatan pemeriksaan yang sesuai.
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Klik tombol Tambah Data untuk mulai mencatat hasil pengukuran alat kesehatan Anda.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b border-slate-300">
                <th className="py-2.5 px-3 font-bold border-r border-slate-200 whitespace-nowrap">Tanggal Cek</th>
                {scope === 'all' && (
                  <th className="py-2.5 px-3 font-bold border-r border-slate-200 whitespace-nowrap">Nama Anggota</th>
                )}
                <th className="py-2.5 px-3 font-bold border-r border-slate-200 whitespace-nowrap">Berat &amp; BMI</th>
                <th className="py-2.5 px-3 font-bold border-r border-slate-200 whitespace-nowrap">Tensi Darah (HR)</th>
                <th className="py-2.5 px-3 font-bold border-r border-slate-200 whitespace-nowrap">Gula Darah</th>
                <th className="py-2.5 px-3 font-bold border-r border-slate-200 whitespace-nowrap">Kolesterol</th>
                <th className="py-2.5 px-3 font-bold border-r border-slate-200 whitespace-nowrap">Asam Urat</th>
                <th className="py-2.5 px-3 font-bold border-r border-slate-200">Catatan</th>
                <th className="py-2.5 px-3 font-bold text-center whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredRows.map((c) => {
                const member = memberMap[c.memberId];
                if (!member) return null;
                const ev = evaluateCheckupAll(member, c);
                return (
                  <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-3 border-r border-slate-200 font-mono-tabular font-semibold text-slate-900 whitespace-nowrap">
                      {formatIndonesianDate(c.checkDate)}
                      <div className="text-[10px] font-normal text-slate-400">{c.checkDate}</div>
                    </td>

                    {scope === 'all' && (
                      <td className="py-2.5 px-3 border-r border-slate-200 font-semibold text-slate-800 whitespace-nowrap">
                        {member.name}
                        <div className="text-[10px] font-normal text-slate-500">
                          {member.gender} · {member.age} thn
                        </div>
                      </td>
                    )}

                    {/* Weight & BMI Cell */}
                    <td
                      className="py-2.5 px-3 border-r border-slate-200 whitespace-nowrap"
                      style={{ backgroundColor: ev.bmi.bgColor, color: ev.bmi.textColor }}
                    >
                      {c.weightKg !== undefined ? (
                        <div>
                          <span className="font-mono-tabular font-bold">{c.weightKg} kg</span>{' '}
                          <span className="font-mono-tabular text-[11px]">(BMI {ev.bmi.bmi})</span>
                          <div className="text-[11px] font-semibold">{ev.bmi.shortLabel}</div>
                        </div>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>

                    {/* Blood Pressure Cell */}
                    <td
                      className="py-2.5 px-3 border-r border-slate-200 whitespace-nowrap"
                      style={{
                        backgroundColor: ev.bloodPressure.bgColor,
                        color: ev.bloodPressure.textColor,
                      }}
                    >
                      {c.systolic !== undefined && c.diastolic !== undefined ? (
                        <div>
                          <span className="font-mono-tabular font-bold">
                            {c.systolic}/{c.diastolic} mmHg
                          </span>
                          {c.heartRate !== undefined && (
                            <span className="font-mono-tabular text-[11px]"> · {c.heartRate} bpm</span>
                          )}
                          <div className="text-[11px] font-semibold">{ev.bloodPressure.shortLabel}</div>
                        </div>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>

                    {/* Blood Sugar Cell */}
                    <td
                      className="py-2.5 px-3 border-r border-slate-200 whitespace-nowrap"
                      style={{
                        backgroundColor: ev.bloodSugar.bgColor,
                        color: ev.bloodSugar.textColor,
                      }}
                    >
                      {c.bloodSugar !== undefined ? (
                        <div>
                          <span className="font-mono-tabular font-bold">{c.bloodSugar} mg/dL</span>
                          <span className="text-[10px] ml-1 opacity-80">
                            ({c.bloodSugarMode === 'puasa' ? 'Puasa' : c.bloodSugarMode === '2jam_pp' ? '2J PP' : 'Sewaktu'})
                          </span>
                          <div className="text-[11px] font-semibold">{ev.bloodSugar.shortLabel}</div>
                        </div>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>

                    {/* Cholesterol Cell */}
                    <td
                      className="py-2.5 px-3 border-r border-slate-200 whitespace-nowrap"
                      style={{
                        backgroundColor: ev.cholesterol.bgColor,
                        color: ev.cholesterol.textColor,
                      }}
                    >
                      {c.cholesterol !== undefined ? (
                        <div>
                          <span className="font-mono-tabular font-bold">{c.cholesterol} mg/dL</span>
                          <div className="text-[11px] font-semibold">{ev.cholesterol.shortLabel}</div>
                        </div>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>

                    {/* Uric Acid Cell */}
                    <td
                      className="py-2.5 px-3 border-r border-slate-200 whitespace-nowrap"
                      style={{
                        backgroundColor: ev.uricAcid.bgColor,
                        color: ev.uricAcid.textColor,
                      }}
                    >
                      {c.uricAcid !== undefined ? (
                        <div>
                          <span className="font-mono-tabular font-bold">{c.uricAcid} mg/dL</span>
                          <div className="text-[11px] font-semibold">{ev.uricAcid.shortLabel}</div>
                        </div>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 border-r border-slate-200 text-slate-600 max-w-xs truncate">
                      {c.notes || '-'}
                    </td>

                    <td className="py-2.5 px-3 text-center whitespace-nowrap">
                      {confirmDeleteId === c.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={deleting}
                            onClick={() => handleConfirmDelete(c.id)}
                            className="px-2 py-1 text-[11px] font-semibold bg-red-600 text-white rounded hover:bg-red-700 cursor-pointer"
                          >
                            Hapus
                          </button>
                          <button
                            type="button"
                            disabled={deleting}
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 text-[11px] font-medium bg-slate-200 text-slate-700 rounded hover:bg-slate-300 cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(c.id)}
                          title="Hapus catatan pemeriksaan"
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
