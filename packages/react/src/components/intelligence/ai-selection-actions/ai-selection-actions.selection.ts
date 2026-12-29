/**
 * Reads, measures and restores a text selection by character offsets, in a
 * text field or in ordinary content. Offsets survive a re-render that replaces
 * the text nodes; a DOM Range does not.
 */

export type AiSelectionField = HTMLTextAreaElement | HTMLInputElement;

/** What is selected: `text.slice(start, end)` of a field's value or an element's text. */
export interface AiSelectionSnapshot {
  /** `field` for an input or textarea, `content` for any other text. */
  source: 'field' | 'content';
  /** The field, or the element whose text the offsets count in. */
  element: HTMLElement;
  text: string;
  start: number;
  end: number;
  selection: string;
}

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Input types that hold prose. Never a password; email and number have no selection to read. */
const TEXT_INPUTS = new Set(['text', 'search', 'url', 'tel']);

export function isTextField(node: Element | null): node is AiSelectionField {
  if (node instanceof HTMLTextAreaElement) return true;
  return node instanceof HTMLInputElement && TEXT_INPUTS.has(node.type);
}

export const isEditableField = (el: HTMLElement) => isTextField(el) && !el.readOnly && !el.disabled;

/** The selection inside `root`, or null when nothing in it is selected. */
export function readSelection(root: HTMLElement): AiSelectionSnapshot | null {
  const active = document.activeElement;
  if (active && root.contains(active) && isTextField(active)) {
    const { selectionStart: start, selectionEnd: end, value } = active;
    if (start === null || end === null || start === end) return null;
    const selection = value.slice(start, end);
    return { source: 'field', element: active, text: value, start, end, selection };
  }
  const chosen = document.getSelection();
  if (!chosen || chosen.rangeCount === 0 || chosen.isCollapsed) return null;
  const range = chosen.getRangeAt(0);
  if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return null;
  const before = document.createRange();
  before.selectNodeContents(root);
  before.setEnd(range.startContainer, range.startOffset);
  const start = before.toString().length;
  const selection = range.toString();
  if (!selection) return null;
  return {
    source: 'content',
    element: root,
    text: root.textContent ?? '',
    start,
    end: start + selection.length,
    selection,
  };
}

/** The text nodes that hold characters `start` to `end` of an element's text. */
function textParts(root: HTMLElement, start: number, end: number) {
  const parts: { node: Text; from: number; to: number }[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let at = 0;
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const next = at + node.data.length;
    if (next > start && at < end)
      parts.push({ node, from: Math.max(0, start - at), to: Math.min(node.data.length, end - at) });
    if (next >= end) break;
    at = next;
  }
  return parts;
}

/** Selects the snapshot's characters again and gives a field its focus back. */
export function restoreSelection(snap: AiSelectionSnapshot): void {
  if (!snap.element.isConnected) return;
  if (isTextField(snap.element)) {
    snap.element.focus({ preventScroll: true });
    snap.element.setSelectionRange(snap.start, snap.end);
    return;
  }
  const parts = textParts(snap.element, snap.start, snap.end);
  const first = parts[0];
  const last = parts[parts.length - 1];
  const chosen = document.getSelection();
  if (!first || !last || !chosen) return;
  const range = document.createRange();
  range.setStart(first.node, first.from);
  range.setEnd(last.node, last.to);
  chosen.removeAllRanges();
  chosen.addRange(range);
}

/** One box per line: joins the boxes that sit on the same line. */
function byLine(rects: Box[]): Box[] {
  const lines: Box[] = [];
  for (const r of rects) {
    if (r.width < 0.5 || r.height < 0.5) continue;
    const middle = r.top + r.height / 2;
    const line = lines.find((l) => middle > l.top && middle < l.top + l.height);
    if (!line) {
      lines.push({ left: r.left, top: r.top, width: r.width, height: r.height });
      continue;
    }
    const right = Math.max(line.left + line.width, r.left + r.width);
    const bottom = Math.max(line.top + line.height, r.top + r.height);
    line.left = Math.min(line.left, r.left);
    line.top = Math.min(line.top, r.top);
    line.width = right - line.left;
    line.height = bottom - line.top;
  }
  return lines;
}

const MIRRORED = [
  'direction',
  'font-family',
  'font-size',
  'font-stretch',
  'font-style',
  'font-variant',
  'font-weight',
  'letter-spacing',
  'line-height',
  'overflow-wrap',
  'padding-bottom',
  'padding-left',
  'padding-right',
  'padding-top',
  'tab-size',
  'text-align',
  'text-indent',
  'text-transform',
  'unicode-bidi',
  'word-break',
  'word-spacing',
];

/** Browsers do not say where text sits inside a field, so a hidden copy is measured. */
function fieldBoxes(field: AiSelectionField, start: number, end: number): Box[] {
  const box = field.getBoundingClientRect();
  if (!box.width) return [];
  const style = getComputedStyle(field);
  const copy = document.createElement('div');
  for (const name of MIRRORED) copy.style.setProperty(name, style.getPropertyValue(name));
  const single = field instanceof HTMLInputElement;
  Object.assign(copy.style, {
    position: 'fixed',
    top: '0',
    left: '0',
    visibility: 'hidden',
    pointerEvents: 'none',
    boxSizing: 'border-box',
    border: '0',
    width: `${field.clientWidth}px`,
    whiteSpace: single ? 'pre' : 'pre-wrap',
    ...(single
      ? { lineHeight: `${field.clientHeight}px`, paddingTop: '0', paddingBottom: '0' }
      : {}),
  });
  const mark = document.createElement('span');
  mark.textContent = field.value.slice(start, end);
  copy.append(field.value.slice(0, start), mark, `${field.value.slice(end)}\u200b`);
  document.body.append(copy);
  const origin = copy.getBoundingClientRect();
  const left = box.left + field.clientLeft;
  const top = box.top + field.clientTop;
  const right = left + field.clientWidth;
  const bottom = top + field.clientHeight;
  const boxes = Array.from(mark.getClientRects(), (r) => {
    // Clip to the part of the field that is scrolled into view.
    const x = Math.max(left, r.left - origin.left + left - field.scrollLeft);
    const y = Math.max(top, r.top - origin.top + top - field.scrollTop);
    const x2 = Math.min(right, r.right - origin.left + left - field.scrollLeft);
    const y2 = Math.min(bottom, r.bottom - origin.top + top - field.scrollTop);
    return { left: x, top: y, width: x2 - x, height: y2 - y };
  });
  copy.remove();
  return byLine(boxes);
}

/** Where the selected characters are on screen, one box per line. */
export function selectionBoxes(
  snap: Pick<AiSelectionSnapshot, 'element' | 'start' | 'end'>,
): Box[] {
  if (isTextField(snap.element)) return fieldBoxes(snap.element, snap.start, snap.end);
  const rects: Box[] = [];
  for (const { node, from, to } of textParts(snap.element, snap.start, snap.end)) {
    const range = document.createRange();
    range.setStart(node, from);
    range.setEnd(node, to);
    // jsdom has no layout: Range.getClientRects is missing there.
    if (typeof range.getClientRects === 'function') rects.push(...range.getClientRects());
  }
  return byLine(rects);
}

/** The box around every line. Falls back to the element's own box. */
export function boundsOf(boxes: Box[], element: HTMLElement): DOMRect {
  if (boxes.length === 0) return element.getBoundingClientRect();
  const left = Math.min(...boxes.map((b) => b.left));
  const top = Math.min(...boxes.map((b) => b.top));
  const right = Math.max(...boxes.map((b) => b.left + b.width));
  const bottom = Math.max(...boxes.map((b) => b.top + b.height));
  const rect = { x: left, y: top, left, top, right, bottom, width: right - left };
  return { ...rect, height: bottom - top, toJSON: () => rect } as DOMRect;
}

/**
 * Replaces characters in a field the way typing does, so the browser's own
 * undo keeps working and a controlled React field hears the change.
 */
export function replaceInField(
  field: AiSelectionField,
  start: number,
  end: number,
  replacement: string,
): void {
  const next = field.value.slice(0, start) + replacement + field.value.slice(end);
  field.focus({ preventScroll: true });
  field.setSelectionRange(start, end);
  let typed = false;
  try {
    typed = document.execCommand(replacement ? 'insertText' : 'delete', false, replacement);
  } catch {
    typed = false;
  }
  if (!typed || field.value !== next) {
    const proto =
      field instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(field, next);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  }
  field.setSelectionRange(start, start + replacement.length);
}
