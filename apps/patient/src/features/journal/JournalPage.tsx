import { useState, type FormEvent, type ReactNode } from 'react';
import { QueryState } from '@medx/app-kit';
import { ago, clockTime, shortDate, useCohort, useMyReported, useSubmitReport, type ReportCategory, type ReportSubmission } from '@medx/cohort';
import { useTranslation } from '@medx/i18n';
import { Badge, Button, Card, Icon, PageHeader, type IconName } from '@medx/ui';
import { NS } from './strings';
import './strings';
import './journal.css';

const CATS: { id: Exclude<ReportCategory, 'vitals'>; icon: IconName }[] = [
  { id: 'food', icon: 'drop' },
  { id: 'sleep', icon: 'bed' },
  { id: 'fitness', icon: 'activity' },
  { id: 'wellness', icon: 'heart' },
  { id: 'lifestyle', icon: 'sparkle' },
  { id: 'work', icon: 'clock' },
  { id: 'symptom', icon: 'alert' },
];
const ICON: Record<ReportCategory, IconName> = {
  food: 'drop',
  sleep: 'bed',
  fitness: 'activity',
  wellness: 'heart',
  lifestyle: 'sparkle',
  work: 'clock',
  symptom: 'alert',
  vitals: 'stethoscope',
};

type Form = Record<string, string>;

/** /log — the patient logs food, sleep, activity, wellbeing, lifestyle, work and symptoms; shared with the clinician. */
export function JournalPage() {
  const { t } = useTranslation(NS);
  const cohort = useCohort();
  const doctor = cohort.data?.clinician.display_name ?? 'your care team';
  const mine = useMyReported();
  const submit = useSubmitReport();
  const [cat, setCat] = useState<Exclude<ReportCategory, 'vitals'>>('food');
  const [form, setForm] = useState<Form>({});
  const [done, setDone] = useState(false);

  const field = (k: string) => form[k] ?? '';
  const put = (k: string, v: string) => {
    setDone(false);
    setForm((f) => ({ ...f, [k]: v }));
  };

  const entry = buildEntry(cat, form, t);
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!entry) return;
    submit.mutate(entry, {
      onSuccess: () => {
        setForm({});
        setDone(true);
      },
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <PageHeader
        overline={t('overline', { doctor })}
        title={t('title')}
        actions={
          <Badge tone="warning" icon="shield">
            {t('synthetic')}
          </Badge>
        }
      />
      <p className="mx-muted" style={{ margin: 0 }}>
        {t('lede')}
      </p>
      <Card title={t('pick')}>
        <div className="jx-cats" role="group" aria-label={t('pick')}>
          {CATS.map((c) => (
            <button
              key={c.id}
              type="button"
              className="jx-cat"
              aria-pressed={cat === c.id}
              onClick={() => {
                setCat(c.id);
                setForm({});
                setDone(false);
              }}
            >
              <Icon name={c.icon} />
              {t(`cat_${c.id}`)}
            </button>
          ))}
        </div>
        <form className="jx-form" style={{ marginTop: 20 }} onSubmit={onSubmit} aria-label={t(`cat_${cat}`)}>
          {cat === 'food' ? (
            <>
              <Select
                id="meal"
                label={t('meal')}
                value={field('meal') || 'breakfast'}
                onChange={(v) => put('meal', v)}
                options={['breakfast', 'lunch', 'dinner', 'snack'].map((o) => [o, t(o as 'lunch')])}
              />
              <Num id="kcal" label={t('kcal')} value={field('kcal')} onChange={(v) => put('kcal', v)} min={0} max={5000} />
              <Text id="what" label={t('whatAte')} value={field('what')} onChange={(v) => put('what', v)} wide required />
            </>
          ) : null}
          {cat === 'sleep' ? (
            <>
              <Num id="hours" label={t('hours')} value={field('hours')} onChange={(v) => put('hours', v)} min={0} max={16} step={0.5} required />
              <Scale label={t('quality')} max={5} value={field('quality')} onChange={(v) => put('quality', v)} />
            </>
          ) : null}
          {cat === 'fitness' ? (
            <>
              <Select
                id="activity"
                label={t('activity')}
                value={field('activity') || 'walk'}
                onChange={(v) => put('activity', v)}
                options={['walk', 'run', 'gym', 'yoga', 'sport', 'other'].map((o) => [o, t(o as 'walk')])}
              />
              <Num id="minutes" label={t('minutes')} value={field('minutes')} onChange={(v) => put('minutes', v)} min={1} max={600} required />
              <Select
                id="intensity"
                label={t('intensity')}
                value={field('intensity') || 'moderate'}
                onChange={(v) => put('intensity', v)}
                options={['light', 'moderate', 'vigorous'].map((o) => [o, t(o as 'light')])}
              />
            </>
          ) : null}
          {cat === 'wellness' ? (
            <>
              <Scale label={t('mood')} max={5} value={field('mood')} onChange={(v) => put('mood', v)} />
              <Scale label={t('stress')} max={5} value={field('stress')} onChange={(v) => put('stress', v)} />
              <Scale label={t('energy')} max={5} value={field('energy')} onChange={(v) => put('energy', v)} />
            </>
          ) : null}
          {cat === 'lifestyle' ? (
            <>
              <Select
                id="habit"
                label={t('habit')}
                value={field('habit') || 'caffeine'}
                onChange={(v) => put('habit', v)}
                options={['caffeine', 'alcohol', 'smoking', 'screen', 'supplement', 'other'].map((o) => [o, t(o as 'caffeine')])}
              />
              <Text id="amount" label={t('amount')} value={field('amount')} onChange={(v) => put('amount', v)} required />
            </>
          ) : null}
          {cat === 'work' ? (
            <>
              <Num id="workHours" label={t('workHours')} value={field('workHours')} onChange={(v) => put('workHours', v)} min={0} max={24} step={0.5} required />
              <Select
                id="shift"
                label={t('shift')}
                value={field('shift') || 'day'}
                onChange={(v) => put('shift', v)}
                options={['day', 'night', 'remote'].map((o) => [o, t(o as 'day')])}
              />
              <Scale label={t('workStress')} max={5} value={field('workStress')} onChange={(v) => put('workStress', v)} />
            </>
          ) : null}
          {cat === 'symptom' ? (
            <>
              <Text id="symptom" label={t('symptom')} value={field('symptom')} onChange={(v) => put('symptom', v)} required />
              <Scale label={t('severity')} max={10} value={field('severity')} onChange={(v) => put('severity', v)} />
            </>
          ) : null}
          <label className="jx-field jx-wide" htmlFor="jx-notes">
            {t('notes')}
            <textarea id="jx-notes" maxLength={400} value={field('notes')} onChange={(e) => put('notes', e.target.value)} />
          </label>
          <div className="jx-wide" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <Button type="submit" variant="primary" icon="check" disabled={!entry || submit.isPending}>
              {submit.isPending ? t('sending') : t('submit')}
            </Button>
            <span role="status" aria-live="polite">
              {done ? (
                <span className="jx-ok">
                  <Icon name="check" size={16} /> {t('shared', { doctor })}
                </span>
              ) : submit.isError ? (
                <span style={{ color: 'var(--critical)', fontWeight: 600 }}>{t('failed')}</span>
              ) : null}
            </span>
          </div>
        </form>
      </Card>
      <Card title={t('recent')}>
        <QueryState query={mine} label={t('loading')}>
          {(data) => (
            <ul className="jx-list">
              {data.entries.slice(0, 15).map((e) => (
                <li key={e.id}>
                  <span className="jx-ico" aria-hidden="true">
                    <Icon name={ICON[e.category]} />
                  </span>
                  <span style={{ minWidth: 0 }}>
                    <b style={{ display: 'block', fontSize: 14 }}>{e.title}</b>
                    {e.detail ? <span className="mx-sm mx-muted">{e.detail}</span> : null}
                  </span>
                  <span className="mx-caption mx-muted" style={{ textAlign: 'end', whiteSpace: 'nowrap' }}>
                    {e.submitted ? ago(e.at) : `${shortDate(e.at)} ${clockTime(e.at)}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </QueryState>
      </Card>
    </div>
  );
}

/** Turns the form into a log entry, or null when required fields are missing. */
export function buildEntry(cat: Exclude<ReportCategory, 'vitals'>, f: Form, t: (k: never, o?: Record<string, unknown>) => string): ReportSubmission | null {
  const tt = t as unknown as (k: string) => string;
  const n = (k: string) => (f[k] !== undefined && f[k] !== '' && Number.isFinite(Number(f[k])) ? Number(f[k]) : null);
  const notes = (f.notes ?? '').trim();
  switch (cat) {
    case 'food': {
      if (!f.what?.trim()) return null;
      const meal = f.meal || 'breakfast';
      const kcal = n('kcal');
      return { category: 'food', title: tt(meal), detail: [f.what.trim(), notes].filter(Boolean).join(' — '), values: { meal, ...(kcal !== null ? { kcal } : {}) } };
    }
    case 'sleep': {
      const hours = n('hours');
      if (hours === null) return null;
      const quality = n('quality');
      return { category: 'sleep', title: `${hours} h sleep`, detail: notes, values: { hours, ...(quality !== null ? { quality } : {}) } };
    }
    case 'fitness': {
      const minutes = n('minutes');
      if (minutes === null) return null;
      const activity = f.activity || 'walk';
      const intensity = f.intensity || 'moderate';
      return {
        category: 'fitness',
        title: `${tt(activity)}, ${minutes} min`,
        detail: [tt(intensity), notes].filter(Boolean).join(' — '),
        values: { active_min: minutes, activity, intensity },
      };
    }
    case 'wellness': {
      const mood = n('mood');
      const stress = n('stress');
      const energy = n('energy');
      if (mood === null && stress === null && energy === null) return null;
      const parts = [mood !== null ? `Mood ${mood}/5` : null, stress !== null ? `stress ${stress}/5` : null, energy !== null ? `energy ${energy}/5` : null].filter(Boolean);
      return {
        category: 'wellness',
        title: parts.join(' · '),
        detail: notes,
        values: { ...(mood !== null ? { mood } : {}), ...(stress !== null ? { stress } : {}), ...(energy !== null ? { energy } : {}) },
      };
    }
    case 'lifestyle': {
      if (!f.amount?.trim()) return null;
      const habit = f.habit || 'caffeine';
      return { category: 'lifestyle', title: tt(habit), detail: [f.amount.trim(), notes].filter(Boolean).join(' — '), values: { habit } };
    }
    case 'work': {
      const hours = n('workHours');
      if (hours === null) return null;
      const shift = f.shift || 'day';
      const stress = n('workStress');
      return { category: 'work', title: `${hours} h work (${tt(shift).toLowerCase()})`, detail: notes, values: { hours, shift, ...(stress !== null ? { stress } : {}) } };
    }
    case 'symptom': {
      if (!f.symptom?.trim()) return null;
      const severity = n('severity');
      return {
        category: 'symptom',
        title: `${f.symptom.trim()}${severity !== null ? `, ${severity}/10` : ''}`,
        detail: notes,
        values: { ...(severity !== null ? { severity } : {}) },
      };
    }
    default:
      return null;
  }
}

function Text({ id, label, value, onChange, wide, required }: { id: string; label: string; value: string; onChange: (v: string) => void; wide?: boolean; required?: boolean }) {
  return (
    <label className={wide ? 'jx-field jx-wide' : 'jx-field'} htmlFor={`jx-${id}`}>
      {label}
      <input id={`jx-${id}`} type="text" maxLength={120} value={value} required={required} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function Num({
  id,
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  required,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  min: number;
  max: number;
  step?: number;
  required?: boolean;
}) {
  return (
    <label className="jx-field" htmlFor={`jx-${id}`}>
      {label}
      <input id={`jx-${id}`} type="number" inputMode="decimal" min={min} max={max} step={step} value={value} required={required} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function Select({ id, label, value, onChange, options }: { id: string; label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <label className="jx-field" htmlFor={`jx-${id}`}>
      {label}
      <select id={`jx-${id}`} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

function Scale({ label, max, value, onChange }: { label: string; max: number; value: string; onChange: (v: string) => void }): ReactNode {
  return (
    <div className="jx-field jx-wide" role="group" aria-label={label}>
      {label}
      <div className="jx-scale">
        {Array.from({ length: max }, (_, i) => String(i + 1)).map((v) => (
          <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(value === v ? '' : v)}>
            {v}
          </button>
        ))}
      </div>
    </div>
  );
}
