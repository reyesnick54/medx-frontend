import { useTranslation } from '@medx/i18n';
import { PageHeader } from '@medx/ui';

/** Placeholder for a screen that a later build agent replaces. */
export function Planned({ title }: { title: string }) {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader display={false} title={title} />
      <section className="mx-card" aria-live="polite">
        <p style={{ margin: 0 }} className="mx-muted">
          {t('feature.planned')}
        </p>
      </section>
    </>
  );
}
