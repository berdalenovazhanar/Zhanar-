import React, { useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Link2,
  Maximize2,
  QrCode,
} from 'lucide-react';
import { buildInviteUrl, useInviteBaseUrl } from '../utils/inviteUrl';

interface TeacherQrGeneratorProps {
  classCode?: string;
  teacherName?: string;
  isTeacherAuthenticated: boolean;
  onOpenFullScreenModal: () => void;
  onRegisterTeacher?: () => void;
}

export const TeacherQrGenerator: React.FC<TeacherQrGeneratorProps> = ({
  classCode,
  teacherName,
  isTeacherAuthenticated,
  onOpenFullScreenModal,
  onRegisterTeacher,
}) => {
  const { activeBaseUrl, isTargetingPrivateDev } = useInviteBaseUrl();
  const [customClassInput, setCustomClassInput] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const qrContainerRef = useRef<HTMLDivElement | null>(null);

  const effectiveClassCode = useMemo(() => {
    if (isTeacherAuthenticated && classCode) {
      return classCode.trim().toUpperCase();
    }
    const typed = customClassInput.trim().toUpperCase();
    return typed || undefined;
  }, [isTeacherAuthenticated, classCode, customClassInput]);

  const inviteUrl = useMemo(
    () => buildInviteUrl(activeBaseUrl, effectiveClassCode),
    [activeBaseUrl, effectiveClassCode]
  );

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleCopyCode = async () => {
    if (!effectiveClassCode) return;
    try {
      await navigator.clipboard.writeText(effectiveClassCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Ignore
    }
  };

  const handleDownloadPng = () => {
    const svgEl = qrContainerRef.current?.querySelector('svg');
    if (!svgEl) return;

    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svgEl);
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.onload = () => {
      const canvasSize = 840;
      const qrSize = 620;
      const canvas = document.createElement('canvas');
      canvas.width = canvasSize;
      canvas.height = canvasSize + 100;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        return;
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#312E81';
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Смыслотека · Вход для учеников', canvasSize / 2, 58);

      const offsetX = (canvasSize - qrSize) / 2;
      const offsetY = 92;
      ctx.drawImage(img, offsetX, offsetY, qrSize, qrSize);

      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 30px monospace';
      const footerText = effectiveClassCode
        ? `Код класса: ${effectiveClassCode}`
        : 'Быстрая регистрация ученика';
      ctx.fillText(footerText, canvasSize / 2, offsetY + qrSize + 62);

      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = effectiveClassCode
        ? `smysloteka-qr-${effectiveClassCode}.png`
        : 'smysloteka-student-qr.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  return (
    <section
      aria-label="QR-генератор для учителей"
      className="bg-white border border-indigo-200 rounded-2xl p-5 sm:p-6 shadow-sm"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left: Live QR Code Preview */}
        <div className="lg:col-span-4 flex flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-indigo-50/70 border border-indigo-200 rounded-2xl p-5 space-y-3">
          <div
            ref={qrContainerRef}
            className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-xs"
          >
            <QRCodeSVG
              value={inviteUrl}
              size={168}
              level="M"
              bgColor="#FFFFFF"
              fgColor="#0F172A"
              includeMargin={true}
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
            {effectiveClassCode ? (
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-100 hover:bg-indigo-200 text-indigo-900 font-mono font-bold transition-colors"
              >
                <span>Класс: {effectiveClassCode}</span>
                {copiedCode ? (
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            ) : (
              <span className="text-slate-600 font-medium">
                Общий вход для учеников
              </span>
            )}
          </div>
        </div>

        {/* Right: Controls, Current Class Link & Actions */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-800">
                <QrCode className="w-4 h-4" />
                <span>QR-генератор для текущего класса</span>
              </div>
              <h2 className="mt-1 text-lg font-bold text-slate-900">
                {isTeacherAuthenticated && effectiveClassCode
                  ? `Приглашение в ваш класс ${effectiveClassCode}`
                  : 'Генератор QR-кода и ссылки для учеников'}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
                {isTeacherAuthenticated && effectiveClassCode
                  ? `Покажите этот QR-код на экране или отправьте ссылку в чат${
                      teacherName ? ` (${teacherName})` : ''
                    } — ученики сразу попадут на регистрацию с вашим кодом класса.`
                  : 'Войдите как учитель, чтобы получить постоянный код своего класса, либо проверьте генерацию QR-кода с тестовым кодом ниже.'}
              </p>
            </div>

            {!isTeacherAuthenticated && onRegisterTeacher && (
              <button
                type="button"
                onClick={onRegisterTeacher}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-indigo-800 hover:bg-indigo-900 rounded-xl transition-colors whitespace-nowrap shrink-0 self-start"
              >
                Создать класс учителя
              </button>
            )}
          </div>

          {!isTeacherAuthenticated && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="qr-custom-class-code"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Код класса (для ссылки вида ?join=КОД)
                </label>
                <input
                  id="qr-custom-class-code"
                  type="text"
                  value={customClassInput}
                  onChange={(e) => setCustomClassInput(e.target.value.toUpperCase())}
                  placeholder="Например: 7Б-A4F1 (или пусто для общего входа)"
                  className="w-full px-3 py-2 text-xs font-mono uppercase bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-700"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="teacher-qr-link-output"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
            >
              <Link2 className="w-3.5 h-3.5 text-indigo-700" />
              <span>Сгенерированная ссылка для текущего класса</span>
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="teacher-qr-link-output"
                type="text"
                readOnly
                value={inviteUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 min-w-0 px-3 py-2 text-xs font-mono text-slate-800 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-700"
              />
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-indigo-900 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                {copiedUrl ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                    <span className="text-emerald-800">Скопировано</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Копировать ссылку</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {isTargetingPrivateDev && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2">
              Сейчас сайт работает в закрытом предпросмотре (<span className="font-mono">ais-dev</span>). Для внешнего доступа учеников нажмите кнопку ниже и задайте адрес опубликованного сайта.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onOpenFullScreenModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-indigo-700 to-sky-600 hover:from-indigo-800 hover:to-sky-700 rounded-xl transition-all shadow-sm"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Открыть на весь экран (настроить адрес)</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Скачать QR (PNG)</span>
            </button>

            <a
              href={inviteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Открыть ссылку</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
