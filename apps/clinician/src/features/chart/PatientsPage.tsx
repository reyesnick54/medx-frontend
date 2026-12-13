import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { QueryState } from '@medx/app-kit';
import { formatNumber, useTranslation } from '@medx/i18n';
import { Badge, Button, Card, PageHeader, SearchField } from '@medx/ui';
import { useDemoPatient360 } from './hooks';
import { syntheticPatientIdFromSeed, DEMO_PATIENT_SEED } from './seed';
import { NS } from './strings';

export function PatientsPage() {
  const { t } = useTranslation(NS);
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const demo = useDemoPatient360();
  const demoId = syntheticPatientIdFromSeed(DEMO_PATIENT_SEED);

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