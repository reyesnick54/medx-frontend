import { useTranslation } from '@medx/i18n';
import { Badge, Button, Card, PageHeader } from '@medx/ui';
import { DemoBanner, HeaderControls, QueryState, useApp, useHasCapability } from '@medx/app-kit';
import { NS } from './strings';
import {
  complianceUsesDemoFixture,
  downloadEvidencePack,
  groupControlsByFramework,
  useBuildPackMutation,
  useComplianceEvidenceQuery,
} from './complianceSource';
import type { ControlStatus } from './types';

import './strings';

function statusLabel(t: (k: string) => string, status: ControlStatus) {
  return t(`status_${status}`);
}

function statusTone(status: ControlStatus): 'critical' | 'warning' | 'normal' | 'info' {
  if (status === 'missing') return 'critical';
  if (status === 'in_progress') return 'warning';
  if (status === 'collected') return 'normal';
  return 'info';
}

export function EvidencePage() {
  const { t } = useTranslation(NS);
  const { api, demo } = useApp();
  const canView = useHasCapability('compliance') || demo;
  const query = useComplianceEvidenceQuery();
  const build = useBuildPackMutation();

  if (!canView) {
    return (
      <>
        <DemoBanner />
        <PageHeader overline={t('overline')} title={t('title')} actions={<HeaderControls />} />
        <Card dense>
          <Badge tone="critical">{t('capabilityRequired')}</Badge>
        </Card>
      </>
    );
  }

  return (
    <>
      <DemoBanner />
      <PageHeader
        overline={t('overline')}
        title={t('title')}
        actions={
          <>
            {complianceUsesDemoFixture ? (
              <Badge tone="info" icon="alert">
                {t('demoData')}
              </Badge>
            ) : null}
            <HeaderControls />
          </>
        }
      />
      <QueryState query={query} label={t('loading')}>
        {(data) => {
          const groups = groupControlsByFramework(data.items);
          return (
            <>
              <p className="mx-sm mx-muted">
                {t('generatedAt')}: <time dateTime={data.generated_at}>{data.generated_at}</time>
              </p>
              {groups.map((g) => (
                <Card
                  key={g.framework}
                  dense
                  title={g.framework}
                  actions={
                    <Button
                      size="sm"
                      disabled={build.isPending}
                      onClick={() => build.mutate(g.framework)}
                    >
                      {build.isPending ? t('building') : t('buildPack')}
                    </Button>
                  }
                >
                  <div className="mx-scroll">
                    <table className="mx-table">
                      <thead>
                        <tr>
                          <th scope="col">{t('colControl')}</th>
                          <th scope="col">{t('colStatus')}</th>
                          <th scope="col">{t('colEvidence')}</th>
                          <th scope="col">{t('colUpdated')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {g.controls.map((c) => (
                          <tr key={c.control_id}>
                            <td>
                              <b>{c.control_id}</b>
                              <br />
                              <span className="mx-muted">{c.title}</span>
                            </td>
                            <td>
                              <Badge tone={statusTone(c.status)}>{statusLabel(t, c.status)}</Badge>
                            </td>
                            <td>
                              {c.evidence.length ? (
                                <ul className="mx-sm" style={{ margin: 0, paddingInlineStart: 18 }}>
                                  {c.evidence.map((e) => (
                                    <li key={e.path}>
                                      <span className="mx-code">{e.path}</span>
                                      <br />
                                      <span className="mx-muted mx-num">{e.sha256}</span>
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="mx-num">{c.updated_at ?? '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              ))}
              <Card dense title={t('packsTitle')}>
                <div className="mx-scroll">
                  <table className="mx-table">
                    <thead>
                      <tr>
                        <th scope="col">{t('colPack')}</th>
                        <th scope="col">{t('framework')}</th>
                        <th scope="col">{t('colCreated')}</th>
                        <th scope="col">{t('colSize')}</th>
                        <th scope="col">
                          <span className="mx-visually-hidden">{t('download')}</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.packs.map((p) => (
                        <tr key={p.pack_id}>
                          <td className="mx-code">{p.pack_id}</td>
                          <td>{p.framework}</td>
                          <td className="mx-num">{p.created_at}</td>
                          <td className="mx-num">{p.size_bytes.toLocaleString()}</td>
                          <td style={{ textAlign: 'end' }}>
                            <Button
                              size="sm"
                              onClick={async () => {
                                const blob = await downloadEvidencePack(api, p.pack_id);
                                const url = URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = `${p.pack_id}.zip`;
                                a.click();
                                URL.revokeObjectURL(url);
                              }}
                            >
                              {t('download')}
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          );
        }}
      </QueryState>
    </>
  );
}