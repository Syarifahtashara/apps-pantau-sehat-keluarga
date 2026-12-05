import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  FileDown,
  LogOut,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  HeartPulse,
  ShieldCheck,
  TrendingUp,
  FileSpreadsheet,
  Sparkles,
  ArrowRight,
  Activity,
  Droplets,
  Scale,
  Heart,
} from 'lucide-react';
import { loginWithGoogle, logoutAccount } from './firebase';
import { useFamilyHealth } from './hooks/useFamilyHealth';
import type { FamilyMember } from './types/health';
import {
  evaluateBloodPressure,
  evaluateBloodSugar,
  evaluateBmi,
  evaluateCholesterol,
  evaluateUricAcid,
  formatIndonesianDate,
} from './utils/healthEvaluators';
import { HealthCharts } from './components/HealthCharts';
import { ExcelLogTable } from './components/ExcelLogTable';
import { IndicatorGuide } from './components/IndicatorGuide';
import { AiAdvicePanel } from './components/AiAdvicePanel';
import { MemberModal } from './components/MemberModal';
import { CheckupModal } from './components/CheckupModal';
import { PdfExportModal } from './components/PdfExportModal';

type ActiveTab = 'dashboard' | 'logs' | 'indicators' | 'ai';

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

const CuteHeartLeafMark: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <rect width="48" height="48" rx="16" fill="#D5ECD9" />
    <path
      d="M24 36.5C24 36.5 12.5 29.3 12.5 20.5C12.5 16.9 15.3 14 18.8 14C21.1 14 23 15.2 24 17C25 15.2 26.9 14 29.2 14C32.7 14 35.5 16.9 35.5 20.5C35.5 29.3 24 36.5 24 36.5Z"
      fill="#4D9468"
    />
    <path
      d="M17.5 23.5H20.8L22.6 20L25.2 26.5L27.2 22.5H30.5"
      stroke="#FFFDF8"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="19" cy="18.5" r="1.1" fill="#CBEAD1" />
  </svg>
);

export default function App() {
  const {
    user,
    authReady,
    members,
    checkups,
    adviceByMember,
    loadingData,
    addMember,
    updateMember,
    deleteMember,
    addCheckup,
    deleteCheckup,
    saveHealthAdvice,
  } = useFamilyHealth();

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<FamilyMember | null>(null);
  const [checkupModalOpen, setCheckupModalOpen] = useState(false);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [confirmDeleteMemberId, setConfirmDeleteMemberId] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  useEffect(() => {
    if (members.length === 0) {
      setSelectedMemberId('');
      return;
    }
    if (!selectedMemberId || !members.some((m) => m.id === selectedMemberId)) {
      setSelectedMemberId(members[0].id);
    }
  }, [members, selectedMemberId]);

  const selectedMember = useMemo(
    () => members.find((m) => m.id === selectedMemberId) || members[0] || null,
    [members, selectedMemberId]
  );

  const memberCheckups = useMemo(() => {
    if (!selectedMember) return [];
    return checkups.filter((c) => c.memberId === selectedMember.id);
  }, [checkups, selectedMember]);

  const latestCheckup =
    memberCheckups.length > 0 ? memberCheckups[memberCheckups.length - 1] : undefined;

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setLoggingIn(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Gagal masuk dengan Google. Pastikan pop-up diizinkan pada browser Anda.'
      );
    } finally {
      setLoggingIn(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FBF8F1] flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, ease: EASE_OUT }}
          className="flex flex-col items-center gap-3 text-center"
        >
          <motion.div
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <CuteHeartLeafMark className="w-12 h-12" />
          </motion.div>
          <div className="text-sm font-semibold text-[#3B5946]">
            Menyiapkan catatan kesehatan keluarga...
          </div>
        </motion.div>
      </div>
    );
  }

  // Cute Pastel Cream & Pastel Green Google Login Screen
  if (!user) {
    return (
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen bg-[#FBF8F1] relative flex flex-col justify-between overflow-x-hidden">
          {/* Soft ambient pastel blobs */}
          <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
            <div className="absolute -top-28 -left-24 w-96 h-96 rounded-full bg-[#DCEFE0]/70 blur-3xl" />
            <div className="absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-[#E5F3E8]/80 blur-3xl" />
            <div className="absolute -bottom-24 left-1/3 w-80 h-80 rounded-full bg-[#F5ECD9]/90 blur-3xl" />
          </div>

          <header className="relative z-20 bg-[#FFFDF8]/90 backdrop-blur-md border-b border-[#DDE8DC] px-4 sm:px-6 py-3.5 sticky top-0">
            <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <CuteHeartLeafMark className="w-8 h-8 shrink-0" />
                <span className="font-display text-base sm:text-lg font-extrabold tracking-tight text-[#243B2D] truncate">
                  Pantau Sehat
                </span>
              </div>
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleGoogleLogin}
                disabled={loggingIn}
                className="px-4 py-2 text-xs font-bold bg-[#3B7A57] text-white rounded-xl hover:bg-[#316849] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
              >
                {loggingIn ? 'Menghubungkan...' : 'Masuk Google'}
              </motion.button>
            </div>
          </header>

          <main className="relative z-10 max-w-6xl mx-auto w-full px-4 sm:px-6 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: EASE_OUT }}
              className="lg:col-span-7 space-y-6"
            >
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#3B7A57]">
                <Heart className="w-4 h-4 fill-[#CBE7D1] text-[#3B7A57]" />
                <span>Sayangi Orang Tua · Pantau Kesehatan Keluarga Setiap Hari</span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#213629] tracking-tight leading-[1.15] text-balance">
                Catat &amp; Rawat Kesehatan Orang Tua dengan Lebih Hangat dan Teratur
              </h1>

              <p className="text-base text-[#4C6555] leading-relaxed max-w-2xl">
                Ubah hasil alat cek harian menjadi catatan keluarga yang rapi — mulai dari berat badan &amp; BMI ideal, tekanan darah (sistolik, diastolik, detak jantung), gula darah, kolesterol, dan asam urat dengan grafik tren ala Excel, saran menu AI, serta ekspor PDF.
              </p>

              {authError && (
                <div className="p-3.5 bg-[#FDECEC] border border-[#F5C2C2] rounded-2xl text-xs text-[#9E2A2B] font-medium">
                  {authError}
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-1">
                <motion.button
                  type="button"
                  whileHover={{ y: -2, scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleGoogleLogin}
                  disabled={loggingIn}
                  className="inline-flex items-center justify-center gap-3 px-6 py-3.5 bg-[#3B7A57] text-white text-sm font-bold rounded-2xl hover:bg-[#316849] transition-colors cursor-pointer shadow-sm"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                    />
                  </svg>
                  <span>{loggingIn ? 'Membuka Login Google...' : 'Masuk dengan Akun Google'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </motion.button>
                <span className="text-xs text-[#5E7666]">
                  Sinkron otomatis &amp; aman di semua perangkat Anda
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#E3EBDF]">
                {[
                  {
                    icon: HeartPulse,
                    title: '5 Parameter + BMI Gender & Usia',
                    desc: 'Tensi, gula darah, kolesterol, asam urat, serta target berat badan ideal.',
                  },
                  {
                    icon: TrendingUp,
                    title: 'Grafik Pastel & Warna Indikator',
                    desc: 'Garis tren Excel, batang berubah warna otomatis, dan lingkaran keluarga.',
                  },
                  {
                    icon: FileSpreadsheet,
                    title: 'Log Harian & Ekspor PDF',
                    desc: 'Unduh tabel rapi beserta gambar grafik untuk 1 atau banyak anggota.',
                  },
                  {
                    icon: Sparkles,
                    title: 'Saran Diet & Olahraga AI',
                    desc: 'Menu makanan boleh/dihindari dan olahraga lembut sesuai kondisi.',
                  },
                ].map((feat, idx) => (
                  <motion.div
                    key={feat.title}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.08 * (idx + 1), ease: EASE_OUT }}
                    className="flex items-start gap-3 bg-[#FFFDF8]/80 border border-[#E4EDE2] rounded-2xl p-3.5"
                  >
                    <div className="w-8 h-8 rounded-xl bg-[#DFF1E2] text-[#2F6F4E] flex items-center justify-center shrink-0">
                      <feat.icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#213629]">{feat.title}</div>
                      <div className="text-[11px] text-[#5B7263] mt-0.5 leading-relaxed">{feat.desc}</div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            {/* Right Column: Cute Floating Pastel Health Preview Card */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.12, ease: EASE_OUT }}
              className="lg:col-span-5"
            >
              <motion.div
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                className="bg-[#FFFDF8] border border-[#D8E7D7] rounded-3xl p-6 shadow-sm space-y-5"
              >
                <div className="flex items-center justify-between border-b border-[#EDF3EA] pb-3.5">
                  <div className="flex items-center gap-2.5">
                    <CuteHeartLeafMark className="w-9 h-9 shrink-0" />
                    <div>
                      <div className="font-display text-sm font-extrabold text-[#213629]">
                        Contoh Kartu Pantauan
                      </div>
                      <div className="text-[11px] text-[#647D6C]">
                        Indikator warna lembut &amp; mudah dibaca orang tua
                      </div>
                    </div>
                  </div>
                  <ShieldCheck className="w-5 h-5 text-[#3B7A57]" />
                </div>

                <div className="space-y-3">
                  {[
                    {
                      icon: Activity,
                      label: 'Tekanan Darah',
                      val: '118 / 76 mmHg',
                      status: 'Normal',
                      barWidth: '58%',
                      color: '#65A30D',
                      bgTint: '#F2F9EA',
                    },
                    {
                      icon: Droplets,
                      label: 'Gula Darah Sewaktu',
                      val: '112 mg/dL',
                      status: 'Normal',
                      barWidth: '48%',
                      color: '#2F855A',
                      bgTint: '#EAF6EE',
                    },
                    {
                      icon: Scale,
                      label: 'Berat Badan & BMI',
                      val: '59.5 kg · BMI 22.1',
                      status: 'Berat Ideal',
                      barWidth: '62%',
                      color: '#0284C7',
                      bgTint: '#EDF7FC',
                    },
                  ].map((row, idx) => (
                    <motion.div
                      key={row.label}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: 0.2 + idx * 0.08, ease: EASE_OUT }}
                      className="p-3.5 rounded-2xl border border-[#E4EDE2] space-y-2"
                      style={{ backgroundColor: row.bgTint }}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 font-bold text-[#213629]">
                          <row.icon className="w-3.5 h-3.5 text-[#496654]" />
                          <span>{row.label}</span>
                        </div>
                        <span className="font-mono-tabular font-bold text-[#213629]">{row.val}</span>
                      </div>
                      <div className="h-2 w-full bg-white/90 rounded-full overflow-hidden border border-[#DCE8DC]">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: row.barWidth }}
                          transition={{ duration: 0.65, delay: 0.3 + idx * 0.1, ease: EASE_OUT }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: row.color }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] font-bold" style={{ color: row.color }}>
                        <span>Kategori: {row.status}</span>
                        <span>Terpantau Baik</span>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Animated Cute Bar Preview */}
                <div className="pt-2 border-t border-[#EDF3EA]">
                  <div className="flex items-center justify-between text-[11px] text-[#5B7263] mb-2">
                    <span>Progres Warna Grafik Batang</span>
                    <span className="font-mono-tabular font-semibold">6 Cek Terakhir</span>
                  </div>
                  <div className="grid grid-cols-6 gap-2 items-end h-16 bg-[#F7F4EA] p-2.5 rounded-2xl border border-[#EAE4D3]">
                    {[
                      { h: '88%', c: '#DC2626' },
                      { h: '76%', c: '#EA580C' },
                      { h: '68%', c: '#F59E0B' },
                      { h: '58%', c: '#EAB308' },
                      { h: '48%', c: '#65A30D' },
                      { h: '44%', c: '#2F855A' },
                    ].map((bar, i) => (
                      <motion.div
                        key={i}
                        initial={{ scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        style={{ height: bar.h, backgroundColor: bar.c, transformOrigin: 'bottom' }}
                        transition={{ duration: 0.45, delay: 0.35 + i * 0.06, ease: EASE_OUT }}
                        className="rounded-t-lg w-full"
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </main>

          <footer className="relative z-10 border-t border-[#E3EBDF] bg-[#FFFDF8]/90 px-6 py-4 text-xs text-[#5E7666] text-center">
            Pantau Sehat Keluarga · Dibuat dengan kasih untuk kesehatan orang tua &amp; keluarga.
          </footer>
        </div>
      </MotionConfig>
    );
  }

  // Latest evaluations for selected member KPI cards
  const latestBmi = selectedMember
    ? evaluateBmi(latestCheckup?.weightKg, selectedMember.heightCm, selectedMember.gender, selectedMember.age)
    : null;
  const latestBp = evaluateBloodPressure(latestCheckup?.systolic, latestCheckup?.diastolic);
  const latestSugar = evaluateBloodSugar(
    latestCheckup?.bloodSugar,
    latestCheckup?.bloodSugarMode || 'sewaktu'
  );
  const latestChol = evaluateCholesterol(latestCheckup?.cholesterol);
  const latestUric = selectedMember
    ? evaluateUricAcid(latestCheckup?.uricAcid, selectedMember.gender)
    : null;

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'dashboard', label: 'Grafik' },
    { id: 'logs', label: 'Log Harian' },
    { id: 'indicators', label: 'Indikator' },
    { id: 'ai', label: 'Saran AI' },
  ];

  const renderEmptyMemberCallout = (contextLabel: string) => (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: EASE_OUT }}
      className="bg-[#FFFDF8] border border-[#DCE8DC] rounded-3xl p-8 sm:p-10 text-center space-y-5"
    >
      <motion.div
        animate={{ y: [0, -4, 0] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        className="w-14 h-14 rounded-2xl bg-[#DFF1E2] text-[#2F6F4E] flex items-center justify-center mx-auto"
      >
        <UserPlus className="w-7 h-7" />
      </motion.div>
      <div className="space-y-1.5 max-w-lg mx-auto">
        <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#213629]">
          Tambahkan Anggota Keluarga untuk Melihat {contextLabel}
        </h2>
        <p className="text-sm text-[#587060] leading-relaxed">
          Daftarkan profil orang tua atau anggota keluarga terlebih dahulu (nama, jenis kelamin, usia, tinggi badan, dan riwayat penyakit) agar BMI ideal, grafik, dan analisis dapat dihitung akurat.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <motion.button
          type="button"
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            setEditingMember(null);
            setMemberModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold bg-[#3B7A57] text-white rounded-2xl hover:bg-[#316849] cursor-pointer shadow-xs"
        >
          <UserPlus className="w-4 h-4" />
          Tambah Profil Orang Tua / Keluarga
        </motion.button>
        <button
          type="button"
          onClick={() => setActiveTab('indicators')}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold bg-[#F6F2E7] border border-[#DDE7DA] text-[#2F523E] rounded-2xl hover:bg-[#E7F3E9] cursor-pointer transition-colors"
        >
          Lihat Panduan Indikator
        </button>
      </div>
    </motion.div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#FBF8F1] flex flex-col overflow-x-hidden">
        {/* Top Bar Contract: 3 exact zones with cute cream & sage styling */}
        <header className="bg-[#FFFDF8]/95 backdrop-blur-md border-b border-[#DDE8DC] px-4 sm:px-6 py-3 sticky top-0 z-30">
          <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4 lg:gap-8">
            {/* Zone 1: Brand wordmark */}
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className="flex items-center gap-2.5 text-left min-w-0 shrink cursor-pointer"
            >
              <CuteHeartLeafMark className="w-8 h-8 shrink-0" />
              <span className="font-display text-sm sm:text-base font-extrabold tracking-tight text-[#213629] truncate">
                Pantau Sehat
              </span>
            </button>

            {/* Zone 2: 4 single-line nav links */}
            <nav className="hidden md:flex items-center gap-4 lg:gap-6 text-xs lg:text-sm font-semibold text-[#5A7263] shrink-0">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`relative py-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive ? 'text-[#213629] font-bold' : 'hover:text-[#213629]'
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <motion.span
                        layoutId="header-nav-underline"
                        transition={{ duration: 0.2, ease: EASE_OUT }}
                        className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#4D9468] rounded-full"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Zone 3: 1 primary action */}
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                if (members.length === 0) {
                  setEditingMember(null);
                  setMemberModalOpen(true);
                } else {
                  setCheckupModalOpen(true);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs font-bold bg-[#3B7A57] text-white rounded-xl hover:bg-[#316849] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>{members.length === 0 ? 'Tambah Keluarga' : 'Catat Cek'}</span>
            </motion.button>
          </div>

          {/* Mobile navigation row */}
          <div className="md:hidden mt-2.5 pt-2.5 border-t border-[#EDF3EA] flex items-center gap-1.5 overflow-x-auto">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-1.5 text-xs font-bold rounded-xl whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-[#3B7A57] text-white'
                    : 'bg-[#F3EFE4] text-[#496354] hover:bg-[#E4F0E6]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </header>

        {/* Main Workspace */}
        <div className="max-w-[1440px] w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-4 sm:p-6">
          {/* Sidebar: Account + Family Members + PDF Export */}
          <aside className="lg:col-span-3 space-y-4">
            {/* Authenticated Google Account */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: EASE_OUT }}
              className="bg-[#FFFDF8] border border-[#DCE8DC] rounded-2xl p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Profil'}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full object-cover border-2 border-[#CBE6D0] shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-[#DFF1E2] text-[#2F6F4E] font-bold text-xs flex items-center justify-center shrink-0">
                    {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#213629] truncate">
                    {user.displayName || 'Akun Google'}
                  </div>
                  <div className="text-[11px] text-[#647D6C] truncate">{user.email}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={logoutAccount}
                title="Keluar Akun Google"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold text-[#496354] bg-[#F5F1E5] hover:bg-[#E7F2E9] rounded-xl shrink-0 cursor-pointer transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar
              </button>
            </motion.div>

            {/* Family Members List */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: 0.05, ease: EASE_OUT }}
              className="bg-[#FFFDF8] border border-[#DCE8DC] rounded-2xl p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#EDF3EA]">
                <h2 className="font-display text-xs font-extrabold text-[#213629]">
                  Anggota Keluarga ({members.length})
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setEditingMember(null);
                    setMemberModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-[#3B7A57] text-white rounded-xl hover:bg-[#316849] cursor-pointer whitespace-nowrap transition-colors"
                >
                  <UserPlus className="w-3 h-3" />
                  Tambah
                </button>
              </div>

              {loadingData ? (
                <div className="space-y-2 py-2">
                  <div className="h-12 bg-[#F3EFE4] rounded-xl animate-pulse" />
                  <div className="h-12 bg-[#F3EFE4] rounded-xl animate-pulse" />
                </div>
              ) : members.length === 0 ? (
                <p className="text-xs text-[#647D6C] py-3 leading-relaxed">
                  Belum ada anggota keluarga tersimpan. Klik Tambah untuk mendaftarkan orang tua atau anggota keluarga.
                </p>
              ) : (
                <div className="space-y-2">
                  {members.map((m) => {
                    const isActive = selectedMember?.id === m.id;
                    const count = checkups.filter((c) => c.memberId === m.id).length;
                    return (
                      <motion.div
                        key={m.id}
                        layout
                        whileHover={{ y: -1 }}
                        transition={{ duration: 0.18, ease: EASE_OUT }}
                        className={`rounded-2xl border p-3 transition-colors ${
                          isActive
                            ? 'bg-[#DCF0E0] text-[#1E3B2B] border-[#9CCB9F]'
                            : 'bg-[#FBF8F1] text-[#243B2D] border-[#E6EBE1] hover:bg-[#F1F7F1]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedMemberId(m.id)}
                            className="text-left flex-1 min-w-0 cursor-pointer"
                          >
                            <div className="font-display text-sm font-extrabold truncate">
                              {m.name}
                            </div>
                            <div
                              className={`text-[11px] mt-0.5 ${
                                isActive ? 'text-[#316045]' : 'text-[#627B6B]'
                              }`}
                            >
                              {m.relation ? `${m.relation} · ` : ''}
                              {m.gender} · {m.age} thn · {count} cek
                            </div>
                          </button>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              title="Edit profil"
                              onClick={() => {
                                setEditingMember(m);
                                setMemberModalOpen(true);
                              }}
                              className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                                isActive
                                  ? 'text-[#316045] hover:bg-[#CBE6D0]'
                                  : 'text-[#738A7B] hover:text-[#243B2D]'
                              }`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Hapus anggota"
                              onClick={() => setConfirmDeleteMemberId(m.id)}
                              className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                                isActive
                                  ? 'text-[#316045] hover:text-[#B91C1C]'
                                  : 'text-[#738A7B] hover:text-[#B91C1C]'
                              }`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {confirmDeleteMemberId === m.id && (
                          <div className="mt-2.5 pt-2.5 border-t border-[#B8D7BD] flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-semibold">Hapus semua datanya?</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteMember(m.id);
                                  setConfirmDeleteMemberId(null);
                                }}
                                className="px-2 py-0.5 bg-[#DC2626] text-white font-bold rounded-lg cursor-pointer"
                              >
                                Ya, Hapus
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteMemberId(null)}
                                className="px-2 py-0.5 bg-white text-[#243B2D] font-bold rounded-lg border border-[#D4E2D4] cursor-pointer"
                              >
                                Batal
                              </button>
                            </div>
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </motion.div>

            {/* PDF Export Card */}
            {members.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: 0.1, ease: EASE_OUT }}
                className="bg-[#EAF5EC] border border-[#CBE4CE] rounded-2xl p-4 space-y-2.5"
              >
                <h3 className="font-display text-xs font-extrabold text-[#213629]">
                  Ekspor Dokumen Laporan
                </h3>
                <p className="text-[11px] text-[#4C6856] leading-relaxed">
                  Unduh PDF lengkap dengan gambar grafik dan tabel Excel untuk 1 orang atau beberapa anggota sekaligus.
                </p>
                <button
                  type="button"
                  onClick={() => setPdfModalOpen(true)}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold bg-[#FFFDF8] border border-[#BDDAC1] text-[#264D36] rounded-xl hover:bg-[#F7F3E8] transition-colors cursor-pointer"
                >
                  <FileDown className="w-4 h-4" />
                  Download PDF Laporan
                </button>
              </motion.div>
            )}
          </aside>

          {/* Main Content Viewport */}
          <main className="lg:col-span-9 space-y-6 min-w-0">
            {/* Active Member Header & 5 KPI Strip when a member is selected */}
            {selectedMember && (activeTab === 'dashboard' || activeTab === 'logs' || activeTab === 'ai') && (
              <>
                <motion.div
                  key={selectedMember.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, ease: EASE_OUT }}
                  className="bg-[#FFFDF8] border border-[#DCE8DC] rounded-2xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                      <h1 className="font-display text-xl font-extrabold text-[#213629]">
                        {selectedMember.name}
                      </h1>
                      {selectedMember.relation && (
                        <span className="text-xs font-bold text-[#3B7A57]">
                          {selectedMember.relation}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#4F6858]">
                      <span>{selectedMember.gender}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{selectedMember.age} tahun</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">Tinggi {selectedMember.heightCm} cm</span>
                      {latestBmi && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">
                            BB Ideal: {latestBmi.idealWeightMin}–{latestBmi.idealWeightMax} kg
                          </span>
                        </>
                      )}
                    </div>
                    <div className="text-xs text-[#5E7666] pt-0.5">
                      <span className="font-bold text-[#2F4E3C]">Riwayat Penyakit:</span>{' '}
                      {selectedMember.medicalHistory.length > 0
                        ? selectedMember.medicalHistory.join(' · ')
                        : 'Tidak ada riwayat tercatat'}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingMember(selectedMember);
                        setMemberModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-[#F6F2E7] border border-[#DDE7DA] text-[#2F523E] rounded-xl hover:bg-[#E7F3E9] cursor-pointer whitespace-nowrap transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit Profil
                    </button>
                    <button
                      type="button"
                      onClick={() => setPdfModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-[#F6F2E7] border border-[#DDE7DA] text-[#2F523E] rounded-xl hover:bg-[#E7F3E9] cursor-pointer whitespace-nowrap transition-colors"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      Ekspor PDF
                    </button>
                    <motion.button
                      type="button"
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => setCheckupModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-[#3B7A57] text-white rounded-xl hover:bg-[#316849] cursor-pointer whitespace-nowrap transition-colors shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Input Cek Baru
                    </motion.button>
                  </div>
                </motion.div>

                {/* 5 Cute KPI Snapshot Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
                  {[
                    {
                      title: 'Berat Badan & BMI',
                      val: latestCheckup?.weightKg !== undefined ? `${latestCheckup.weightKg} kg` : '-',
                      sub:
                        latestBmi?.bmi !== null && latestBmi?.bmi !== undefined
                          ? `BMI ${latestBmi.bmi}`
                          : `Ideal ${latestBmi?.idealWeightMin}–${latestBmi?.idealWeightMax} kg`,
                      status: latestBmi?.shortLabel || '-',
                      textColor: latestBmi?.textColor || '#64748B',
                      color: latestBmi?.color || '#CBD5E1',
                    },
                    {
                      title: 'Tekanan Darah',
                      val:
                        latestCheckup?.systolic !== undefined && latestCheckup?.diastolic !== undefined
                          ? `${latestCheckup.systolic}/${latestCheckup.diastolic}`
                          : '-',
                      sub:
                        latestCheckup?.heartRate !== undefined
                          ? `Nadi: ${latestCheckup.heartRate} bpm`
                          : 'mmHg',
                      status: latestBp.shortLabel,
                      textColor: latestBp.textColor,
                      color: latestBp.color,
                    },
                    {
                      title: 'Gula Darah',
                      val: latestCheckup?.bloodSugar !== undefined ? `${latestCheckup.bloodSugar}` : '-',
                      sub:
                        latestCheckup?.bloodSugar !== undefined
                          ? `mg/dL (${latestCheckup.bloodSugarMode === 'puasa' ? 'Puasa' : latestCheckup.bloodSugarMode === '2jam_pp' ? '2J PP' : 'Sewaktu'})`
                          : 'mg/dL',
                      status: latestSugar.shortLabel,
                      textColor: latestSugar.textColor,
                      color: latestSugar.color,
                    },
                    {
                      title: 'Kolesterol Total',
                      val: latestCheckup?.cholesterol !== undefined ? `${latestCheckup.cholesterol}` : '-',
                      sub: 'mg/dL',
                      status: latestChol.shortLabel,
                      textColor: latestChol.textColor,
                      color: latestChol.color,
                    },
                    {
                      title: 'Asam Urat',
                      val: latestCheckup?.uricAcid !== undefined ? `${latestCheckup.uricAcid}` : '-',
                      sub: latestCheckup ? `Cek: ${formatIndonesianDate(latestCheckup.checkDate)}` : 'mg/dL',
                      status: latestUric?.shortLabel || '-',
                      textColor: latestUric?.textColor || '#64748B',
                      color: latestUric?.color || '#CBD5E1',
                    },
                  ].map((kpi, idx) => (
                    <motion.div
                      key={`${selectedMember.id}-${kpi.title}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      whileHover={{ y: -3 }}
                      transition={{ duration: 0.22, delay: idx * 0.04, ease: EASE_OUT }}
                      className="bg-[#FFFDF8] border border-[#DCE8DC] rounded-2xl p-4 flex flex-col justify-between transition-shadow hover:shadow-sm"
                    >
                      <div className="text-xs font-bold text-[#5A7263]">{kpi.title}</div>
                      <div className="mt-2">
                        <div className="text-xl font-bold font-mono-tabular text-[#213629]">
                          {kpi.val}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#647D6C] mt-0.5">
                          {kpi.sub}
                        </div>
                      </div>
                      <div className="mt-3 pt-2 border-t border-[#EDF3EA] flex items-center justify-between gap-2 text-[11px] font-bold">
                        <span style={{ color: kpi.textColor }}>{kpi.status}</span>
                        <span
                          className="w-3.5 h-3.5 rounded-md shrink-0"
                          style={{ backgroundColor: kpi.color }}
                        />
                      </div>
                    </motion.div>
                  ))}
                </div>
              </>
            )}

            {/* Animated Tab Content Switcher */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: EASE_OUT }}
              >
                {activeTab === 'indicators' ? (
                  <IndicatorGuide
                    selectedMember={selectedMember || undefined}
                    latestWeight={latestCheckup?.weightKg}
                  />
                ) : !selectedMember ? (
                  renderEmptyMemberCallout(
                    activeTab === 'logs'
                      ? 'Log Harian'
                      : activeTab === 'ai'
                        ? 'Saran Diet & Olahraga AI'
                        : 'Grafik & Ringkasan Kesehatan'
                  )
                ) : activeTab === 'dashboard' ? (
                  <HealthCharts
                    members={members}
                    selectedMember={selectedMember}
                    memberCheckups={memberCheckups}
                    allCheckups={checkups}
                  />
                ) : activeTab === 'logs' ? (
                  <ExcelLogTable
                    members={members}
                    checkups={checkups}
                    selectedMemberId={selectedMember.id}
                    onAddCheckup={() => setCheckupModalOpen(true)}
                    onDeleteCheckup={deleteCheckup}
                  />
                ) : (
                  <AiAdvicePanel
                    member={selectedMember}
                    memberCheckups={memberCheckups}
                    savedAdvice={adviceByMember[selectedMember.id]}
                    onSaveAdvice={saveHealthAdvice}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* Modals */}
        <MemberModal
          isOpen={memberModalOpen}
          editingMember={editingMember}
          onClose={() => {
            setMemberModalOpen(false);
            setEditingMember(null);
          }}
          onSave={async (data) => {
            if (editingMember) {
              await updateMember(editingMember.id, data);
            } else {
              const newId = await addMember(data);
              if (newId) setSelectedMemberId(newId);
            }
          }}
        />

        <CheckupModal
          isOpen={checkupModalOpen}
          members={members}
          defaultMemberId={selectedMember?.id || ''}
          onClose={() => setCheckupModalOpen(false)}
          onSave={async (data) => {
            await addCheckup(data);
            setSelectedMemberId(data.memberId);
          }}
        />

        <PdfExportModal
          isOpen={pdfModalOpen}
          members={members}
          selectedMemberId={selectedMember?.id || ''}
          allCheckups={checkups}
          adviceByMember={adviceByMember}
          accountName={user.displayName || user.email || 'Keluarga'}
          onClose={() => setPdfModalOpen(false)}
        />
      </div>
    </MotionConfig>
  );
}
