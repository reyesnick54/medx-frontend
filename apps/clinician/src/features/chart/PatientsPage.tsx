import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { QueryState, unwrap, useApp } from '@medx/app-kit';
import { formatNumber, useTranslation } from '@medx/i18n';
import { Badge, Button, Card, PageHeader, SearchField } from '@medx/ui';
import { useDemoPatient360 } from './hooks';
import { syntheticPatientIdFromSeed, DEMO_PATIENT_SEED } from './seed';
import { NS } from './strings';

interface PatientHit {
  patient_id: string;
  display_name: string;
  age?: number | null;
  sex?: string | null;
  mrn?: string | null;
}

function parseHits(raw: unknown): PatientHit[] {
  const items = raw && typeof raw === 'object' ? (raw as { items?: unknown }).items : undefined;
  if (!Array.isArray(items)) return [];
  return items.filter(
    (i): i is PatientHit => !!i && typeof i === 'object' && typeof (i as PatientHit).patient_id === 'string' && typeof (i as PatientHit).display_name === 'string',
  );
}

/** Clinician patient search, GET /api/medx/patients (S3M-Core MX-55; tenant-scoped and audited on the server). */
function usePatientSearch(query: string) {
  const { api } = useApp();
  const [debounced, setDebounced] = useState(query);
  useEffect(() => {
    const h = window.setTimeout(() => setDebounced(query.trim()), 300);
    return () => window.clearTimeout(h);
  }, [query]);
  return useQuery({
    queryKey: ['chart', 'patient-search', debounced],
    enabled: debounced.length >= 2,
    queryFn: async () => parseHits(await unwrap(api.GET('/api/medx/patients', { params: { query: { query: debounced, limit: 20 } } }))),
  });
}

export function PatientsPage() {
  const { t } = useTranslation(NS);
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const demo = useDemoPatient360();
  const demoId = syntheticPatientIdFromSeed(DEMO_PATIENT_SEED);
  const search = usePatientSearch(q);

  const open = () => {
    const id = q.trim() || String(DEMO_PATIENT_SEED);
    navigate(`/patients/${encodeURIComponent(id)}`);
  };

  return (
    <>
      <PageHeader display={false} overline={t('overline')} title={t('patientsTitle')} />
      <p className="mx-muted mx-sm" style={{ marginTop: -8 }}>
        {t('patientsHint')}
      </p>
      <Card dense>
        <div className="mx-row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <SearchField label={t('searchLabel')} placeholder={t('searchPlaceholder')} value={q} onChange={setQ} />
          <Button variant="primary" onClick={open}>
            {t('openChart')}
          </Button>
        </div>
      </Card>
      {q.trim().length >= 2 ? (
        <Card dense title={t('searchResults')}>
          <QueryState query={search} isEmpty={(d) => d.length === 0} empty={t('noMatches')} label={t('searchResults')}>
            {(hits) => (
              <div className="mx-scroll">
                <table className="mx-table">
                  <thead>
                    <tr>
                      <th scope="col">{t('colPatient')}</th>
                      <th scope="col">{t('mrn')}</th>
                      <th scope="col">{t('colAgeSex')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hits.map((h) => (
                      <tr key={h.patient_id}>
                        <td>
                          <Link to={`/patients/${encodeURIComponent(h.patient_id)}`}>{h.display_name}</Link>
                        </td>
                        <td>
                          <span className="mx-code" style={{ fontSize: 12 }}>
                            {h.mrn ?? '—'}
                          </span>
                        </td>
                        <td className="mx-num">{[h.age ?? null, h.sex ?? null].filter((v) => v !== null).join(' ') || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </QueryState>
        </Card>
      ) : null}
      <Card dense title={t('demoPatient')} actions={<Badge tone="info">{t('syntheticBadge')}</Badge>}>
        <p className="mx-sm mx-muted">{t('demoPatientMeta')}</p>
        <QueryState query={demo}>
          {(data) => (
            <Link className="mx-btn" to={`/patients/${demoId}`}>
              {data.demographics.display_name} · {t('mrn')}{' '}
              <span className="mx-num">{data.patient_id}</span> · HbA1c{' '}
              {formatNumber(
                Number((data.laboratory_results.find((l) => l.code === '4548-4') ?? {}).value ?? 0),
                'en',
              )}
              %
            </Link>
          )}
        </QueryState>
      </Card>
    </>
  );
}