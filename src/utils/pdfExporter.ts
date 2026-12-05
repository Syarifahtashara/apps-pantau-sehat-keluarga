import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { FamilyMember, HealthAdvice, HealthCheckup } from '../types/health';
import {
  evaluateBmi,
  evaluateCheckupAll,
  evaluateMemberOverallStatus,
  formatIndonesianDate,
} from './healthEvaluators';

interface PdfExportOptions {
  members: FamilyMember[];
  allCheckups: HealthCheckup[];
  adviceByMember: Record<string, HealthAdvice>;
  includeAiAdvice: boolean;
  accountName: string;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [248, 250, 252];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [r, g, b];
}

/**
 * Draws a crisp high-resolution Excel-style Line Chart onto an offscreen canvas and returns PNG DataURL.
 */
function renderTrendChartImage(
  title: string,
  labels: string[],
  series: { name: string; color: string; values: (number | null)[] }[]
): string {
  const width = 920;
  const height = 340;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, width - 2, height - 2);

  // Title
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(title, 24, 30);

  // Legend
  let lx = 24;
  ctx.font = '12px sans-serif';
  for (const s of series) {
    ctx.fillStyle = s.color;
    ctx.fillRect(lx, 44, 14, 4);
    ctx.fillStyle = '#334155';
    ctx.fillText(s.name, lx + 20, 50);
    lx += ctx.measureText(s.name).width + 44;
  }

  const padL = 58;
  const padR = 28;
  const padT = 70;
  const padB = 46;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const allVals = series.flatMap((s) => s.values.filter((v): v is number => v !== null));
  if (allVals.length === 0 || labels.length === 0) {
    ctx.fillStyle = '#64748B';
    ctx.font = '13px sans-serif';
    ctx.fillText('Belum ada data pengukuran untuk grafik ini.', padL, padT + plotH / 2);
    return canvas.toDataURL('image/png');
  }

  const rawMin = Math.min(...allVals);
  const rawMax = Math.max(...allVals);
  const span = Math.max(10, rawMax - rawMin);
  const minVal = Math.max(0, Math.floor(rawMin - span * 0.15));
  const maxVal = Math.ceil(rawMax + span * 0.15);

  // Grid lines
  const gridSteps = 4;
  ctx.font = '11px monospace';
  for (let i = 0; i <= gridSteps; i++) {
    const ratio = i / gridSteps;
    const y = padT + plotH - ratio * plotH;
    const val = Math.round((minVal + ratio * (maxVal - minVal)) * 10) / 10;

    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(padL + plotW, y);
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.textAlign = 'right';
    ctx.fillText(String(val), padL - 8, y + 4);
  }

  // X Axis labels
  ctx.textAlign = 'center';
  const count = labels.length;
  const stepX = count > 1 ? plotW / (count - 1) : 0;
  const labelStride = Math.max(1, Math.ceil(count / 8));
  for (let i = 0; i < count; i++) {
    if (i % labelStride !== 0 && i !== count - 1) continue;
    const x = count === 1 ? padL + plotW / 2 : padL + i * stepX;
    ctx.fillStyle = '#475569';
    ctx.fillText(labels[i], x, padT + plotH + 20);
  }

  // Lines & points
  for (const s of series) {
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;

    for (let i = 0; i < count; i++) {
      const v = s.values[i];
      if (v === null) continue;
      const x = count === 1 ? padL + plotW / 2 : padL + i * stepX;
      const y = padT + plotH - ((v - minVal) / (maxVal - minVal || 1)) * plotH;
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();

    for (let i = 0; i < count; i++) {
      const v = s.values[i];
      if (v === null) continue;
      const x = count === 1 ? padL + plotW / 2 : padL + i * stepX;
      const y = padT + plotH - ((v - minVal) / (maxVal - minVal || 1)) * plotH;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  return canvas.toDataURL('image/png');
}

/**
 * Draws a Category-Colored Bar Chart onto an offscreen canvas and returns PNG DataURL.
 */
function renderColoredBarChartImage(
  title: string,
  bars: { label: string; value: number | null; color: string; status: string }[]
): string {
  const width = 920;
  const height = 320;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, width - 2, height - 2);

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(title, 24, 30);

  const validBars = bars.filter((b) => b.value !== null);
  const padL = 56;
  const padR = 24;
  const padT = 56;
  const padB = 48;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  if (validBars.length === 0) {
    ctx.fillStyle = '#64748B';
    ctx.font = '13px sans-serif';
    ctx.fillText('Belum ada data pengukuran.', padL, padT + plotH / 2);
    return canvas.toDataURL('image/png');
  }

  const maxVal = Math.max(...validBars.map((b) => b.value!)) * 1.15;

  for (let i = 0; i <= 4; i++) {
    const ratio = i / 4;
    const y = padT + plotH - ratio * plotH;
    const val = Math.round(ratio * maxVal * 10) / 10;
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(padL + plotW, y);
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.font = '11px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(String(val), padL - 8, y + 4);
  }

  const slotW = plotW / validBars.length;
  const barW = Math.min(48, slotW * 0.58);

  validBars.forEach((b, i) => {
    const xCenter = padL + i * slotW + slotW / 2;
    const barH = ((b.value! / (maxVal || 1)) * plotH);
    const y = padT + plotH - barH;

    ctx.fillStyle = b.color;
    ctx.fillRect(xCenter - barW / 2, y, barW, barH);

    // Value label above bar
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(b.value), xCenter, y - 6);

    // Date label below
    if (validBars.length <= 10 || i % Math.ceil(validBars.length / 8) === 0) {
      ctx.fillStyle = '#475569';
      ctx.font = '10px sans-serif';
      ctx.fillText(b.label, xCenter, padT + plotH + 18);
    }
  });

  return canvas.toDataURL('image/png');
}

/**
 * Draws Family Comparison Pie Chart onto an offscreen canvas.
 */
function renderFamilyPieChartImage(
  members: FamilyMember[],
  allCheckups: HealthCheckup[]
): string {
  const width = 920;
  const height = 340;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, width - 2, height - 2);

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('Perbandingan Kondisi Kesehatan Antar Anggota Keluarga (Grafik Lingkaran)', 24, 32);

  const slices = members.map((m) => {
    const mChecks = allCheckups.filter((c) => c.memberId === m.id);
    const latest = mChecks.length > 0 ? mChecks[mChecks.length - 1] : undefined;
    const st = evaluateMemberOverallStatus(m, latest);
    return {
      name: m.name,
      sub: `${m.gender}, ${m.age} thn`,
      score: st.measuredCount > 0 ? st.healthScore : 15,
      rawScore: st.healthScore,
      measuredCount: st.measuredCount,
      label: st.categoryLabel,
      color: st.color,
    };
  });

  const total = slices.reduce((acc, s) => acc + s.score, 0) || 1;
  const cx = 180;
  const cy = 188;
  const r = 110;
  let angle = -Math.PI / 2;

  for (const s of slices) {
    const sweep = (s.score / total) * Math.PI * 2;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, angle, angle + sweep);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.stroke();
    angle += sweep;
  }

  // Legend table on right
  let ly = 80;
  for (const s of slices) {
    ctx.fillStyle = s.color;
    ctx.fillRect(350, ly - 11, 14, 14);
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${s.name} (${s.sub})`, 374, ly);

    ctx.fillStyle = '#475569';
    ctx.font = '12px sans-serif';
    const scoreText = s.measuredCount > 0 ? `Skor ${s.rawScore}% · ${s.label}` : s.label;
    ctx.fillText(scoreText, 374, ly + 17);
    ly += 42;
    if (ly > height - 20) break;
  }

  return canvas.toDataURL('image/png');
}

export function exportHealthReportPdf({
  members,
  allCheckups,
  adviceByMember,
  includeAiAdvice,
  accountName,
}: PdfExportOptions) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 14;
  const usableW = pageW - margin * 2;

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('Laporan Pantau Sehat Keluarga', margin, 13);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  const todayStr = formatIndonesianDate(new Date().toISOString().slice(0, 10));
  doc.text(
    `Akun: ${accountName}  |  Dicetak: ${todayStr}  |  Total Anggota: ${members.length} orang`,
    margin,
    21
  );

  let yPos = 36;

  // If >1 members, include Family Comparison Pie Chart at top
  if (members.length > 1) {
    const pieImg = renderFamilyPieChartImage(members, allCheckups);
    doc.addImage(pieImg, 'PNG', margin, yPos, usableW, usableW * (340 / 920));
    yPos += usableW * (340 / 920) + 8;
  }

  members.forEach((member, mIndex) => {
    if (mIndex > 0) {
      doc.addPage();
      yPos = 16;
    }

    const memberChecks = allCheckups
      .filter((c) => c.memberId === member.id)
      .slice()
      .sort((a, b) => a.checkDate.localeCompare(b.checkDate));

    const latest = memberChecks[memberChecks.length - 1];
    const bmiMeta = evaluateBmi(latest?.weightKg, member.heightCm, member.gender, member.age);

    // Member Profile Card
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(margin, yPos, usableW, 26, 2, 2, 'FD');

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text(
      `${mIndex + 1}. ${member.name}${member.relation ? ` (${member.relation})` : ''}`,
      margin + 4,
      yPos + 7
    );

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(
      `Jenis Kelamin: ${member.gender}  |  Usia: ${member.age} thn  |  Tinggi: ${member.heightCm} cm  |  Berat Ideal: ${bmiMeta.idealWeightMin}–${bmiMeta.idealWeightMax} kg`,
      margin + 4,
      yPos + 14
    );

    const historyText =
      member.medicalHistory.length > 0 ? member.medicalHistory.join(', ') : 'Tidak ada';
    doc.text(`Riwayat Penyakit: ${historyText}`.slice(0, 105), margin + 4, yPos + 21);

    yPos += 32;

    if (memberChecks.length === 0) {
      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139);
      doc.text('Belum ada catatan pemeriksaan untuk anggota keluarga ini.', margin, yPos + 6);
      return;
    }

    // Charts for this member
    const labels = memberChecks.map((c) => formatIndonesianDate(c.checkDate));

    // Chart 1: Blood Pressure & Heart Rate Line Trend
    const bpLineImg = renderTrendChartImage(
      `Grafik Tren Tekanan Darah & Detak Jantung — ${member.name}`,
      labels,
      [
        { name: 'Sistolik (mmHg)', color: '#0F172A', values: memberChecks.map((c) => c.systolic ?? null) },
        { name: 'Diastolik (mmHg)', color: '#2563EB', values: memberChecks.map((c) => c.diastolic ?? null) },
        { name: 'Heart Rate (bpm)', color: '#DB2777', values: memberChecks.map((c) => c.heartRate ?? null) },
      ]
    );

    if (yPos + usableW * (340 / 920) > 275) {
      doc.addPage();
      yPos = 16;
    }
    doc.addImage(bpLineImg, 'PNG', margin, yPos, usableW, usableW * (340 / 920));
    yPos += usableW * (340 / 920) + 5;

    // Chart 2: Blood Sugar Category-Colored Bar Chart + Cholesterol & Uric Acid Trend
    const sugarBarImg = renderColoredBarChartImage(
      `Grafik Batang Gula Darah (Warna Kategori Indikator) — ${member.name}`,
      memberChecks.map((c) => {
        const ev = evaluateCheckupAll(member, c);
        return {
          label: formatIndonesianDate(c.checkDate),
          value: c.bloodSugar ?? null,
          color: ev.bloodSugar.color,
          status: ev.bloodSugar.shortLabel,
        };
      })
    );

    if (yPos + usableW * (320 / 920) > 275) {
      doc.addPage();
      yPos = 16;
    }
    doc.addImage(sugarBarImg, 'PNG', margin, yPos, usableW, usableW * (320 / 920));
    yPos += usableW * (320 / 920) + 5;

    // Chart 3: Cholesterol, Uric Acid & Weight Trend
    const metaLineImg = renderTrendChartImage(
      `Grafik Tren Kolesterol, Asam Urat (x10) & Berat Badan — ${member.name}`,
      labels,
      [
        { name: 'Kolesterol (mg/dL)', color: '#D97706', values: memberChecks.map((c) => c.cholesterol ?? null) },
        { name: 'Asam Urat x10', color: '#0EA5E9', values: memberChecks.map((c) => (c.uricAcid !== undefined ? Math.round(c.uricAcid * 10) : null)) },
        { name: 'Berat Badan (kg)', color: '#16A34A', values: memberChecks.map((c) => c.weightKg ?? null) },
      ]
    );

    if (yPos + usableW * (340 / 920) > 275) {
      doc.addPage();
      yPos = 16;
    }
    doc.addImage(metaLineImg, 'PNG', margin, yPos, usableW, usableW * (340 / 920));
    yPos += usableW * (340 / 920) + 8;

    // Excel-style Table
    if (yPos > 220) {
      doc.addPage();
      yPos = 16;
    }

    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(`Tabel Riwayat Kesehatan Harian (Format Excel) — ${member.name}`, margin, yPos);
    yPos += 3;

    const tableRows = memberChecks
      .slice()
      .reverse()
      .map((c) => {
        const ev = evaluateCheckupAll(member, c);
        return {
          raw: c,
          evals: ev,
          cells: [
            c.checkDate,
            c.weightKg !== undefined ? `${c.weightKg} kg\n(BMI ${ev.bmi.bmi} · ${ev.bmi.shortLabel})` : '-',
            c.systolic !== undefined && c.diastolic !== undefined
              ? `${c.systolic}/${c.diastolic}${c.heartRate ? ` (${c.heartRate})` : ''}\n${ev.bloodPressure.shortLabel}`
              : '-',
            c.bloodSugar !== undefined ? `${c.bloodSugar} mg/dL\n${ev.bloodSugar.shortLabel}` : '-',
            c.cholesterol !== undefined ? `${c.cholesterol} mg/dL\n${ev.cholesterol.shortLabel}` : '-',
            c.uricAcid !== undefined ? `${c.uricAcid} mg/dL\n${ev.uricAcid.shortLabel}` : '-',
            c.notes || '-',
          ],
        };
      });

    autoTable(doc, {
      startY: yPos,
      margin: { left: margin, right: margin },
      theme: 'grid',
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
        fontSize: 8,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 7.5,
        cellPadding: 2.5,
        lineColor: [203, 213, 225],
        lineWidth: 0.2,
        valign: 'middle',
      },
      head: [[
        'Tanggal',
        'Berat & BMI',
        'Tensi (HR)',
        'Gula Darah',
        'Kolesterol',
        'Asam Urat',
        'Catatan',
      ]],
      body: tableRows.map((r) => r.cells),
      didParseCell: (hookData) => {
        if (hookData.section !== 'body') return;
        const rowMeta = tableRows[hookData.row.index];
        if (!rowMeta) return;
        const ev = rowMeta.evals;
        if (hookData.column.index === 1 && rowMeta.raw.weightKg !== undefined) {
          hookData.cell.styles.fillColor = hexToRgb(ev.bmi.bgColor);
          hookData.cell.styles.textColor = hexToRgb(ev.bmi.textColor);
        } else if (hookData.column.index === 2 && rowMeta.raw.systolic !== undefined) {
          hookData.cell.styles.fillColor = hexToRgb(ev.bloodPressure.bgColor);
          hookData.cell.styles.textColor = hexToRgb(ev.bloodPressure.textColor);
        } else if (hookData.column.index === 3 && rowMeta.raw.bloodSugar !== undefined) {
          hookData.cell.styles.fillColor = hexToRgb(ev.bloodSugar.bgColor);
          hookData.cell.styles.textColor = hexToRgb(ev.bloodSugar.textColor);
        } else if (hookData.column.index === 4 && rowMeta.raw.cholesterol !== undefined) {
          hookData.cell.styles.fillColor = hexToRgb(ev.cholesterol.bgColor);
          hookData.cell.styles.textColor = hexToRgb(ev.cholesterol.textColor);
        } else if (hookData.column.index === 5 && rowMeta.raw.uricAcid !== undefined) {
          hookData.cell.styles.fillColor = hexToRgb(ev.uricAcid.bgColor);
          hookData.cell.styles.textColor = hexToRgb(ev.uricAcid.textColor);
        }
      },
    });

    // Optional AI Recommendations section
    const advice = adviceByMember[member.id];
    if (includeAiAdvice && advice) {
      const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? yPos + 40;
      let ay = finalY + 8;
      if (ay > 240) {
        doc.addPage();
        ay = 16;
      }

      doc.setFontSize(10.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(`Rekomendasi Diet & Olahraga Personal — ${member.name}`, margin, ay);
      ay += 5;

      autoTable(doc, {
        startY: ay,
        margin: { left: margin, right: margin },
        theme: 'grid',
        headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontSize: 8 },
        styles: { fontSize: 8, cellPadding: 3 },
        head: [['Kategori Panduan', 'Rincian Rekomendasi']],
        body: [
          ['Ringkasan Kondisi', advice.summary],
          ['Makanan Dianjurkan', advice.foodsToEat.map((s, i) => `${i + 1}. ${s}`).join('\n')],
          ['Makanan Dihindari', advice.foodsToAvoid.map((s, i) => `${i + 1}. ${s}`).join('\n')],
          ['Olahraga Aman', advice.exercisePlan.map((s, i) => `${i + 1}. ${s}`).join('\n')],
          ['Catatan Medis', advice.warnings.map((s) => `• ${s}`).join('\n')],
        ],
      });
    }
  });

  const fileName =
    members.length === 1
      ? `Laporan_Kesehatan_${members[0].name.replace(/\s+/g, '_')}.pdf`
      : `Laporan_Kesehatan_Keluarga_${new Date().toISOString().slice(0, 10)}.pdf`;

  doc.save(fileName);
}
