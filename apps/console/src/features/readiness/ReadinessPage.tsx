import { useState } from 'react';
import { DemoBanner, HeaderControls, QueryState, unwrap, useApp, useRegulatoryClass } from '@medx/app-kit';
import { DraftBanner, RegulatoryGate } from '@medx/clinical';
import { useTranslation } from '@medx/i18n';
import { useQuery } from '@tanstack/react-query';
import { Badge, Card, PageHeader, StatTiles } from '@medx/ui';
import { commanderPayloadLeaks } from './commanderSafe';
import { DEMO_PACKET_ID, DEMO_UNIT_IDS, parseCommanderSummary, parseUnitReadiness, type UnitReadinessAggregate } from './types';
import { NS } from './strings';

import './strings';

function countCell(value: number | null, t: (k: string) => string) {
  if (value === null) return <Badge tone="warning">{t('suppressed')}</Badge>;
  return <span className="mx-num">{value}</span>;
}

export function ReadinessPage() {
  const { t } = useTranslation(NS);
  const { api, demo } = useApp();
  const regClass = useRegulatoryClass('military');
  const mode = demo ? 'demo' : 'clinical';
  const [unitId, setUnitId] = useState<string>(DEMO_UNIT_IDS[0]);
  const [packetId] = useState(DEMO_PACKET_ID);

  const unitQuery = useQuery({
    queryKey: ['console', 'readiness', 'unit', unitId],
    queryFn: async () => {
      const raw = (await unwrap(
        api.GET('/api/medx/military/readiness/unit/{unit_id}', { params: { path: { unit_id: unitId } } }),
      )) as Record<string, unknown>;
      const parsed = parseUnitReadiness(raw);
      if (!parsed) throw new Error('invalid_unit_readiness');
      const leaks = commanderPayloadLeaks(parsed);
      if (leaks.length) throw new Error(`commander_payload_leak:${leaks.join(',')}`);
      return parsed;
    },
  });

  const boardQuery = useQuery({
    queryKey: ['console', 'readiness', 'commander-summary', packetId],
    queryFn: async () => {
      const raw = (await unwrap(
        api.GET('/api/medx/military/medical-board/{packet_id}/commander-summary', {
          params: { path: { packet_id: packetId } },
        }),
      )) as Record<string, unknown>;
      const parsed = parseCommanderSummary(raw);
      if (!parsed) throw new Error('invalid_commander_summary');
      const leaks = commanderPayloadLeaks(parsed);
      if (leaks.length) throw new Error(`commander_payload_leak:${leaks.join(',')}`);
      return parsed;
    },
  });

  return (
    <RegulatoryGate regulatoryClass={regClass} mode={mode}>
      <DemoBanner />
      <PageHeader overline={t('overline')} title={t('title')} actions={<HeaderControls />} />
      <Badge tone="info">{t('commanderOnly')}</Badge>
      <Card dense>
        <label className="mx-sm" htmlFor="unit-picker">
          {t('unitLabel')}
        </label>
        <select
          id="unit-picker"
          className="mx-input"
          value={unitId}
          onChange={(e) => setUnitId(e.target.value)}
        >
          <option value={DEMO_UNIT_IDS[0]}>{t('unitBravo')}</option>
          <option value={DEMO_UNIT_IDS[1]}>{t('unitCharlie')}</option>
        </select>
      </Card>
      <QueryState query={unitQuery} label={t('loadingUnit')}>
        {(unit) => <UnitReadinessCard unit={unit} />}
      </QueryState>
      <QueryState query={boardQuery} label={t('loadingBoard')}>
        {(board) => (
          <>
            {board.draft_notice ? <DraftBanner meta={board.draft_notice} /> : null}
            <Card dense title={t('boardTitle')}>
              <p className="mx-sm">
                <span className="mx-muted">{t('patientRef')}: </span>
                <span className="mx-code">{board.patient_ref}</span>
              </p>
              <StatTiles
                items={[
                  { label: t('exposures'), value: board.exposure_count },
                  { label: t('limits'), value: board.functional_limit_count },
                ]}
              />
              <h3 className="mx-sm">{t('timeline')}</h3>
              <ul className="mx-sm">
                {board.timeline.map((e) => (
                  <li key={e.entry_id}>
                    <b>{e.occurred_at}</b> — {e.summary}
                  </li>
                ))}
              </ul>
            </Card>
          </>
        )}
      </QueryState>
    </RegulatoryGate>
  );
}

function UnitReadinessCard({ unit }: { unit: UnitReadinessAggregate }) {
  const { t } = useTranslation(NS);
  return (
    <Card dense title={unit.unit_id}>
      {unit.draft_notice ? <DraftBanner meta={unit.draft_notice} /> : null}
      <StatTiles
        items={[
          { label: t('headcount'), value: unit.headcount },
          {
            label: t('kAnonymity'),
            value: unit.k_anonymity_met ? t('kYes') : t('kNo'),
          },
        ]}
      />
      {unit.suppressed_reason ? (
        <p className="mx-sm mx-muted" role="status">
          {unit.suppressed_reason}
        </p>
      ) : null}
      <div className="mx-scroll">
        <table className="mx-table">
          <thead>
            <tr>
              <th scope="col">{t('bucketOverdue')}</th>
              <th scope="col">{t('bucketProfile')}</th>
              <th scope="col">{t('bucketImmunization')}</th>
              <th scope="col">{t('bucketDental')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{countCell(unit.counts.overdue_screenings, t)}</td>
              <td>{countCell(unit.counts.profile_limited, t)}</td>
              <td>{countCell(unit.counts.immunization_overdue, t)}</td>
              <td>{countCell(unit.counts.dental_overdue, t)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
  );
}