import { useMemo, useState, type ReactNode } from 'react';
import { ApiError, DemoBanner, HeaderControls, QueryState, useApp, useCurrentPatient } from '@medx/app-kit';
import { formatDate, useTranslation } from '@medx/i18n';
import { Badge, Button, Card, PageHeader, Tabs } from '@medx/ui';
import { ReadingSparkline } from './ReadingSparkline';
import {
  fieldErrorsFromMutationError,
  useCulturalFoods,
  useLogBloodPressure,
  useLogGlucose,
  useLogMeal,
  useLogSymptoms,
  useLogWeight,
  useLogWellbeing,
  usePatientTimeline,
} from './queries';
import { NS } from './strings';
import { groupTimelineByDay, isBloodPressureUnsafe, isGlucoseUnsafe, trendPoints } from './utils';

type TabId = 'bp' | 'glucose' | 'weight' | 'symptoms' | 'wellbeing' | 'meal';

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label htmlFor={id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <span className="mx-sm">{label}</span>
      {children}
      {error ? (
        <span id={`${id}-err`} className="mx-sm" role="alert" style={{ color: 'var(--critical)' }}>
          {error}
        </span>
      ) : null}
    </label>
  );
}

function inputStyle(hasError: boolean) {
  return {
    minHeight: 44,
    padding: '10px 12px',
    borderRadius: 'var(--radius-sm)',
    border: `1px solid ${hasError ? 'var(--critical)' : 'var(--line-strong)'}`,
    background: 'var(--surface-solid)',
    font: 'inherit',
    width: '100%',
  };
}

export function ReadingsPage() {
  const { t } = useTranslation(NS);
  const { locale, demo } = useApp();
  const patientQ = useCurrentPatient();
  const timelineQ = usePatientTimeline();
  const foodsQ = useCulturalFoods();
  const [tab, setTab] = useState<TabId>('bp');
  const [saved, setSaved] = useState(false);

  const bpM = useLogBloodPressure();
  const gluM = useLogGlucose();
  const wM = useLogWeight();
  const symM = useLogSymptoms();
  const wellM = useLogWellbeing();
  const mealM = useLogMeal();

  const [systolic, setSystolic] = useState('128');
  const [diastolic, setDiastolic] = useState('82');
  const [glucose, setGlucose] = useState('142');
  const [weight, setWeight] = useState('74');
  const [symptom, setSymptom] = useState('Tired');
  const [severity, setSeverity] = useState('3');
  const [notes, setNotes] = useState('');
  const [wellbeing, setWellbeing] = useState('3');
  const [mealText, setMealText] = useState('');
  const [culturalId, setCulturalId] = useState('');
  const [measuredAt, setMeasuredAt] = useState(() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  });

  const activeMutation = tab === 'bp' ? bpM : tab === 'glucose' ? gluM : tab === 'weight' ? wM : tab === 'symptoms' ? symM : tab === 'wellbeing' ? wellM : mealM;
  const errors = activeMutation.isError ? fieldErrorsFromMutationError(activeMutation.error) : {};

  const sortedFoods = useMemo(() => {
    const foods = foodsQ.data ?? [];
    return [...foods].sort((a, b) => {
      const ka = locale === 'ar' ? a.name_ar : a.name_en;
      const kb = locale === 'ar' ? b.name_ar : b.name_en;
      return ka.localeCompare(kb, locale === 'ar' ? 'ar' : 'en');
    });
  }, [foodsQ.data, locale]);

  const events = timelineQ.data?.events ?? [];
  const bpPoints = trendPoints(events, 'blood_pressure');
  const gluPoints = trendPoints(events, 'blood_glucose');
  const weightPoints = trendPoints(events, 'body_weight');

  const showUnsafe =
    tab === 'bp'
      ? isBloodPressureUnsafe(Number(systolic), Number(diastolic))
      : tab === 'glucose'
        ? isGlucoseUnsafe(Number(glucose))
        : false;

  function submitReading() {
    setSaved(false);
    const measuredIso = new Date(measuredAt).toISOString();
    const onOk = () => setSaved(true);
    if (tab === 'bp') {
      bpM.mutate({ systolic: Number(systolic), diastolic: Number(diastolic), measuredAt: measuredIso }, { onSuccess: onOk });
    } else if (tab === 'glucose') {
      gluM.mutate({ value: Number(glucose), measuredAt: measuredIso }, { onSuccess: onOk });
    } else if (tab === 'weight') {
      wM.mutate({ kg: Number(weight), measuredAt: measuredIso }, { onSuccess: onOk });
    } else if (tab === 'symptoms') {
      symM.mutate({ label: symptom, severity: Number(severity), notes, measuredAt: measuredIso }, { onSuccess: onOk });
    } else if (tab === 'wellbeing') {
      wellM.mutate({ score: Number(wellbeing), measuredAt: measuredIso }, { onSuccess: onOk });
    } else {
      mealM.mutate({ text: mealText || undefined, culturalFoodId: culturalId || undefined, measuredAt: measuredIso }, { onSuccess: onOk });
    }
  }

  const tabs = [
    { id: 'bp' as const, label: t('readingsBp') },
    { id: 'glucose' as const, label: t('readingsGlucose') },
    { id: 'weight' as const, label: t('readingsWeight') },
    { id: 'symptoms' as const, label: t('readingsSymptoms') },
    { id: 'wellbeing' as const, label: t('readingsWellbeing') },
    { id: 'meal' as const, label: t('readingsMeal') },
  ];

  return (
    <>
      {demo ? <DemoBanner /> : null}
      <HeaderControls />
      <PageHeader overline={t('readingsOverline')} title={t('readingsTitle')} />
      <QueryState query={patientQ} label={t('loadReadings')}>
        {() => (
          <>
            <Tabs label={t('readingsTitle')} selected={tab} onSelect={(id) => setTab(id as TabId)} items={tabs} />
            <Card>
              <form
                style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
                onSubmit={(e) => {
                  e.preventDefault();
                  submitReading();
                }}
              >
                <Field id="measured-at" label={t('readingsMeasuredAt')} error={errors.measured_at}>
                  <input
                    id="measured-at"
                    type="datetime-local"
                    style={inputStyle(!!errors.measured_at)}
                    value={measuredAt}
                    onChange={(ev) => setMeasuredAt(ev.target.value)}
                    required
                  />
                </Field>
                {tab === 'bp' ? (
                  <>
                    <Field id="systolic" label={t('readingsSystolic')} error={errors.systolic || errors.payload}>
                      <input
                        id="systolic"
                        inputMode="numeric"
                        style={inputStyle(!!errors.systolic)}
                        value={systolic}
                        onChange={(ev) => setSystolic(ev.target.value)}
                        required
                        aria-describedby={errors.systolic ? 'systolic-err' : undefined}
                      />
                    </Field>
                    <Field id="diastolic" label={t('readingsDiastolic')} error={errors.diastolic}>
                      <input
                        id="diastolic"
                        inputMode="numeric"
                        style={inputStyle(!!errors.diastolic)}
                        value={diastolic}
                        onChange={(ev) => setDiastolic(ev.target.value)}
                        required
                      />
                    </Field>
                  </>
                ) : null}
                {tab === 'glucose' ? (
                  <Field id="glucose" label={t('readingsGlucoseValue')} error={errors.value || errors.payload}>
                    <input
                      id="glucose"
                      inputMode="decimal"
                      style={inputStyle(!!errors.value)}
                      value={glucose}
                      onChange={(ev) => setGlucose(ev.target.value)}
                      required
                    />
                  </Field>
                ) : null}
                {tab === 'weight' ? (
                  <Field id="weight" label={t('readingsWeightKg')} error={errors.kg || errors.payload}>
                    <input
                      id="weight"
                      inputMode="decimal"
                      style={inputStyle(!!errors.kg)}
                      value={weight}
                      onChange={(ev) => setWeight(ev.target.value)}
                      required
                    />
                  </Field>
                ) : null}
                {tab === 'symptoms' ? (
                  <>
                    <Field id="symptom" label={t('readingsSymptomLabel')} error={errors.symptom_label}>
                      <input id="symptom" style={inputStyle(!!errors.symptom_label)} value={symptom} onChange={(ev) => setSymptom(ev.target.value)} required />
                    </Field>
                    <Field id="severity" label={t('readingsSymptomSeverity')} error={errors.severity}>
                      <input
                        id="severity"
                        type="number"
                        min={0}
                        max={10}
                        style={inputStyle(!!errors.severity)}
                        value={severity}
                        onChange={(ev) => setSeverity(ev.target.value)}
                        required
                      />
                    </Field>
                    <Field id="notes" label={t('readingsNotes')} error={errors.notes}>
                      <textarea id="notes" rows={3} style={{ ...inputStyle(!!errors.notes), minHeight: 88 }} value={notes} onChange={(ev) => setNotes(ev.target.value)} />
                    </Field>
                  </>
                ) : null}
                {tab === 'wellbeing' ? (
                  <Field id="wellbeing" label={t('readingsWellbeingScore')} error={errors.score}>
                    <input
                      id="wellbeing"
                      type="number"
                      min={1}
                      max={5}
                      style={inputStyle(!!errors.score)}
                      value={wellbeing}
                      onChange={(ev) => setWellbeing(ev.target.value)}
                      required
                    />
                  </Field>
                ) : null}
                {tab === 'meal' ? (
                  <>
                    <Field id="meal-text" label={t('readingsMealText')} error={errors.free_text}>
                      <input id="meal-text" style={inputStyle(!!errors.free_text)} value={mealText} onChange={(ev) => setMealText(ev.target.value)} />
                    </Field>
                    <Field id="cultural" label={t('readingsCulturalFood')} error={errors.cultural_food_id}>
                      <select
                        id="cultural"
                        style={inputStyle(!!errors.cultural_food_id)}
                        value={culturalId}
                        onChange={(ev) => setCulturalId(ev.target.value)}
                      >
                        <option value="">—</option>
                        {sortedFoods.map((f) => (
                          <option key={f.id} value={f.id}>
                            {locale === 'ar' ? f.name_ar : f.name_en}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </>
                ) : null}
                {errors.form || errors.schema_type ? (
                  <span className="mx-sm" role="alert" style={{ color: 'var(--critical)' }}>
                    {errors.form || errors.schema_type}
                  </span>
                ) : null}
                {activeMutation.isError && !(activeMutation.error instanceof ApiError) ? (
                  <span className="mx-sm" role="alert" style={{ color: 'var(--critical)' }}>
                    {activeMutation.error instanceof Error ? activeMutation.error.message : String(activeMutation.error)}
                  </span>
                ) : null}
                {showUnsafe ? (
                  <p role="alert">
                    <Badge tone="critical">{t('readingsUnsafe')}</Badge>
                  </p>
                ) : null}
                {saved ? (
                  <Badge tone="normal" icon="check">
                    {t('readingsSaved')}
                  </Badge>
                ) : null}
                <Button type="submit" style={{ minHeight: 44 }} disabled={activeMutation.isPending}>
                  {t('readingsSubmit')}
                </Button>
              </form>
            </Card>

            <section aria-labelledby="history-heading" style={{ marginBlockStart: 16 }}>
              <h2 id="history-heading" className="mx-h3">
                {t('readingsHistory')}
              </h2>
              <div className="mx-cols" style={{ marginBlockEnd: 12 }}>
                <Card title={t('readingsBp')}>
                  <ReadingSparkline points={bpPoints} />
                </Card>
                <Card title={t('readingsGlucose')}>
                  <ReadingSparkline points={gluPoints} />
                </Card>
                <Card title={t('readingsWeight')}>
                  <ReadingSparkline points={weightPoints} />
                </Card>
              </div>
              <QueryState query={timelineQ} label={t('loadTimeline')} isEmpty={(d) => d.events.length === 0} empty={t('readingsNoHistory')}>
                {(tl) => (
                  <ul className="mx-list">
                    {groupTimelineByDay(tl.events).map((group) => (
                      <li key={group.day}>
                        <h3 className="mx-h4">{formatDate(new Date(group.day), locale, { day: 'numeric', month: 'short', year: 'numeric' })}</h3>
                        <ul className="mx-list">
                          {group.events.map((ev) => (
                            <li key={ev.reference ?? ev.occurred_at + ev.label}>
                              <span className="mx-sm">{ev.label}</span>
                            </li>
                          ))}
                        </ul>
                      </li>
                    ))}
                  </ul>
                )}
              </QueryState>
            </section>
          </>
        )}
      </QueryState>
    </>
  );
}