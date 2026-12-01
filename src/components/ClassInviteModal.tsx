import React, { useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Link2,
  QrCode,
  Sparkles,
  X,
} from 'lucide-react';
import { buildInviteUrl, useInviteBaseUrl } from '../utils/inviteUrl';

interface ClassInviteModalProps {
  isOpen: boolean;
  classCode?: string;
  teacherName?: string;
  onClose: () => void;
  onCreateTeacherAccount?: () => void;
}

export const ClassInviteModal: React.FC<ClassInviteModalProps> = ({
  isOpen,
  classCode,
  teacherName,
  onClose,
  onCreateTeacherAccount,
}) => {
  const {
    activeBaseUrl,
    currentOrigin,
    sharedOrigin,
    isPreviewDevHost,
    sharedOriginLive,
    isTargetingPrivateDev,
    customBaseUrl,
    setCustomBaseUrl,
    selectedTarget,
    setSelectedTarget,
  } = useInviteBaseUrl();

  const [linkMode, setLinkMode] = useState<'class' | 'general'>(
    classCode ? 'class' : 'general'
  );
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [customDraft, setCustomDraft] = useState(customBaseUrl);
  const [showDomainEditor, setShowDomainEditor] = useState(false);
  const qrWrapperRef = useRef<HTMLDivElement | null>(null);

  const effectiveMode = classCode ? linkMode : 'general';

  const inviteUrl = useMemo(
    () =>
      buildInviteUrl(
        activeBaseUrl,
        effectiveMode === 'class' ? classCode : undefined
      ),
    [activeBaseUrl, effectiveMode, classCode]
  );

  if (!isOpen) return null;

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
    if (!classCode) return;
    try {
      await navigator.clipboard.writeText(classCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Ignore
    }
  };

  const handleSaveCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomBaseUrl(customDraft);
    setShowDomainEditor(false);
  };

  const handleDownloadPng = () => {
    const svgEl = qrWrapperRef.current?.querySelector('svg');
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
      const footerText =
        effectiveMode === 'class' && classCode
          ? `Код класса: ${classCode}`
          : 'Быстрая регистрация ученика';
      ctx.fillText(footerText, canvasSize / 2, offsetY + qrSize + 62);

      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download =
        effectiveMode === 'class' && classCode
          ? `smysloteka-qr-${classCode}.png`
          : 'smysloteka-student-qr.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-[2px] p-4"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg shadow-xl relative max-h-[92vh] overflow-y-auto">
        <div className="bg-gradient-to-br from-indigo-900 via-indigo-800 to-sky-700 text-white px-6 py-5 rounded-t-2xl">
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно QR-кода"
            className="absolute top-4 right-4 w-9 h-9 inline-flex items-center justify-center rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-200 mb-1">
            <QrCode className="w-4 h-4" />
            <span>Вход на урок за 10 секунд</span>
          </div>
          <h2 id="invite-modal-title" className="font-editorial text-2xl font-bold text-white pr-8">
            QR-код и ссылка для учеников
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-indigo-100">
            Покажите QR-код на доске или отправьте ссылку в чат класса — ученик сразу попадёт на сайт.
          </p>
        </div>

        <div className="p-6 space-y-5">
          {classCode && (
            <div className="grid grid-cols-2 p-1 bg-slate-100 border border-slate-200 rounded-xl">
              <button
                type="button"
                onClick={() => setLinkMode('class')}
                className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors ${
                  effectiveMode === 'class'
                    ? 'bg-white text-indigo-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                В мой класс ({classCode})
              </button>
              <button
                type="button"
                onClick={() => setLinkMode('general')}
                className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors ${
                  effectiveMode === 'general'
                    ? 'bg-white text-indigo-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Общий вход (без кода)
              </button>
            </div>
          )}

          {/* Public Access Status & URL Target Switcher */}
          {isTargetingPrivateDev ? (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 space-y-2.5 text-xs text-amber-950">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold text-amber-950">
                    Сейчас сайт открыт в закрытом предпросмотре (ais-dev)
                  </p>
                  <p className="text-amber-900 leading-relaxed">
                    По адресу <span className="font-mono">ais-dev</span> телефоны учеников увидят экран входа Google. Чтобы дети сразу открывали сайт без Google-аккаунта, нажмите <strong>Share (Поделиться)</strong> или <strong>Deploy</strong> в правом верхнем углу AI Studio — и переключите QR-код на публичную ссылку.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {sharedOrigin && (
                  <button
                    type="button"
                    onClick={() => setSelectedTarget('shared')}
                    className="px-3 py-1.5 rounded-lg font-semibold bg-amber-600 hover:bg-amber-700 text-white transition-colors"
                  >
                    {sharedOriginLive
                      ? 'Включить публичную ссылку (ais-pre)'
                      : 'Поставить ссылку Share (ais-pre)'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowDomainEditor((v) => !v)}
                  className="px-3 py-1.5 rounded-lg font-semibold bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 transition-colors"
                >
                  Указать свой адрес сайта
                </button>
              </div>
            </div>
          ) : selectedTarget === 'shared' && !sharedOriginLive ? (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-amber-950">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  Ссылка <span className="font-mono">ais-pre-...</span> пока отвечает <strong>404</strong>, потому что приложение ещё не опубликовано. Нажмите <strong>Deploy</strong> или <strong>Share</strong> в правом верхнем углу AI Studio, либо вставьте готовую публичную ссылку.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowDomainEditor((v) => !v)}
                className="font-semibold text-amber-900 underline shrink-0"
              >
                Изменить
              </button>
            </div>
          ) : (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-emerald-950">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>QR-код ведёт на публичный адрес сайта для учеников.</span>
              </div>
              <button
                type="button"
                onClick={() => setShowDomainEditor((v) => !v)}
                className="font-semibold text-emerald-800 underline shrink-0"
              >
                Изменить
              </button>
            </div>
          )}

          {showDomainEditor && (
            <form
              onSubmit={handleSaveCustomUrl}
              className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5"
            >
              <label
                htmlFor="custom-public-url"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
              >
                <Globe className="w-3.5 h-3.5 text-indigo-700" />
                <span>Адрес опубликованного сайта (из кнопки Share или Deploy)</span>
              </label>
              <div className="flex gap-2">
                <input
                  id="custom-public-url"
                  type="text"
                  value={customDraft}
                  onChange={(e) => setCustomDraft(e.target.value)}
                  placeholder="https://ais-pre-..."
                  className="flex-1 min-w-0 px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors"
                >
                  Применить
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                {isPreviewDevHost && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomDraft('');
                      setCustomBaseUrl('');
                      setSelectedTarget('current');
                      setShowDomainEditor(false);
                    }}
                    className="underline hover:text-slate-800"
                  >
                    Вернуть текущий ({currentOrigin.replace(/^https?:\/\//, '').slice(0, 26)}…)
                  </button>
                )}
                {sharedOrigin && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomDraft(sharedOrigin);
                      setCustomBaseUrl(sharedOrigin);
                      setShowDomainEditor(false);
                    }}
                    className="underline hover:text-slate-800"
                  >
                    Подставить ais-pre адрес
                  </button>
                )}
              </div>
            </form>
          )}

          {/* Scannable QR Box */}
          <div className="flex flex-col items-center bg-gradient-to-br from-slate-50 to-indigo-50/70 border border-indigo-200 rounded-2xl p-6 space-y-3">
            <div
              ref={qrWrapperRef}
              className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm"
            >
              <QRCodeSVG
                value={inviteUrl}
                size={224}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#0F172A"
                includeMargin={true}
              />
            </div>

            {effectiveMode === 'class' && classCode ? (
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                <span className="text-slate-600">
                  {teacherName ? `Учитель: ${teacherName} · ` : ''}Код класса:
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-100 hover:bg-indigo-200 text-indigo-900 font-mono font-bold transition-colors"
                >
                  <span>{classCode}</span>
                  {copiedCode ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-600 text-center">
                Свободная регистрация и вход для любого ученика 5–9 класса
              </p>
            )}
          </div>

          {/* Direct Link Copy Box */}
          <div className="space-y-2">
            <label
              htmlFor="invite-url-input"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
            >
              <Link2 className="w-3.5 h-3.5 text-indigo-700" />
              <span>Прямая ссылка для чата или электронного дневника</span>
            </label>
            <div className="flex gap-2">
              <input
                id="invite-url-input"
                type="text"
                readOnly
                value={inviteUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 min-w-0 px-3 py-2 text-xs font-mono text-slate-800 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-700"
              />
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-indigo-700 to-sky-600 hover:from-indigo-800 hover:to-sky-700 rounded-xl transition-all whitespace-nowrap shrink-0 shadow-sm"
              >
                {copiedUrl ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Скопировано</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Копировать</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Actions Row */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadPng}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Скачать PNG</span>
              </button>
              <a
                href={inviteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Проверить ссылку</span>
              </a>
            </div>

            {!classCode && onCreateTeacherAccount && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onCreateTeacherAccount();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>QR с кодом класса</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
