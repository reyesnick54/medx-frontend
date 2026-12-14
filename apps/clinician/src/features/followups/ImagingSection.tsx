import { useState } from 'react';
import { QueryState } from '@medx/app-kit';
import { DraftBanner } from '@medx/clinical';
import { useTranslation } from '@medx/i18n';
import { Badge, Card, LinkButton } from '@medx/ui';
import { formatStudyWhen } from './format';
import { isRecord } from './guards';
import { useImagingEpisode, useImagingStudies, useOhifHandoff } from './queries';

function EpisodeDetail({ episodeId }: { episodeId: string }) {
  const { t: tw } = useTranslation(NS);
  const episodeQuery = useImagingEpisode(episodeId);
  return (
    <QueryState query={episodeQuery}>
      {(data) => {
        const label =
          isRecord(data) && typeof data.episode_label === 'string'
            ? data.episode_label
            : isRecord(data) && typeof data.title === 'string'
              ? data.title
              : episodeId;
        return (
          <p className="mx-sm mx-muted" style={{ marginBlockEnd: 0 }}>
            <b>{tw('imagingEpisodeTitle')}:</b> {label}
          </p>
        );
      }}
    </QueryState>
  );
}
import { NS } from './strings';
import { openViewerIfAllowed, type OhifHandoffResult } from './viewerHandoff';

export function ImagingSection({ patientId }: { patientId: string }) {
  const { i18n } = useTranslation();
  const { t: tw } = useTranslation(NS);
  const locale = i18n.language === 'ar' ? 'ar-SA' : 'en-GB';
  const studiesQuery = useImagingStudies(patientId);
  const handoff = useOhifHandoff();
  const [viewerNote, setViewerNote] = useState<string | null>(null);

  const onOpenViewer = async (studyUid: string) => {
    setViewerNote(null);
    const raw = await handoff.mutateAsync({ patient_id: patientId, study_instance_uid: studyUid });
    const result = raw as OhifHandoffResult & { viewer_url?: string };
    const viewerUrl = typeof result.viewer_url === 'string' ? result.viewer_url : '';
    if (!viewerUrl) return;
    const outcome = openViewerIfAllowed(viewerUrl, result);
    if (outcome === 'link_only') {
      setViewerNote(viewerUrl);
    }
  };

  return (
    <Card dense title={tw('imagingTitle')}>
      <QueryState query={studiesQuery}>
        {(data) => {
          const episodeId = data.studies.find((s) => s.episode_id)?.episode_id;
          return (
          <>
            {data.draft_notice ? <DraftBanner meta={data.draft_notice} /> : null}
            {!data.studies.length ? (
              <p className="mx-sm mx-muted">{tw('imagingEmpty')}</p>
            ) : (
              <table className="mx-table">
                <thead>
                  <tr>
                    <th scope="col">{tw('imagingColModality')}</th>
                    <th scope="col">{tw('imagingColDate')}</th>
                    <th scope="col">{tw('imagingColDescription')}</th>
                    <th scope="col">{tw('imagingColStatus')}</th>
                    <th scope="col">
                      <span className="mx-visually-hidden">{tw('colAction')}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.studies.map((study) => (
                    <tr key={study.uid}>
                      <td>{study.modality}</td>
                      <td className="mx-num">{formatStudyWhen(study.started, locale)}</td>
                      <td>{study.description}</td>
                      <td>
                        <Badge tone="info">{study.status}</Badge>
                      </td>
                      <td>
                        <LinkButton
                          size="sm"
                          href="#"
                          onClick={(e) => {
                            e.preventDefault();
                            void onOpenViewer(study.uid);
                          }}
                        >
                          {tw('imagingOpenViewer')}
                        </LinkButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {viewerNote ? (
              <p className="mx-sm">
                <span className="mx-muted">{tw('imagingViewerLinkOnly')}: </span>
                <a href={viewerNote} className="mx-code">
                  {viewerNote}
                </a>
              </p>
            ) : null}
            {episodeId ? <EpisodeDetail episodeId={episodeId} /> : null}
          </>
          );
        }}
      </QueryState>
    </Card>
  );
}