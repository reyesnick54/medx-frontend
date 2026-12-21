import { Link } from 'react-router-dom';
import { refLabel, type DataSource, type PrecisionResponse, type PrecisionRoute, type Reference } from '@medx/cohort';
import { useTranslation } from '@medx/i18n';
import { Badge, Button, Card, Icon, type Tone } from '@medx/ui';
import { Meter, SOURCE_ICON } from '../../cohort';
import { NS } from './strings';

const STATUS_TONE: Record<PrecisionRoute['status'], Tone> = {
  recommended: 'normal',
  consider: 'info',
  hold: 'warning',
  avoid: 'critical',
};

type Route = PrecisionResponse['precision']['routes'][number];

export function RoutesView({ data, selectedId, onSelect }: { data: PrecisionResponse; selectedId: string | null; onSelect: (id: string | null) => void }) {
  const { t } = useTranslation(NS);
  const routes = data.precision.routes;
  const selected = routes.find((r) => r.id === selectedId) ?? null;
  return (
    <div className="cx-split">
      <div className="cx-stack--sm" role="list" aria-label={t('routesCount', { n: routes.length })}>
        {routes.map((r) => (
          <div role="listitem" key={r.id}>
            <button
              type="button"
              className="cx-route"
              data-status={r.status}
              aria-current={r.id === selectedId ? 'true' : undefined}
              onClick={() => onSelect(r.id === selectedId ? null : r.id)}
            >
              <span className="cx-route__rank">#{r.rank}</span>
              <span style={{ minWidth: 0 }}>
                <span className="cx-wrap" style={{ marginBottom: 4 }}>
                  <Badge tone={STATUS_TONE[r.status]}>{t(`status_${r.status}`)}</Badge>
                  <Badge tone="neutral">{t(`cat_${r.category}`)}</Badge>
                  {r.urgent ? (
                    <Badge tone="critical" icon="alert">
                      {t('urgent')}
                    </Badge>
                  ) : null}
                </span>
                <b style={{ display: 'block', fontSize: 15, lineHeight: '21px' }}>{r.name}</b>
                <span className="mx-sm mx-muted" style={{ display: 'block', marginTop: 2 }}>
                  {r.summary}
                </span>
              </span>
              <span className="cx-route__score">
                <b>{r.score}</b>
                <span className="mx-caption mx-muted">{t('evidence', { level: r.evidence_level })}</span>
                <Meter value={r.score} label={`${t('score')} ${r.score}`} />
              </span>
            </button>
          </div>
        ))}
      </div>
      <aside aria-live="polite">
        {selected ? (
          <RouteDetail route={selected} sources={data.synthesis.sources} patientName={data.patient.given_name} patientId={data.patient.id} onClose={() => onSelect(null)} />
        ) : (
          <Card dense>
            <p className="mx-muted" style={{ margin: 0 }}>
              {t('selectRoute')}
            </p>
          </Card>
        )}
      </aside>
    </div>
  );
}

function RouteDetail({ route, sources, patientName, patientId, onClose }: { route: Route; sources: DataSource[]; patientName: string; patientId: string; onClose: () => void }) {
  const { t } = useTranslation(NS);
  const sourceFor = (id: string) => sources.find((s) => s.id === id);
  return (
    <section className="mx-card cx-stack" aria-label={route.name}>
      <div className="mx-row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ minWidth: 0 }}>
          <span className="mx-overline">
            #{route.rank} · {t(`cat_${route.category}`)} · {t(`status_${route.status}`)}
          </span>
          <h2 className="mx-h2" style={{ marginTop: 4 }}>
            {route.name}
          </h2>
          <span className="cx-wrap" style={{ marginTop: 8 }}>
            <Badge tone="brand">{`${t('score')} ${route.score}/100`}</Badge>
            <Badge tone="neutral">{t('evidence', { level: route.evidence_level })}</Badge>
            <Badge tone="neutral">{t('confidence', { level: route.confidence })}</Badge>
            {route.urgent ? (
              <Badge tone="critical" icon="alert">
                {t('urgent')}
              </Badge>
            ) : null}
          </span>
        </div>
        <Button size="sm" variant="ghost" onClick={onClose}>
          {t('closeDetail')}
        </Button>
      </div>

      <div
        style={{
          padding: 12,
          borderRadius: 'var(--radius-sm)',
          background: 'var(--brand-soft)',
        }}
      >
        <span className="mx-overline" style={{ color: 'var(--brand)' }}>
          {t('whatToDo')}
        </span>
        <p
          style={{
            margin: '4px 0 0',
            fontWeight: 600,
            fontSize: 14,
            lineHeight: '21px',
          }}
        >
          {route.action}
        </p>
      </div>

      <div>
        <h3 className="mx-h3">{t('description')}</h3>
        <p className="mx-sm" style={{ margin: '4px 0 0', lineHeight: '21px' }}>
          {route.description}
        </p>
      </div>

      <div>
        <h3 className="mx-h3">{t('whyPatient', { name: patientName })}</h3>
        <ul className="cx-feed" style={{ marginTop: 4 }}>
          {route.why_patient.map((w) => {
            const src = sourceFor(w.source);
            return (
              <li key={w.finding} style={{ gridTemplateColumns: '28px minmax(0,1fr)' }}>
                <span className="cx-feed__icon" style={{ width: 28, height: 28 }} aria-hidden="true">
                  <Icon name={SOURCE_ICON[src?.kind ?? 'notes'] ?? 'file'} size={14} />
                </span>
                <span>
                  <span className="mx-sm" style={{ fontWeight: 600, display: 'block' }}>
                    {w.finding}
                  </span>
                  <span className="mx-caption mx-muted">
                    {t('sourceChip', {
                      source: src ? `${src.label} · ${src.source}` : w.source,
                    })}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <div>
        <h3 className="mx-h3">{t('whyRanked', { rank: route.rank })}</h3>
        <p className="mx-caption mx-muted" style={{ margin: '2px 0 6px' }}>
          {t('whyRankedLede', { score: route.score })}
        </p>
        {route.dimensions.map((d) => (
          <div className="cx-dim" key={d.dimension}>
            <span>
              {d.dimension}
              <span className="mx-caption mx-muted" style={{ display: 'block' }}>
                {t('weight', { w: Math.round(d.weight * 100) })}
              </span>
            </span>
            <Meter value={d.score} label={`${d.dimension} ${d.score}`} />
            <b className="mx-num" style={{ textAlign: 'end' }}>
              {d.score}
            </b>
            <small>{d.note}</small>
          </div>
        ))}
      </div>

      {route.cautions.length || route.monitoring.length ? (
        <div className="cx-grid-2">
          {route.cautions.length ? <BulletBlock title={t('cautions')} items={route.cautions} /> : null}
          {route.monitoring.length ? <BulletBlock title={t('monitoring')} items={route.monitoring} /> : null}
        </div>
      ) : null}

      <div>
        <h3 className="mx-h3">{t('references', { n: route.references.length })}</h3>
        <div>
          {route.references.map((r, i) => (
            <ReferenceRow key={r.id} n={i + 1} r={r} />
          ))}
        </div>
      </div>

      <div className="mx-row" style={{ flexWrap: 'wrap', gap: 8 }}>
        <Link className="mx-btn mx-btn--sm" to={`/cindy?patient=${patientId}&q=${encodeURIComponent(`Why is ${route.name.split(/[(:;]/)[0]?.trim()} ranked #${route.rank}?`)}`}>
          <Icon name="sparkle" /> {t('askCindyRoute')}
        </Link>
      </div>
      <p className="mx-caption mx-muted" style={{ margin: 0 }}>
        {t('disclaimer')}
      </p>
    </section>
  );
}

function BulletBlock({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <span className="mx-overline">{title}</span>
      <ul
        style={{
          margin: '4px 0 0',
          paddingInlineStart: 18,
          fontSize: 13,
          lineHeight: '20px',
        }}
      >
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  );
}

export function ReferenceRow({ n, r }: { n: number; r: Reference }) {
  const { t } = useTranslation(NS);
  return (
    <div className="cx-ref">
      <span className="cx-ref__n">{n}</span>
      <span>
        <b style={{ display: 'block', lineHeight: '19px' }}>{r.title}</b>
        <span className="mx-caption mx-muted">
          {r.authors} · <i>{r.journal}</i> · {r.year}
        </span>
        <span className="cx-wrap" style={{ marginTop: 4 }}>
          <Badge tone="neutral">{t(`refType_${r.type}`)}</Badge>
          <span className="mx-caption" style={{ color: 'var(--ink)' }}>
            {r.finding}
          </span>
        </span>
        <span className="mx-visually-hidden">{refLabel(r)}</span>
      </span>
    </div>
  );
}
