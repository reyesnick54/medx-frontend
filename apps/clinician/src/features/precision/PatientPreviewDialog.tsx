import { useEffect, useId, useRef, type ReactNode } from 'react';
import { QueryState, unwrap, useApp } from '@medx/app-kit';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@medx/i18n';
import { Badge, Button } from '@medx/ui';
import { NS } from './strings';
import type { PatientExplanationLocale, PatientPrecisionView } from './types';

export function PatientPreviewDialog({ caseId, open, onClose }: { caseId: string; open: boolean; onClose: () => void }) {
  const { api, locale } = useApp();
  const { t } = useTranslation(NS);
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const previewQuery = useQuery({
    queryKey: ['precision', caseId, 'patient-preview', locale],
    queryFn: async () =>
      (await unwrap(
        api.GET('/api/medical/precision/cases/{case_id}/patient', {
          params: { path: { case_id: caseId }, query: { locale } },
        }),
      )) as PatientPrecisionView,
    enabled: open,
    retry: false,
  });

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="mx-card"
      style={{ maxWidth: 'min(560px, 92vw)', border: 'none', padding: 0 }}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={onClose}
    >
      <DialogBody>
        <header style={{ padding: '16px 20px', borderBlockEnd: '1px solid var(--mx-border)' }}>
          <h2 id={titleId} className="mx-h3" style={{ margin: 0 }}>
            {t('previewTitle')}
          </h2>
        </header>
        <div style={{ padding: '16px 20px', overflow: 'auto', flex: 1, maxHeight: 'min(60vh, 520px)' }}>
          <QueryState query={previewQuery} label={t('loadingPreview')}>
            {(data) => <PatientPreviewBody view={data} />}
          </QueryState>
        </div>
        <footer style={{ padding: '12px 20px', display: 'flex', justifyContent: 'flex-end' }}>
          <Button type="button" onClick={onClose}>
            {t('previewClose')}
          </Button>
        </footer>
      </DialogBody>
    </dialog>
  );
}

function PatientPreviewBody({ view }: { view: PatientPrecisionView }) {
  const exp = view.explanation;
  return (
    <article className="mx-stack" style={{ gap: 12 }}>
      <Badge tone={view.clinician_approved ? 'normal' : 'warning'} icon={view.clinician_approved ? 'check' : undefined}>
        {view.draft_notice}
      </Badge>
      <p className="mx-lead" style={{ margin: 0 }}>
        {exp.headline}
      </p>
      {exp.proven.length ? (
        <section>
          <h3 className="mx-sm" style={{ marginBlockEnd: 6 }}>
            Proven
          </h3>
          <ul className="mx-sm">
            {exp.proven.map((line: string) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      ) : null}
      {exp.options_plain?.length ? (
        <section>
          <h3 className="mx-sm" style={{ marginBlockEnd: 6 }}>
            Options
          </h3>
          <ul className="mx-sm">
            {exp.options_plain.map((o: PatientExplanationLocale['options_plain'][number]) => (
              <li key={o.route_id}>
                <b>{o.title}</b> — {o.status}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <p className="mx-sm mx-muted" style={{ margin: 0 }}>
        {exp.approval_required_notice}
      </p>
    </article>
  );
}

function DialogBody({ children }: { children: ReactNode }) {
  return <div style={{ display: 'flex', flexDirection: 'column', maxHeight: 'min(80vh, 640px)' }}>{children}</div>;
}