import { shortDate, type PrecisionResponse } from '@medx/cohort';
import { useTranslation } from '@medx/i18n';
import { Badge, Card, Icon } from '@medx/ui';
import { Meter, SOURCE_ICON } from '../../cohort';
import { NS } from './strings';

/** Synthesis picture: every data source for the patient, its provenance, completeness and the routes it informs. */
export function SynthesisView({ data, onOpenRoute }: { data: PrecisionResponse; onOpenRoute: (id: string) => void }) {
  const { t } = useTranslation(NS);
  const { synthesis, patient } = data;
  return (
    <div className="cx-stack">
      <div
        className="mx-row"
        style={{
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h2 className="mx-h2">{t('synTitle')}</h2>
          <p className="mx-muted" style={{ margin: '4px 0 0', maxWidth: 680 }}>
            {t('synLede', { name: patient.given_name })}
          </p>
        </div>
        <div style={{ minWidth: 220 }}>
          <div className="mx-row" style={{ justifyContent: 'space-between' }}>
            <span className="mx-caption mx-muted">{t('synCoverage')}</span>
            <b className="mx-num">{synthesis.coverage}%</b>
          </div>
          <Meter value={synthesis.coverage} tone="accent" label={t('synCoverage')} />
          <span className="mx-caption mx-muted">
            {synthesis.sources.length} {t('synSources').toLowerCase()}
          </span>
        </div>
      </div>
      <div className="cx-grid-auto">
        {synthesis.sources.map((s) => (
          <Card key={s.id} dense className="cx-source" label={s.label}>
            <div className="cx-source__head">
              <span className="cx-source__icon" aria-hidden="true">
                <Icon name={SOURCE_ICON[s.kind] ?? 'file'} />
              </span>
              <span style={{ minWidth: 0 }}>
                <b style={{ display: 'block', fontSize: 14 }}>{s.label}</b>
                <span className="mx-caption mx-muted">{s.source}</span>
              </span>
            </div>
            <div className="mx-row" style={{ justifyContent: 'space-between' }}>
              <span className="mx-caption mx-muted">
                {t('synUpdated', { date: shortDate(s.updated, true) })} · {t('synItems', { n: s.items })}
              </span>
              <span className="mx-caption mx-num">{t('synComplete', { n: s.completeness })}</span>
            </div>
            <Meter value={s.completeness} tone="accent" label={`${s.label} ${s.completeness}%`} />
            <ul
              style={{
                margin: 0,
                paddingInlineStart: 18,
                fontSize: 13,
                lineHeight: '20px',
              }}
            >
              {s.signals.map((sig) => (
                <li key={sig}>{sig}</li>
              ))}
            </ul>
            <div>
              <span className="mx-overline">{t('synFeeds')}</span>
              <div className="cx-wrap" style={{ marginTop: 4 }}>
                {s.feeds_routes.length ? (
                  s.feeds_routes.map((r) => (
                    <button key={r.id} type="button" className="cx-filter" onClick={() => onOpenRoute(r.id)} title={r.name}>
                      #{r.rank}
                    </button>
                  ))
                ) : (
                  <Badge tone="neutral">{t('synContext')}</Badge>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
