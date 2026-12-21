import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { useCohort, useCindySuggestions } from '@medx/cohort';
import { useTranslation } from '@medx/i18n';
import { Button } from '@medx/ui';
import { useCindyConversation, type CindyMessage } from './store';
import { NS } from './strings';
import './strings';
import './cindy.css';

/** Renders Cindy's plain-text answer: paragraphs, "• " bullet lists and **bold**. No HTML injection. */
export function CindyText({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let bullets: string[] = [];
  const flush = (key: string) => {
    if (bullets.length) {
      blocks.push(
        <ul key={key}>
          {bullets.map((b, i) => (
            <li key={i}>{inline(b)}</li>
          ))}
        </ul>,
      );
      bullets = [];
    }
  };
  text.split('\n').forEach((line, i) => {
    if (line.startsWith('• ')) bullets.push(line.slice(2));
    else {
      flush(`u${i}`);
      if (line.trim()) blocks.push(<p key={`p${i}`}>{inline(line)}</p>);
    }
  });
  flush('end');
  return <>{blocks}</>;
}

function inline(s: string): ReactNode {
  return s.split(/(\*\*[^*]+\*\*)/g).map((part, i) => (part.startsWith('**') && part.endsWith('**') ? <b key={i}>{part.slice(2, -2)}</b> : <Fragment key={i}>{part}</Fragment>));
}

export function CindyConversation({ patientId, compact = false, initialQuestion }: { patientId: string | null; compact?: boolean; initialQuestion?: string | null }) {
  const { t } = useTranslation(NS);
  const { messages, pending, send } = useCindyConversation(patientId);
  const cohort = useCohort();
  const suggestionsQ = useCindySuggestions(patientId);
  const [draft, setDraft] = useState('');
  const logRef = useRef<HTMLDivElement>(null);
  const asked = useRef<string | null>(null);
  const patientName = cohort.data?.patients.find((p) => p.id === patientId)?.given_name;

  useEffect(() => {
    if (initialQuestion && asked.current !== initialQuestion) {
      asked.current = initialQuestion;
      void send(initialQuestion);
    }
  }, [initialQuestion, send]);

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, pending]);

  const last = [...messages].reverse().find((m) => m.role === 'cindy');
  const suggestions = (last?.suggestions?.length ? last.suggestions : (suggestionsQ.data ?? [])).slice(0, compact ? 3 : 4);

  const submit = () => {
    if (!draft.trim()) return;
    void send(draft);
    setDraft('');
  };

  return (
    <div className="vx-chat">
      <div className="vx-log" ref={logRef} aria-live="polite" aria-label={t('name')} role="log" tabIndex={0}>
        {messages.length === 0 ? (
          <p className="mx-sm mx-muted" style={{ margin: 'auto 0 0' }}>
            {t('empty', { who: patientName ?? t('emptyAll') })}
          </p>
        ) : null}
        {messages.map((m) => (
          <Message key={m.id} m={m} />
        ))}
        {pending ? (
          <div className="vx-typing" role="status">
            <i />
            <i />
            <i /> {t('thinking')}
          </div>
        ) : null}
      </div>
      {suggestions.length ? (
        <div className="vx-suggest" role="group" aria-label={t('suggestions')}>
          {suggestions.map((s) => (
            <button key={s} type="button" onClick={() => void send(s)} disabled={pending}>
              {s}
            </button>
          ))}
        </div>
      ) : null}
      <form
        className="vx-form"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label className="mx-visually-hidden" htmlFor={compact ? 'cindy-dock-input' : 'cindy-page-input'}>
          {t('inputLabel')}
        </label>
        <textarea
          id={compact ? 'cindy-dock-input' : 'cindy-page-input'}
          className="cx-textarea"
          rows={compact ? 1 : 2}
          value={draft}
          placeholder={t('inputPlaceholder')}
          maxLength={1000}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
        />
        <Button type="submit" variant="primary" icon="message" disabled={pending || !draft.trim()}>
          {t('send')}
        </Button>
      </form>
      <p className="mx-caption mx-muted" style={{ margin: '6px 0 0' }}>
        {t('disclaimer')}
      </p>
    </div>
  );
}

function Message({ m }: { m: CindyMessage }) {
  const { t } = useTranslation(NS);
  if (m.role === 'user') return <div className="vx-msg vx-msg--user">{m.text}</div>;
  return (
    <div className={m.error ? 'vx-msg vx-msg--cindy vx-msg--error' : 'vx-msg vx-msg--cindy'}>
      <div className="vx-meta">
        <span className="vx-avatar" aria-hidden="true">
          C
        </span>
        {t('name')}
        {m.patientName ? ` · ${m.patientName}` : ''}
      </div>
      <CindyText text={m.text} />
      {m.sources?.length ? (
        <div className="vx-sources" aria-label={t('sources')}>
          {m.sources.map((s) => (
            <span key={s.label}>{s.label}</span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
