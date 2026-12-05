import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { FileDown, X } from 'lucide-react';
import type { FamilyMember, HealthAdvice, HealthCheckup } from '../types/health';
import { exportHealthReportPdf } from '../utils/pdfExporter';

interface PdfExportModalProps {
  isOpen: boolean;
  members: FamilyMember[];
  selectedMemberId: string;
  allCheckups: HealthCheckup[];
  adviceByMember: Record<string, HealthAdvice>;
  accountName: string;
  onClose: () => void;
}

export const PdfExportModal: React.FC<PdfExportModalProps> = ({
  isOpen,
  members,
  selectedMemberId,
  allCheckups,
  adviceByMember,
  accountName,
  onClose,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [includeAiAdvice, setIncludeAiAdvice] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedIds(members.map((m) => m.id));
    setIncludeAiAdvice(true);
  }, [isOpen, members]);

  if (!isOpen) return null;

  const toggleMember = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleDownload = () => {
    const targetMembers = members.filter((m) => selectedIds.includes(m.id));
    if (targetMembers.length === 0) return;
    setExporting(true);
    try {
      exportHealthReportPdf({
        members: targetMembers,
        allCheckups,
        adviceByMember,
        includeAiAdvice,
        accountName,
      });
      onClose();
    } finally {
      setExporting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.16 }}
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="bg-[#FFFDF8] border border-[#DCE8DC] rounded-3xl w-full max-w-lg shadow-xl"
      >
        <div className="px-6 py-4 border-b border-[#E6EEE4] flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#213629]">
              Download Laporan Kesehatan (PDF)
            </h2>
            <p className="text-xs text-[#5E7666] mt-0.5">
              Berisi gambar grafik tren, grafik batang warna, grafik lingkaran keluarga, dan tabel progres gaya Excel.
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

        <div className="p-6 space-y-5">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-[#213629]">
                Pilih Anggota Keluarga dalam 1 Dokumen PDF:
              </label>
              <div className="flex items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => setSelectedIds(members.map((m) => m.id))}
                  className="text-[#2F6F4E] font-bold hover:underline cursor-pointer"
                >
                  Pilih Semua
                </button>
                <span className="text-[#CBE0CC]">|</span>
                <button
                  type="button"
                  onClick={() => setSelectedIds(selectedMemberId ? [selectedMemberId] : [])}
                  className="text-[#2F6F4E] font-bold hover:underline cursor-pointer"
                >
                  Hanya Anggota Aktif
                </button>
              </div>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {members.map((m) => {
                const checked = selectedIds.includes(m.id);
                const count = allCheckups.filter((c) => c.memberId === m.id).length;
                return (
                  <label
                    key={m.id}
                    className={`flex items-center justify-between p-3 rounded-2xl border cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#EAF5EC] border-[#7AB88A]'
                        : 'bg-white border-[#E4EDE2] hover:bg-[#F7F3E8]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleMember(m.id)}
                        className="rounded border-[#9BC4A4] text-[#3B7A57]"
                      />
                      <div>
                        <div className="text-xs font-bold text-[#213629]">{m.name}</div>
                        <div className="text-[11px] text-[#5E7666]">
                          {m.gender} · {m.age} thn · {count} catatan cek
                        </div>
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs text-[#374F40] cursor-pointer">
            <input
              type="checkbox"
              checked={includeAiAdvice}
              onChange={(e) => setIncludeAiAdvice(e.target.checked)}
              className="rounded border-[#9BC4A4] text-[#3B7A57]"
            />
            <span>Sertakan ringkasan saran diet &amp; olahraga AI (jika sudah dibuat)</span>
          </label>

          <div className="pt-3 border-t border-[#E6EEE4] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-[#374F40] bg-[#F6F2E7] border border-[#DDE7DA] rounded-xl hover:bg-[#E7F3E9] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0 || exporting}
              onClick={handleDownload}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-[#3B7A57] rounded-xl hover:bg-[#316849] disabled:opacity-50 cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              {exporting ? 'Menyiapkan PDF...' : `Download PDF (${selectedIds.length} Orang)`}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
