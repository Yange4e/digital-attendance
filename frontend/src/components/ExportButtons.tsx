import { FileSpreadsheet, FileText, Loader2, Printer } from 'lucide-react';
import { useState } from 'react';
import { useI18n } from '../i18n';
import type { ExportMeta } from '../lib/export';
import { Row } from '../lib/types';
import { ErrorNote } from './ui';

interface Props { getRows: () => Promise<Row[]>; meta: () => ExportMeta }

export default function ExportButtons({ getRows, meta }: Props) {
  const { t } = useI18n();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);

  const run = (kind: 'xlsx' | 'csv' | 'pdf') => async () => {
    setBusy(kind); setError(null);
    try {
      const rows = await getRows();
      const m = meta();
      const { exportCsv, exportPdf, exportXlsx } = await import('../lib/export'); // тяжёлые библиотеки грузятся только при экспорте
      if (kind === 'xlsx') await exportXlsx(rows, t, m);
      else if (kind === 'csv') await exportCsv(rows, t, m);
      else await exportPdf(rows, t, m);
    } catch (e) { setError(e); } finally { setBusy(null); }
  };
  const Btn = ({ k, icon: Icon, label }: { k: 'xlsx' | 'csv' | 'pdf'; icon: typeof FileText; label: string }) => (
    <button className="btn-ghost" disabled={!!busy} onClick={run(k)}>
      {busy === k ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />} {label}
    </button>
  );
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Btn k="xlsx" icon={FileSpreadsheet} label={t('ex.xlsx')} />
        <Btn k="csv" icon={FileText} label={t('ex.csv')} />
        <Btn k="pdf" icon={Printer} label={t('ex.pdf')} />
      </div>
      <ErrorNote error={error} />
    </div>
  );
}
