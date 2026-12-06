import { Download, Share2, X } from 'lucide-react';
import { useEffect, useState, type RefObject } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  renderShareCardBlob,
  renderShareCardDataUrl,
  type ShareCardPayload,
} from '../utils/shareCard';

interface ShareCardModalProps {
  dialogRef: RefObject<HTMLDialogElement | null>;
  payload: ShareCardPayload;
}

export function ShareCardModal({ dialogRef, payload }: ShareCardModalProps) {
  const { t } = useLanguage();
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const canWebShare =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function';

  useEffect(() => {
    setPreviewUrl(renderShareCardDataUrl(payload));
  }, [payload]);

  const handleDownload = () => {
    const url = renderShareCardDataUrl(payload);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'wattflow-story.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleNativeShare = async () => {
    const blob = await renderShareCardBlob(payload);
    if (!blob) return;
    const file = new File([blob], 'wattflow-story.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({
        title: 'WattFlow',
        files: [file],
      });
    } else {
      handleDownload();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="share-dialog-title"
      className="wf-dialog"
    >
      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="share-dialog-title"
            className="text-base font-bold text-[var(--text-primary)]"
          >
            {t.progress.shareModalTitle}
          </h2>
          <button
            type="button"
            autoFocus
            onClick={() => dialogRef.current?.close()}
            aria-label={t.progress.closeBtn}
            className="wf-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {previewUrl && (
          <div className="mx-auto w-44 max-w-full border-y border-[var(--rule)] bg-[var(--bg-app)] sm:w-52">
            <img
              src={previewUrl}
              alt={t.progress.shareModalTitle}
              width={1080}
              height={1920}
              className="aspect-[9/16] h-auto w-full object-contain"
            />
          </div>
        )}

        <div className={`grid gap-2.5 border-t border-[var(--rule)] pt-4 ${canWebShare ? 'grid-cols-2' : 'grid-cols-1'}`}>
          <button
            type="button"
            onClick={handleDownload}
            className="wf-btn flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--accent-volt)] px-3 text-sm font-bold text-[var(--accent-volt-ink)]"
          >
            <Download className="h-4 w-4" />
            <span>{t.progress.downloadPngBtn}</span>
          </button>
          {canWebShare && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="wf-btn flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--bg-elevated)] px-3 text-sm font-semibold text-[var(--text-primary)]"
            >
              <Share2 className="h-4 w-4" />
              <span>{t.progress.shareNativeBtn}</span>
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
