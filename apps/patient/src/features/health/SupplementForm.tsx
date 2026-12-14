import { useState } from 'react';
import { ApiError } from '@medx/app-kit';
import { useTranslation } from '@medx/i18n';
import { Badge, Button, Card } from '@medx/ui';
import { useCurrentPatient } from '@medx/app-kit';
import { fieldErrorsFromMutationError, useLogSupplement } from './queries';
import { NS } from './strings';

export function SupplementForm() {
  const { t } = useTranslation(NS);
  const patient = useCurrentPatient();
  const mutation = useLogSupplement();
  const [barcode, setBarcode] = useState('');
  const [text, setText] = useState('');
  const [sent, setSent] = useState(false);
  const errors = mutation.isError ? fieldErrorsFromMutationError(mutation.error) : {};

  return (
    <Card title={t('supplementTitle')}>
      <p className="mx-sm mx-muted" style={{ marginBlockStart: 0 }}>
        {t('supplementHint')}
      </p>
      {sent ? (
        <Badge tone="normal" icon="check">
          {t('supplementSent')}
        </Badge>
      ) : (
        <form
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
          onSubmit={(e) => {
            e.preventDefault();
            setSent(false);
            mutation.mutate(
              { barcode: barcode.trim() || undefined, text: text.trim() },
              {
                onSuccess: () => {
                  setSent(true);
                  setBarcode('');
                  setText('');
                },
              },
            );
          }}
        >
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span className="mx-sm">{t('supplementText')}</span>
            <input
              style={{ minHeight: 44, padding: '10px 12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--line-strong)' }}
              value={text}
              onChange={(ev) => setText(ev.target.value)}
              required
              aria-invalid={!!errors.free_text_botanical}
              aria-describedby={errors.free_text_botanical ? 'supplement-text-err' : undefined}
            />
            {errors.free_text_botanical ? (
              <span id="supplement-text-err" className="mx-sm" role="alert" style={{ color: 'var(--critical)' }}>
                {errors.free_text_botanical}
              </span>
            ) : null}
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span className="mx-sm">{t('supplementBarcode')}</span>
            <input
              style={{ minHeight: 44, padding: '10px 12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--line-strong)' }}
              value={barcode}
              onChange={(ev) => setBarcode(ev.target.value)}
              inputMode="numeric"
            />
          </label>
          {mutation.isError && !(mutation.error instanceof ApiError) ? (
            <span className="mx-sm" role="alert" style={{ color: 'var(--critical)' }}>
              {mutation.error instanceof Error ? mutation.error.message : String(mutation.error)}
            </span>
          ) : null}
          <Button type="submit" style={{ minHeight: 44 }} disabled={mutation.isPending || !patient.data?.patient_id}>
            {t('supplementSubmit')}
          </Button>
        </form>
      )}
    </Card>
  );
}