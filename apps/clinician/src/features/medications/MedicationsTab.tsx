import { useTranslation } from '@medx/i18n';
import { IntegrativeSection } from './IntegrativeSection';
import { InteractionsSection } from './InteractionsSection';
import { PgxSection } from './PgxSection';
import { ReconciliationSection } from './ReconciliationSection';
import { NS } from './strings';
import {
  useIntegrativeAssessments,
  useInteractionPhenotypes,
  useInteractionScreen,
  usePgxProfile,
  usePgxRecommendMutation,
  useReconcileMutation,
  useReconciliation,
} from './useMedicationQueries';

export function MedicationsTab({ patientId }: { patientId: string }) {
  const { t } = useTranslation(NS);
  const reconciliationQuery = useReconciliation(patientId);
  const reconcile = useReconcileMutation(patientId);
  const phenotypesQuery = useInteractionPhenotypes(patientId);
  const screenItems = reconciliationQuery.data?.interaction_screen_items ?? [];
  const phenotypes = phenotypesQuery.data?.phenotypes ?? {};
  const interactionsQuery = useInteractionScreen(patientId, screenItems, phenotypes);
  const pgxQuery = usePgxProfile(patientId);
  const integrativeQuery = useIntegrativeAssessments(patientId);
  const pgxRecommend = usePgxRecommendMutation(patientId);
  const canonical = reconciliationQuery.data?.canonical_medications ?? [];

  return (
    <section className="mx-stack" aria-label={t('pageLabel')} data-patient={patientId}>
      <ReconciliationSection query={reconciliationQuery} reconcile={reconcile} />
      <InteractionsSection reconciliation={reconciliationQuery.data} screenQuery={interactionsQuery} />
      <PgxSection profileQuery={pgxQuery} recommend={pgxRecommend} canonical={canonical} />
      <IntegrativeSection query={integrativeQuery} />
    </section>
  );
}