import { Camera } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { CameraOff, ScanLine } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n';

/** Сканер QR: веб-камера / камера телефона. На Android сначала запрашивается нативное разрешение. */
export default function QrScanner({ onResult, disabled }: { onResult: (text: string) => void; disabled?: boolean }) {
  const { t } = useI18n();
  const scanner = useRef<Html5Qrcode | null>(null);
  const handled = useRef(false);
  const [running, setRunning] = useState(false);
  const [starting, setStarting] = useState(false);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [error, setError] = useState(false);

  const stop = useCallback(async () => {
    const s = scanner.current;
    scanner.current = null;
    if (s) { try { if (s.isScanning) await s.stop(); s.clear(); } catch { /* already stopped */ } }
    setRunning(false); setStarting(false); setPreviewVisible(false);
  }, []);

  const start = async () => {
    setError(false);
    handled.current = false;
    setStarting(true);
    setPreviewVisible(true);
    try {
      // Показываем контейнер до запуска html5-qrcode: если вызвать start() в display:none,
      // WebView может создать видеопоток с нулевым размером и оставить пустой предпросмотр.
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      if (Capacitor.isNativePlatform()) {
        const p = await Camera.requestPermissions({ permissions: ['camera'] });
        if (p.camera !== 'granted') throw new Error('denied');
      }
      const options = { verbose: false, formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE] };
      const scanConfig = { fps: 10, qrbox: (w: number, h: number) => { const side = Math.floor(Math.min(w, h) * 0.78); return { width: side, height: side }; } };
      const onScan = (text: string) => { if (handled.current) return; handled.current = true; void stop(); onResult(text); };
      let s = new Html5Qrcode('qr-reader', options);
      scanner.current = s;
      try {
        await s.start({ facingMode: 'environment' }, scanConfig, onScan, () => undefined);
      } catch (firstError) {
        try { if (s.isScanning) await s.stop(); s.clear(); } catch { /* startup did not complete */ }
        const cameras = await Html5Qrcode.getCameras();
        const camera = cameras.find((item) => /back|rear|environment|задн/i.test(item.label)) ?? cameras[0];
        if (!camera) throw firstError;
        s = new Html5Qrcode('qr-reader', options);
        scanner.current = s;
        await s.start(camera.id, scanConfig, onScan, () => undefined);
      }
      setRunning(true);
    } catch {
      scanner.current = null;
      setError(true);
      setRunning(false); setPreviewVisible(false);
    } finally {
      setStarting(false);
    }
  };

  useEffect(() => () => { void stop(); }, [stop]);

  return (
    <div className="space-y-3">
      <div className={`overflow-hidden rounded-xl bg-ink ${previewVisible ? '' : 'hidden'}`}><div id="qr-reader" className="w-full" /></div>
      {!previewVisible && (
        <div className="grid place-items-center gap-2 rounded-xl border-2 border-dashed border-brand-200 bg-brand-50 py-10 text-brand-700">
          <ScanLine className="h-10 w-10" /> <span className="text-sm font-bold">{t('sc.camera')}</span>
        </div>
      )}
      {error && <div role="alert" className="flex items-start gap-2 rounded-lg border border-brand-200 bg-brand-50 p-3 text-sm text-bad"><CameraOff className="mt-0.5 h-4 w-4 shrink-0" />{t('sc.cameraError')}</div>}
      {running
        ? <button className="btn-ghost w-full" onClick={() => void stop()}>{t('sc.stopCam')}</button>
        : <button className="btn-primary w-full" disabled={disabled || starting} onClick={() => void start()}>{t('sc.startCam')}</button>}
    </div>
  );
}

