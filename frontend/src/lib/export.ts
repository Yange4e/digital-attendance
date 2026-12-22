import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import regularUrl from 'dejavu-fonts-ttf/ttf/DejaVuSans.ttf?url';
import boldUrl from 'dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf?url';
import { TFn } from '../i18n';
import { Row } from './types';

export const UNIVERSITY_HEADER = 'Қорқыт ата атындағы Қызылорда университеті';

export interface ExportMeta { title: string; lines: string[]; filename: string }

const header = (t: TFn) => [t('col.date'), t('col.time'), t('col.group'), t('col.subject'), t('col.sessionType'), t('col.student'), t('col.status'), t('col.distance'), t('col.manual')];
const body = (rows: Row[], t: TFn) =>
  rows.map((r) => [r.date, r.time, r.group, r.subject, t(`type.${r.sessionType}`), r.student, t(`status.${r.status}`), r.distanceM ?? '', r.manual ? '✓' : '']);

const toBase64 = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const fr = new FileReader();
  fr.onload = () => resolve(String(fr.result).split(',')[1] ?? '');
  fr.onerror = () => reject(fr.error);
  fr.readAsDataURL(blob);
});

/** Браузер — обычное скачивание; Android APK — сохранение в кэш и системное окно «Поделиться/Сохранить». */
async function save(blob: Blob, name: string) {
  if (Capacitor.isNativePlatform()) {
    const written = await Filesystem.writeFile({ path: name, data: await toBase64(blob), directory: Directory.Cache });
    await Share.share({ title: name, url: written.uri, dialogTitle: name });
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

function sheet(rows: Row[], t: TFn, meta: ExportMeta) {
  const aoa = [[UNIVERSITY_HEADER], [meta.title], ...meta.lines.map((l) => [l]), [], header(t), ...body(rows, t)];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = [{ wch: 12 }, { wch: 8 }, { wch: 12 }, { wch: 34 }, { wch: 30 }, { wch: 15 }, { wch: 14 }, { wch: 9 }];
  return ws;
}

export async function exportXlsx(rows: Row[], t: TFn, meta: ExportMeta) {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet(rows, t, meta), 'Attendance');
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  await save(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${meta.filename}.xlsx`);
}

export async function exportCsv(rows: Row[], t: TFn, meta: ExportMeta) {
  const csv = XLSX.utils.sheet_to_csv(sheet(rows, t, meta), { FS: ';' });
  await save(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }), `${meta.filename}.csv`);
}

async function font(url: string) {
  const buf = await (await fetch(url)).arrayBuffer();
  let bin = '';
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** PDF с кириллицей/казахскими буквами (встроенный шрифт DejaVu) и официальной шапкой университета. */
export async function exportPdf(rows: Row[], t: TFn, meta: ExportMeta) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.addFileToVFS('DejaVuSans.ttf', await font(regularUrl));
  doc.addFileToVFS('DejaVuSans-Bold.ttf', await font(boldUrl));
  doc.addFont('DejaVuSans.ttf', 'DejaVu', 'normal');
  doc.addFont('DejaVuSans-Bold.ttf', 'DejaVu', 'bold');
  const w = doc.internal.pageSize.getWidth();

  doc.setFont('DejaVu', 'bold').setFontSize(15).text(UNIVERSITY_HEADER, w / 2, 14, { align: 'center' });
  doc.setFontSize(12).text(meta.title, w / 2, 21, { align: 'center' });
  doc.setFont('DejaVu', 'normal').setFontSize(9);
  const info = [...meta.lines, `${t('ex.generated')}: ${new Date().toLocaleString()}`];
  info.forEach((l, i) => doc.text(l, 14, 29 + i * 4.5));

  autoTable(doc, {
    startY: 30 + info.length * 4.5,
    head: [header(t)],
    body: body(rows, t).map((r) => r.map(String)),
    styles: { font: 'DejaVu', fontSize: 8.5, cellPadding: 1.8 },
    headStyles: { fillColor: [10, 31, 68], font: 'DejaVu', fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [244, 247, 252] },
    margin: { left: 14, right: 14 },
  });
  const last = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 40;
  const y = Math.min(last + 14, doc.internal.pageSize.getHeight() - 10);
  doc.setFont('DejaVu', 'normal').setFontSize(10).text(`${t('ex.teacher')}: ____________________`, 14, y);
  await save(doc.output('blob'), `${meta.filename}.pdf`);
}
