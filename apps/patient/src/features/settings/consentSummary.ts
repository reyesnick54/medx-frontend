export type ConsentAction = 'grant' | 'revoke';

export interface ConsentSummaryInput {
  action: ConsentAction;
  granteeRef: string;
  categories: string[];
  purposes: string[];
  validTo?: string | null;
  locale: 'en' | 'ar';
  labelCategory: (id: string) => string;
  labelPurpose: (id: string) => string;
}

/** Plain-language summary shown before the patient confirms a consent change. */
export function summarizeConsentChange(input: ConsentSummaryInput): string {
  const cats = input.categories.map(input.labelCategory).join(input.locale === 'ar' ? '، ' : ', ');
  const purs = input.purposes.map(input.labelPurpose).join(input.locale === 'ar' ? '، ' : ', ');
  const until = input.validTo
    ? input.locale === 'ar'
      ? ` حتى ${input.validTo}.`
      : ` until ${input.validTo}.`
    : input.locale === 'ar'
      ? ' بدون تاريخ انتهاء محدد.'
      : ' with no end date set.';

  if (input.locale === 'ar') {
    if (input.action === 'revoke') {
      return `سيتم إلغاء السماح لـ «${input.granteeRef}» بالوصول إلى: ${cats} للأغراض: ${purs}.`;
    }
    return `ستسمح لـ «${input.granteeRef}» بالاطلاع على: ${cats} للأغراض: ${purs}${until}`;
  }
  if (input.action === 'revoke') {
    return `You will stop sharing ${cats} for ${purs} with ${input.granteeRef}.`;
  }
  return `You will allow ${input.granteeRef} to see ${cats} for ${purs}${until}`;
}