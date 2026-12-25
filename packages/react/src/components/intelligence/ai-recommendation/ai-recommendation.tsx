'use client';

import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { cx } from '../../../internal/cx.js';
import { useComposedRef } from '../../../internal/compose-refs.js';
import { CheckGlyph, ChevronDownGlyph, DashGlyph } from '../../../internal/icons.js';
import { Button } from '../../actions/button/index.js';
import { RadioGroup } from '../../forms/radio-group/index.js';
import type { AiConfidenceLevel } from '../ai-confidence-meter/index.js';

/** Something the person could choose: the suggestion itself, or another way. */
export interface AiRecommendationOption {
  id: string;
  /** What it is, e.g. "Harbour Hall". */
  label: ReactNode;
  /** How it differs, in a few words, e.g. "Seats 80, free on 12 May". */
  description?: ReactNode;
}

/** Where the person is with the suggestion. */
export type AiRecommendationDecision = 'pending' | 'accepted' | 'dismissed';

/** Every visible and assistive-technology string. English defaults. */
export interface AiRecommendationMessages {
  /** How sure the assistant is, in words. */
  confidence: Record<AiConfidenceLevel, string>;
  /** Opens the other options. Default "Alternatives". */
  alternatives: string;
  /** Name of the list of choices. Default "Options". */
  options: string;
  /** Marks the option the assistant suggests. Default "Suggested". */
  suggested: string;
  accept: string;
  dismiss: string;
  /** Shown once accepted. Default "Accepted". */
  accepted: string;
  /** Shown once dismissed. Default "Dismissed". */
  dismissed: string;
}

export const AI_RECOMMENDATION_MESSAGES: AiRecommendationMessages = {
  confidence: {
    high: 'High confidence',
    medium: 'Medium confidence',
    low: 'Low confidence',
  },
  alternatives: 'Alternatives',
  options: 'Options',
  suggested: 'Suggested',
  accept: 'Accept',
  dismiss: 'Dismiss',
  accepted: 'Accepted',
  dismissed: 'Dismissed',
};

const LEVELS: Record<AiConfidenceLevel, number> = { low: 1, medium: 2, high: 3 };

export interface AiRecommendationProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'title' | 'children'
> {
  /** The suggestion as a question or a short statement, e.g. "Book Harbour Hall for 12 May?". */
  title: ReactNode;
  /** Why, in a sentence or two. Entities may be links, chips or bold text. */
  children?: ReactNode;
  /** How sure the assistant is, shown in words. Leave it out when it is not known. */
  confidence?: AiConfidenceLevel | undefined;
  /** What the confidence rests on, e.g. "From 14 past bookings". Shown after it. */
  confidenceReason?: ReactNode;
  /** The suggested option. With `alternatives` it is the first choice in the list. */
  option?: AiRecommendationOption | undefined;
  /** Other options the person can take instead. Shown on request. */
  alternatives?: readonly AiRecommendationOption[] | undefined;
  /** Called with the id of the chosen option (`undefined` when `option` is not set). */
  onAccept: (optionId?: string) => void;
  /** Shows Dismiss. */
  onDismiss?: (() => void) | undefined;
  /** The decision, when you control it. Without it the card remembers its own. */
  decision?: AiRecommendationDecision | undefined;
  /** The option that was accepted, when you control `decision`. */
  acceptedOption?: string | undefined;
  /** Whether the alternatives are open at first. Default false. */
  defaultOpen?: boolean | undefined;
  /** Replaces any of the English strings. `confidence` merges per level. */
  messages?:
    | (Partial<Omit<AiRecommendationMessages, 'confidence'>> & {
        confidence?: Partial<Record<AiConfidenceLevel, string>> | undefined;
      })
    | undefined;
}

/**
 * One suggestion from the assistant with its reason, how sure it is in words,
 * and other options on request. Nothing happens until the person accepts; they
 * can pick another option first or dismiss it. Afterwards the card is a quiet
 * record of what they chose.
 */
export const AiRecommendation = forwardRef<HTMLDivElement, AiRecommendationProps>(
  function AiRecommendation(
    {
      title,
      children,
      confidence,
      confidenceReason,
      option,
      alternatives,
      onAccept,
      onDismiss,
      decision: decisionProp,
      acceptedOption,
      defaultOpen = false,
      messages: messagesProp,
      className,
      ...rest
    },
    ref,
  ) {
    const m = {
      ...AI_RECOMMENDATION_MESSAGES,
      ...messagesProp,
      confidence: { ...AI_RECOMMENDATION_MESSAGES.confidence, ...messagesProp?.confidence },
    };
    const id = useId();
    const titleId = `${id}-title`;
    const bodyId = `${id}-body`;
    const optionsId = `${id}-options`;
    const root = useRef<HTMLDivElement | null>(null);
    const setRoot = useComposedRef(root, ref);
    const [own, setOwn] = useState<AiRecommendationDecision>('pending');
    const [open, setOpen] = useState(defaultOpen);
    const [picked, setPicked] = useState<string | undefined>(undefined);
    const decision = decisionProp ?? own;
    const pending = decision === 'pending';

    const others = alternatives ?? [];
    const all = option ? [option, ...others] : others;
    const chosen = picked ?? option?.id;
    const taken = all.find((o) => o.id === (acceptedOption ?? chosen));

    // The buttons go away after a decision: keep focus on the card.
    const refocus = useRef(false);
    useEffect(() => {
      if (!pending && refocus.current) root.current?.focus();
      refocus.current = false;
    }, [pending]);

    const decide = (next: AiRecommendationDecision) => {
      refocus.current = Boolean(root.current?.contains(document.activeElement));
      if (decisionProp === undefined) setOwn(next);
      if (next === 'accepted') onAccept(chosen);
      else onDismiss?.();
    };

    return (
      <div
        ref={setRoot}
        role="group"
        aria-labelledby={titleId}
        aria-describedby={children ? bodyId : undefined}
        tabIndex={pending ? undefined : -1}
        {...rest}
        className={cx('mn-ai-recommendation', className)}
        data-decision={decision}
      >
        <div className="mn-ai-recommendation__text">
          <p id={titleId} className="mn-ai-recommendation__title" dir="auto">
            {title}
          </p>
          {children ? (
            <div id={bodyId} className="mn-ai-recommendation__body" dir="auto">
              {children}
            </div>
          ) : null}
        </div>

        {pending && others.length ? (
          <div id={optionsId} className="mn-ai-recommendation__options" hidden={!open}>
            <RadioGroup
              aria-label={m.options}
              value={chosen ?? ''}
              onValueChange={setPicked}
              options={all.map((o) => ({
                value: o.id,
                label:
                  o === option ? (
                    <span className="mn-ai-recommendation__option">
                      <bdi>{o.label}</bdi>
                      <span className="mn-ai-recommendation__suggested">{m.suggested}</span>
                    </span>
                  ) : (
                    <bdi>{o.label}</bdi>
                  ),
                ...(o.description ? { description: <bdi>{o.description}</bdi> } : {}),
              }))}
            />
          </div>
        ) : null}

        {pending ? (
          <div className="mn-ai-recommendation__footer">
            {confidence ? (
              <p className="mn-ai-recommendation__confidence" data-level={confidence}>
                <span className="mn-ai-recommendation__bars" aria-hidden>
                  {[1, 2, 3].map((n) => (
                    <span key={n} data-on={n <= LEVELS[confidence] || undefined} />
                  ))}
                </span>
                <span>
                  {m.confidence[confidence]}
                  {confidenceReason ? (
                    <span className="mn-ai-recommendation__reason"> · {confidenceReason}</span>
                  ) : null}
                </span>
              </p>
            ) : null}
            <div className="mn-ai-recommendation__actions">
              {onDismiss ? (
                <Button size="sm" variant="ghost" onClick={() => decide('dismissed')}>
                  {m.dismiss}
                </Button>
              ) : null}
              {others.length ? (
                <Button
                  size="sm"
                  variant="secondary"
                  className="mn-ai-recommendation__more"
                  aria-expanded={open}
                  aria-controls={optionsId}
                  trailingIcon={<ChevronDownGlyph />}
                  onClick={() => setOpen(!open)}
                >
                  {m.alternatives}
                </Button>
              ) : null}
              <Button
                size="sm"
                variant="primary"
                disabled={!option && others.length > 0 && !chosen}
                onClick={() => decide('accepted')}
              >
                {m.accept}
              </Button>
            </div>
          </div>
        ) : (
          <p className="mn-ai-recommendation__outcome" role="status">
            <span className="mn-ai-recommendation__outcome-icon" aria-hidden>
              {decision === 'accepted' ? <CheckGlyph /> : <DashGlyph />}
            </span>
            <span>
              {decision === 'accepted' ? m.accepted : m.dismissed}
              {decision === 'accepted' && taken ? (
                <>
                  {': '}
                  <bdi>{taken.label}</bdi>
                </>
              ) : null}
            </span>
          </p>
        )}
      </div>
    );
  },
);
