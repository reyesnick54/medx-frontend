import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { isCohortPatientId, useCohort } from '@medx/cohort';
import { useTranslation } from '@medx/i18n';
import { IconButton } from '@medx/ui';
import { useDockOpen } from './store';
import { CindyConversation } from './CindyConversation';
import { NS } from './strings';

/** Patient in view on the current route (chart or precision workspace), if any. */
function useRoutePatient(): string | null {
  const { pathname } = useLocation();
  const [search] = useSearchParams();
  const m = /^\/patients\/([\w-]+)/.exec(pathname);
  if (m && isCohortPatientId(m[1])) return m[1] ?? null;
  const q = search.get('patient');
  return q && isCohortPatientId(q) ? q : null;
}

/** Minimisable bottom bar that opens a messaging-style window, available on every clinician page. */
export function CindyDock() {
  const { t } = useTranslation(NS);
  const { pathname } = useLocation();
  const [open, setOpen] = useDockOpen();
  const routePatient = useRoutePatient();
  const [context, setContext] = useState<string | null>(routePatient);
  const cohort = useCohort();

  useEffect(() => setContext(routePatient), [routePatient]);

  if (pathname.startsWith('/cindy')) return null;
  const name = cohort.data?.patients.find((p) => p.id === context)?.display_name;

  if (!open) {
    return (
      <div className="vx-dock">
        <button type="button" className="vx-dock-bar" onClick={() => setOpen(true)}>
          <span className="vx-avatar vx-avatar--lg" aria-hidden="true">
            C
          </span>
          <b>{t('name')}</b>
          <span>{name ? t('contextPatient', { name }) : t('tagline')}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="vx-dock">
      <section className="vx-panel" aria-label={t('name')} role="dialog" aria-modal="false">
        <div className="vx-panel__head">
          <span className="vx-avatar vx-avatar--lg" aria-hidden="true">
            C
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <b style={{ display: 'block', fontSize: 15 }}>{t('name')}</b>
            <label className="mx-visually-hidden" htmlFor="cindy-dock-context">
              {t('contextLabel')}
            </label>
            <select
              id="cindy-dock-context"
              className="cx-select"
              style={{
                height: 28,
                fontSize: 12,
                marginTop: 2,
                maxWidth: '100%',
              }}
              value={context ?? ''}
              onChange={(e) => setContext(e.target.value || null)}
            >
              <option value="">{t('allPatients')}</option>
              {(cohort.data?.patients ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.display_name}
                </option>
              ))}
            </select>
          </div>
          <Link className="mx-btn mx-btn--ghost mx-btn--sm" to={`/cindy${context ? `?patient=${context}` : ''}`} onClick={() => setOpen(false)}>
            {t('openFull')}
          </Link>
          <IconButton icon="chevron-down" label={t('minimize')} onClick={() => setOpen(false)} />
        </div>
        <div className="vx-panel__body">
          <CindyConversation patientId={context} compact />
        </div>
      </section>
    </div>
  );
}
