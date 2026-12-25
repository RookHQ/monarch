'use client';

import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import {
  colorStyle,
  createValueFormatter,
  createXFormatter,
  defaultChartColor,
  numberAt,
  type XValue,
} from '../../../internal/charts/index.js';
import { useComposedRef } from '../../../internal/compose-refs.js';
import { cx } from '../../../internal/cx.js';
import { useClientLocale, useClientZone } from '../../../internal/dates/client-time.js';
import { useDirection } from '../../../internal/direction.js';
import { ChevronDownGlyph, ChevronRightGlyph, CloseGlyph } from '../../../internal/icons.js';
import { useControllable } from '../../../internal/use-controllable.js';
import { Button, IconButton } from '../../actions/button/index.js';
import { DeltaIndicator, type DeltaIndicatorProps } from '../../charts/delta-indicator/index.js';
import { LineChart, type LineChartProps } from '../../charts/line-chart/index.js';
import { InlineErrorRetry } from '../../feedback/inline-error-retry/index.js';
import { Skeleton } from '../../feedback/skeleton/index.js';
import {
  AiSourceList,
  type AiSourceListItem,
  type AiSourceListMessages,
} from '../ai-source-list/index.js';

/** A key figure under the sentence, with an optional change. */
export interface AiInsightFigure {
  label: string;
  /** The figure as text, already formatted, e.g. "61%". */
  value: string;
  /** The change beside it. Direction and good or bad are read out, never colour alone. */
  change?:
    | Pick<
        DeltaIndicatorProps,
        'value' | 'format' | 'currency' | 'unit' | 'goodDirection' | 'comparison' | 'formatOptions'
      >
    | undefined;
  /** Key of the chart series this figure belongs to: it then shows that series' line marker. */
  series?: string | undefined;
}

/** The chart of an insight: LineChart's data, without the parts the deck sets itself. */
export type AiInsightChart = Pick<
  LineChartProps,
  | 'data'
  | 'xKey'
  | 'xLabel'
  | 'series'
  | 'variant'
  | 'curve'
  | 'xScale'
  | 'xFormat'
  | 'formatX'
  | 'valueFormat'
  | 'formatValue'
  | 'formatTick'
  | 'includeZero'
  | 'yDomain'
  | 'referenceLines'
> & {
  /** What the chart shows, e.g. "Repeat orders by week". Names the chart and its table. */
  title: string;
};

/** One insight. */
export interface AiInsight {
  id: string;
  /** The insight in one sentence. Pieces written as `{ figure }` stand out. */
  text: string | readonly (string | { figure: string })[];
  /** One to three key figures. */
  figures?: readonly AiInsightFigure[] | undefined;
  chart?: AiInsightChart | undefined;
  /** One question the person may want to ask next. */
  question?: string | undefined;
  /** How the assistant came to this, shown when the person asks. */
  reason?: string | undefined;
  /** What it is based on, shown with the reason. */
  sources?: readonly AiSourceListItem[] | undefined;
}

export type AiInsightDeckStatus = 'ready' | 'loading' | 'error';

/** Every visible and assistive-technology string. English defaults. */
export interface AiInsightDeckMessages {
  /** Title of the card. Default "Insights". */
  title: string;
  /** The visible position, e.g. "2 of 3". */
  position: (index: number, count: number) => string;
  /** Announced when the insight changes, before its sentence. */
  announce: (index: number, count: number) => string;
  previous: string;
  next: string;
  dismiss: string;
  dismissed: string;
  /** Opens the reason and sources. Default "Why this". */
  why: string;
  loading: string;
  /** Shown when there are no insights. */
  empty: string;
  /** Shown when they could not be loaded. */
  error: string;
  retry: string;
  /** Period shown beside the chart title until a point is inspected. */
  period: (from: string, to: string) => string;
  /** The inspected point in words, e.g. "12 May: Returning 61%, New 22%". */
  point: (x: string, values: string) => string;
  /** One value in those words. */
  pointValue: (label: string, value: string) => string;
  /** Joins several values in those words. Default ", ". */
  separator: string;
  /** Shown for a point without a value. */
  noValue: string;
}

export const AI_INSIGHT_DECK_MESSAGES: AiInsightDeckMessages = {
  title: 'Insights',
  position: (index, count) => `${index} of ${count}`,
  announce: (index, count) => `Insight ${index} of ${count}`,
  previous: 'Previous insight',
  next: 'Next insight',
  dismiss: 'Dismiss this insight',
  dismissed: 'Dismissed',
  why: 'Why this',
  loading: 'Loading insights',
  empty: 'No insights right now',
  error: 'The insights didn’t load.',
  retry: 'Try again',
  period: (from, to) => `${from} to ${to}`,
  point: (x, values) => `${x}: ${values}`,
  pointValue: (label, value) => `${label} ${value}`,
  separator: ', ',
  noValue: 'no value',
};

export interface AiInsightDeckProps extends Omit<
  HTMLAttributes<HTMLElement>,
  'children' | 'title'
> {
  /** The insights, most useful first. Remove one from the list when `onDismiss` reports it. */
  insights: readonly AiInsight[];
  /** Replaces the title "Insights". */
  title?: ReactNode;
  /** Controlled position, from 0. */
  index?: number | undefined;
  /** Uncontrolled initial position. Default 0. */
  defaultIndex?: number | undefined;
  onIndexChange?: ((index: number) => void) | undefined;
  /** Asks the follow-up question. Without it the question is not shown. */
  onAsk?: ((question: string, insight: AiInsight) => void) | undefined;
  /** Dismisses the insight in view. Without it there is no dismiss button. */
  onDismiss?: ((insight: AiInsight) => void) | undefined;
  /** Opens a source, e.g. in AiSourcePreview. Without it, sources with a URL are links. */
  onOpenSource?: ((source: AiSourceListItem) => void) | undefined;
  /** `ready` (default), `loading` or `error`. Exposed as `data-status`. */
  status?: AiInsightDeckStatus | undefined;
  /** Loads the insights again after an error. */
  onRetry?: (() => unknown) | undefined;
  /** Height of the chart in pixels. Default 160. */
  chartHeight?: number | undefined;
  /** BCP 47 locale for numbers and dates. Pass it when rendering on the server. */
  locale?: string | undefined;
  /** Replaces any of the English strings. */
  messages?: Partial<AiInsightDeckMessages> | undefined;
  /** The chart's own strings, such as "View as table". */
  chartLabels?: LineChartProps['labels'];
  /** The source list's own strings. */
  sourceMessages?: Partial<AiSourceListMessages> | undefined;
}

const plainText = (text: AiInsight['text']) =>
  typeof text === 'string'
    ? text
    : text.map((t) => (typeof t === 'string' ? t : t.figure)).join('');

/** Controls that use the arrow keys, or a sideways drag, themselves. */
const OWN_ARROWS =
  '.mn-chart__plot, .mn-chart-frame__table, input, textarea, select, [contenteditable="true"]';
/** How far a finger must travel sideways to turn the page. */
const SWIPE = 48;

function InsightChart({
  chart,
  hideLegend,
  height,
  locale: localeProp,
  labels,
  messages: m,
}: {
  chart: AiInsightChart;
  hideLegend: boolean;
  height: number;
  locale: string | undefined;
  labels: LineChartProps['labels'];
  messages: AiInsightDeckMessages;
}) {
  const [active, setActive] = useState<number | null>(null);
  const { title, ...plot } = chart;
  const last = chart.data.length - 1;
  // The same formatting as the chart, so the words match its axis and table.
  const locale = useClientLocale(localeProp);
  const value = createValueFormatter(locale, chart.valueFormat, chart.formatValue);
  const xOf = createXFormatter(locale, chart.xFormat, chart.formatX, useClientZone());
  const x = (at: number) => xOf(chart.data[at]?.[chart.xKey] as XValue, at);
  const point = (at: number) =>
    m.point(
      x(at),
      chart.series
        .map((s) => {
          const v = numberAt(chart.data[at], s.key);
          return m.pointValue(s.label, v === null ? m.noValue : value(v));
        })
        .join(m.separator),
    );
  return (
    <LineChart
      {...plot}
      title={title}
      // The words follow the pointer and the arrow keys; the chart itself announces the keyboard.
      description={
        last < 0 ? undefined : active === null ? (
          m.period(x(0), x(last))
        ) : (
          <span className="mn-ai-insight-deck__point">{point(active)}</span>
        )
      }
      activeIndex={active}
      onActiveIndexChange={setActive}
      legendToggle={false}
      height={height}
      locale={localeProp}
      labels={labels}
      className="mn-ai-insight-deck__chart"
      data-legend={hideLegend ? 'figures' : undefined}
    />
  );
}

/**
 * Several insights in one card, one at a time. Each is a sentence with its key
 * figures, a small chart and one question to ask next. Turn the page with the
 * buttons, the arrow keys or a swipe; move over the chart, or along it with
 * the arrow keys, to read each point in words, or view it as a table. How the
 * assistant came to it, and from what, opens on request.
 */
export const AiInsightDeck = forwardRef<HTMLElement, AiInsightDeckProps>(function AiInsightDeck(
  {
    insights,
    title,
    index: indexProp,
    defaultIndex = 0,
    onIndexChange,
    onAsk,
    onDismiss,
    onOpenSource,
    status = 'ready',
    onRetry,
    chartHeight = 160,
    locale,
    messages: messagesProp,
    chartLabels,
    sourceMessages,
    className,
    onKeyDown,
    ...rest
  },
  ref,
) {
  const m = { ...AI_INSIGHT_DECK_MESSAGES, ...messagesProp };
  const id = useId();
  const titleId = `${id}-title`;
  const whyId = `${id}-why`;
  const rootRef = useRef<HTMLElement | null>(null);
  const setRoot = useComposedRef(rootRef, ref);
  const pageRef = useRef<HTMLDivElement | null>(null);
  const readDir = useDirection();

  const count = insights.length;
  const [page, setPage] = useControllable(indexProp, defaultIndex, onIndexChange);
  const index = Math.max(0, Math.min(page, count - 1));
  const insight = status === 'ready' ? insights[index] : undefined;

  // The reason belongs to one insight: a new page starts closed.
  const [openWhy, setOpenWhy] = useState<string>();
  const whyOpen = insight !== undefined && openWhy === insight.id;

  const [turned, setTurned] = useState<'next' | 'previous'>();
  const [announcement, setAnnouncement] = useState('');
  const say = (at: number, list: readonly AiInsight[], before = '') => {
    const now = list[at];
    setAnnouncement(
      [before, now ? `${m.announce(at + 1, list.length)}. ${plainText(now.text)}` : m.empty]
        .filter(Boolean)
        .join('. '),
    );
  };

  /** Turns one page. After the last comes the first, so no button ever goes dead under focus. */
  const turn = (by: 1 | -1) => {
    if (count < 2) return;
    const to = (index + by + count) % count;
    setTurned(by > 0 ? 'next' : 'previous');
    setOpenWhy(undefined);
    say(to, insights);
    setPage(to);
  };

  // Dismissing the last insight takes the button with it: keep focus in the card.
  const dismissing = useRef(false);
  useEffect(() => {
    if (!dismissing.current) return;
    dismissing.current = false;
    const active = document.activeElement;
    if (!active || active === document.body) rootRef.current?.focus();
  }, [count]);
  const dismiss = () => {
    if (!insight || !onDismiss) return;
    dismissing.current = true;
    const left = insights.filter((i) => i.id !== insight.id);
    setTurned('next');
    say(Math.min(index, left.length - 1), left, m.dismissed);
    onDismiss(insight);
  };

  const handleKey = (e: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if ((e.target as Element).closest(OWN_ARROWS)) return;
    e.preventDefault();
    const forward = readDir(e.currentTarget) === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    turn(e.key === forward ? 1 : -1);
  };

  // A swipe with a finger or pen. The page follows a little, then turns or settles back.
  const swipe = useRef<{ id: number; x: number; y: number; sideways: boolean } | null>(null);
  const settle = () => {
    swipe.current = null;
    const el = pageRef.current;
    if (el) {
      el.style.removeProperty('--_drag');
      delete el.dataset.dragging;
    }
  };
  const swipeHandlers = {
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'mouse' || !e.isPrimary || count < 2) return;
      if ((e.target as Element).closest(OWN_ARROWS)) return;
      swipe.current = { id: e.pointerId, x: e.clientX, y: e.clientY, sideways: false };
    },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
      const s = swipe.current;
      if (!s || s.id !== e.pointerId) return;
      const dx = e.clientX - s.x;
      if (!s.sideways && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - s.y))
        s.sideways = true;
      if (s.sideways && pageRef.current) {
        pageRef.current.dataset.dragging = '';
        pageRef.current.style.setProperty('--_drag', `${Math.round(dx / 3)}px`);
      }
    },
    onPointerUp: (e: PointerEvent<HTMLDivElement>) => {
      const s = swipe.current;
      if (!s || s.id !== e.pointerId) return;
      const dx = e.clientX - s.x;
      const far = s.sideways && Math.abs(dx) >= SWIPE;
      settle();
      if (!far) return;
      const forward = readDir(e.currentTarget) === 'rtl' ? dx > 0 : dx < 0;
      turn(forward ? 1 : -1);
    },
    onPointerCancel: settle,
  };

  const chart = insight?.chart;
  const seriesMark = (key: string | undefined) => {
    const i = chart && key ? chart.series.findIndex((s) => s.key === key) : -1;
    const s = chart?.series[i];
    return s ? (
      <span
        className="mn-chart__swatch"
        data-marker="line"
        data-dashed={s.dashed || undefined}
        style={colorStyle(s.color ?? defaultChartColor(i, 'data'))}
        aria-hidden
      />
    ) : null;
  };
  // The figures name every line already: a legend would say it twice.
  const figuresAreLegend = Boolean(
    chart?.series.every((s) => insight?.figures?.some((f) => f.series === s.key)),
  );
  const hasWhy = Boolean(insight?.reason || insight?.sources?.length);

  return (
    // The arrow keys turn the page from any button inside; every action also has its own button.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <section
      aria-labelledby={titleId}
      aria-busy={status === 'loading' || undefined}
      tabIndex={-1}
      {...rest}
      ref={setRoot}
      className={cx('mn-ai-insight-deck', className)}
      data-status={status === 'ready' && count === 0 ? 'empty' : status}
      onKeyDown={handleKey}
    >
      <div className="mn-ai-insight-deck__header">
        <p id={titleId} className="mn-ai-insight-deck__title" dir="auto">
          {title ?? m.title}
        </p>
        {insight ? (
          <div className="mn-ai-insight-deck__nav">
            {count > 1 ? (
              <>
                <IconButton
                  size="xs"
                  label={m.previous}
                  icon={<ChevronRightGlyph className="mn-ai-insight-deck__back" />}
                  onClick={() => turn(-1)}
                />
                <span className="mn-ai-insight-deck__position">{m.position(index + 1, count)}</span>
                <IconButton
                  size="xs"
                  label={m.next}
                  icon={<ChevronRightGlyph className="mn-ai-insight-deck__forward" />}
                  onClick={() => turn(1)}
                />
              </>
            ) : null}
            {onDismiss ? (
              <IconButton
                size="xs"
                label={m.dismiss}
                icon={<CloseGlyph />}
                className="mn-ai-insight-deck__dismiss"
                onClick={dismiss}
              />
            ) : null}
          </div>
        ) : null}
      </div>

      {insight ? (
        <div
          key={insight.id}
          ref={pageRef}
          className="mn-ai-insight-deck__page"
          data-turned={turned}
          {...swipeHandlers}
        >
          <p className="mn-ai-insight-deck__text" dir="auto">
            {typeof insight.text === 'string'
              ? insight.text
              : insight.text.map((t, i) =>
                  typeof t === 'string' ? (
                    t
                  ) : (
                    <strong key={i} className="mn-ai-insight-deck__figure-text">
                      <bdi>{t.figure}</bdi>
                    </strong>
                  ),
                )}
          </p>

          {insight.figures?.length ? (
            <dl className="mn-ai-insight-deck__figures">
              {insight.figures.map((f, i) => (
                <div key={i} className="mn-ai-insight-deck__figure">
                  <dt>
                    {seriesMark(f.series)}
                    <span dir="auto">{f.label}</span>
                  </dt>
                  <dd>
                    <bdi className="mn-ai-insight-deck__value">{f.value}</bdi>
                    {f.change ? (
                      <DeltaIndicator
                        size="sm"
                        {...f.change}
                        {...(locale !== undefined ? { locale } : {})}
                      />
                    ) : null}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}

          {chart ? (
            <InsightChart
              chart={chart}
              hideLegend={figuresAreLegend}
              height={chartHeight}
              locale={locale}
              labels={chartLabels}
              messages={m}
            />
          ) : null}

          {(insight.question && onAsk) || hasWhy ? (
            <div className="mn-ai-insight-deck__footer">
              {insight.question && onAsk ? (
                <Button
                  size="sm"
                  className="mn-ai-insight-deck__ask"
                  onClick={() => onAsk(insight.question ?? '', insight)}
                >
                  <span dir="auto">{insight.question}</span>
                </Button>
              ) : null}
              {hasWhy ? (
                <Button
                  size="sm"
                  variant="ghost"
                  className="mn-ai-insight-deck__why"
                  aria-expanded={whyOpen}
                  aria-controls={whyOpen ? whyId : undefined}
                  trailingIcon={<ChevronDownGlyph />}
                  onClick={() => setOpenWhy(whyOpen ? undefined : insight.id)}
                >
                  {m.why}
                </Button>
              ) : null}
            </div>
          ) : null}
          {whyOpen ? (
            <div id={whyId} className="mn-ai-insight-deck__reason">
              {insight.reason ? <p dir="auto">{insight.reason}</p> : null}
              {insight.sources?.length ? (
                <AiSourceList
                  sources={insight.sources}
                  onOpen={onOpenSource}
                  numbered={false}
                  messages={sourceMessages}
                />
              ) : null}
            </div>
          ) : null}
        </div>
      ) : status === 'loading' ? (
        <div className="mn-ai-insight-deck__loading">
          <Skeleton shape="text" width="92%" />
          <Skeleton shape="text" width="64%" />
          <Skeleton height={chartHeight} />
          <span role="status" className="mn-visually-hidden">
            {m.loading}
          </span>
        </div>
      ) : status === 'error' ? (
        onRetry ? (
          <InlineErrorRetry
            onRetry={onRetry}
            retryLabel={m.retry}
            returnFocusTo={() => rootRef.current}
          >
            {m.error}
          </InlineErrorRetry>
        ) : (
          <p className="mn-ai-insight-deck__empty" role="alert">
            {m.error}
          </p>
        )
      ) : (
        <p className="mn-ai-insight-deck__empty">{m.empty}</p>
      )}

      <span aria-live="polite" className="mn-visually-hidden">
        {announcement}
      </span>
    </section>
  );
});
