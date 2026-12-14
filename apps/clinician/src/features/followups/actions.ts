export type FollowUpWorkflowActionRequest = {
  action: string;
  obligation_id?: string;
  expected_revision?: number;
  command_key?: string;
  result_id?: string;
  result_version?: number;
  review_id?: string;
};

export type CloseObligationInput = {
  obligationId: string;
  expectedRevision: number;
  resultId: string;
  resultVersion: number;
  reviewId: string;
  commandKey: string;
};

export type AcknowledgeInput = {
  obligationId: string;
  expectedRevision: number;
  commandKey: string;
};

/** Builds a typed POST body for follow-up workflow actions (close requires closure evidence). */
export function buildFollowUpActionPayload(
  kind: 'acknowledge',
  input: AcknowledgeInput,
): FollowUpWorkflowActionRequest;
export function buildFollowUpActionPayload(
  kind: 'close',
  input: CloseObligationInput,
): FollowUpWorkflowActionRequest;
export function buildFollowUpActionPayload(
  kind: 'acknowledge' | 'close',
  input: AcknowledgeInput | CloseObligationInput,
): FollowUpWorkflowActionRequest {
  if (kind === 'acknowledge') {
    const i = input as AcknowledgeInput;
    return {
      action: 'acknowledge',
      obligation_id: i.obligationId,
      expected_revision: i.expectedRevision,
      command_key: i.commandKey,
    };
  }
  const i = input as CloseObligationInput;
  return {
    action: 'close',
    obligation_id: i.obligationId,
    expected_revision: i.expectedRevision,
    command_key: i.commandKey,
    result_id: i.resultId,
    result_version: i.resultVersion,
    review_id: i.reviewId,
  };
}

export function newCommandKey(): string {
  return globalThis.crypto?.randomUUID?.() ?? `cmd-${Date.now()}`;
}