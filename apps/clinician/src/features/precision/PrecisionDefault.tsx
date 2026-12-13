import { Navigate } from 'react-router-dom';
import { QueryState, unwrap, useApp } from '@medx/app-kit';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@medx/i18n';
import { parseDefaultCase } from './types';
import { NS } from './strings';
import './strings';

/** Loads the workspace default precision case and redirects to its detail route. */
export function PrecisionDefault() {
  const { api } = useApp();
  const { t } = useTranslation(NS);
  const query = useQuery({
    queryKey: ['precision', 'default-case'],
    queryFn: async () => {
      const payload = await unwrap(api.GET('/api/medical/precision/cases/default'));
      return parseDefaultCase(payload);
    },
  });

  return (
    <QueryState query={query} label={t('loading')}>
      {(data) => <Navigate to={`/precision/${data.case_id}`} replace />}
    </QueryState>
  );
}