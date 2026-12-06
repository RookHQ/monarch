/**
 * Overlay layering: a popup opened from inside a modal surface (Dialog, Sheet,
 * Drawer, ConfirmDialog) must stack above that surface, or it opens underneath
 * and cannot be clicked. Popups portal to <body>, so only their z-index decides.
 *
 * The z-index of each element is read from the component stylesheets
 * themselves (every `*.css` under src) and resolved through the layer tokens
 * in @rookcom/monarch-tokens, so the test follows the real CSS.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { zIndex } from '../../tokens/src/primitives.js';
import { Dialog, DialogContent, DialogTitle } from '../src/components/overlays/dialog/index.js';
import { Sheet, SheetContent, SheetTitle } from '../src/components/overlays/sheet/index.js';
import { Drawer, DrawerContent, DrawerTitle } from '../src/components/overlays/drawer/index.js';
import { ConfirmDialog } from '../src/components/overlays/confirm-dialog/index.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../src/components/overlays/dropdown-menu/index.js';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '../src/components/overlays/popover/index.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '../src/components/forms/select/index.js';
import { Combobox } from '../src/components/forms/combobox/index.js';

const src = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');

function cssFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return cssFiles(path);
    return name.endsWith('.css') ? [path] : [];
  });
}

const layers = zIndex as Record<string, string>;

/** `var(--mn-z-popover)` → 1300; a plain number as it is; anything else (calc, auto) → null. */
function resolveZ(raw: string): number | null {
  const token = /^var\(--mn-z-([a-z]+)\)$/.exec(raw.trim());
  if (token) {
    const v = layers[token[1]!];
    if (v === undefined) throw new Error(`unknown layer token ${raw}`);
    return Number(v);
  }
  const n = Number(raw.trim());
  return Number.isFinite(n) ? n : null;
}

/**
 * z-index of every plain single-class selector (`.mn-menu`, not
 * `.mn-menu[data-staged]` or `.a .b`), from every stylesheet.
 */
const classZ = new Map<string, { value: number; file: string }>();
for (const file of cssFiles(src)) {
  const css = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const z = /(?:^|;)\s*z-index:\s*([^;]+);?/.exec(m[2]!);
    const value = z ? resolveZ(z[1]!) : null;
    if (value === null) continue;
    for (const selector of m[1]!.split(',')) {
      const s = selector.trim();
      if (/^\.[a-z0-9_-]+$/i.test(s) && !classZ.has(s.slice(1)))
        classZ.set(s.slice(1), { value, file });
    }
  }
}

/** The stacking level of an element: the first z-index found on it or an ancestor. */
function stackLevel(el: Element | null): number {
  for (let node = el; node && node !== document.body; node = node.parentElement) {
    for (const c of Array.from(node.classList)) {
      const hit = classZ.get(c);
      if (hit) return hit.value;
    }
  }
  throw new Error(`no z-index for ${el?.outerHTML.slice(0, 120)}`);
}

const MODAL = Number(zIndex.modal);

type Surface = (children: ReactNode) => ReactNode;
const surfaces: Record<string, Surface> = {
  Dialog: (children) => (
    <Dialog defaultOpen>
      <DialogContent>
        <DialogTitle>Edit tile</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  ),
  Sheet: (children) => (
    <Sheet defaultOpen>
      <SheetContent>
        <SheetTitle>Filters</SheetTitle>
        {children}
      </SheetContent>
    </Sheet>
  ),
  Drawer: (children) => (
    <Drawer defaultOpen>
      <DrawerContent>
        <DrawerTitle>Share</DrawerTitle>
        {children}
      </DrawerContent>
    </Drawer>
  ),
  ConfirmDialog: (children) => (
    <ConfirmDialog defaultOpen title="Move tiles?" onConfirm={() => undefined}>
      {children}
    </ConfirmDialog>
  ),
};

type User = ReturnType<typeof userEvent.setup>;
/** Each popup is opened the way a person opens it, after the modal surface has taken focus. */
type Popup = {
  element: ReactNode;
  open: (user: User) => Promise<void>;
  find: () => Promise<Element>;
};
const popups: Record<string, Popup> = {
  Select: {
    element: (
      <Select defaultValue="a">
        <SelectTrigger aria-label="Status" />
        <SelectContent>
          <SelectItem value="a">Open</SelectItem>
          <SelectItem value="b">Done</SelectItem>
        </SelectContent>
      </Select>
    ),
    open: async (user) => {
      screen.getByRole('combobox', { name: 'Status' }).focus();
      await user.keyboard('{Enter}');
    },
    find: () => screen.findByRole('listbox'),
  },
  Combobox: {
    element: (
      <Combobox
        aria-label="Owner"
        options={[
          { value: 'a', label: 'Ada' },
          { value: 'b', label: 'Ben' },
        ]}
      />
    ),
    open: async (user) => {
      await user.type(screen.getByRole('combobox', { name: 'Owner' }), 'a');
    },
    find: () => screen.findByRole('listbox'),
  },
  DropdownMenu: {
    element: (
      <DropdownMenu>
        <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Rename</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ),
    open: async (user) => {
      screen.getByRole('button', { name: 'Actions' }).focus();
      await user.keyboard('{Enter}');
    },
    find: () => screen.findByRole('menu'),
  },
  Popover: {
    element: (
      <Popover>
        <PopoverTrigger>Details</PopoverTrigger>
        <PopoverContent aria-label="Details">More about this tile</PopoverContent>
      </Popover>
    ),
    open: async (user) => {
      await user.click(screen.getByRole('button', { name: 'Details' }));
    },
    find: async () => (await screen.findByText('More about this tile')).closest('.mn-popover')!,
  },
};

describe('overlay layers', () => {
  it('reads the layer of every modal surface from the stylesheets', () => {
    expect(classZ.get('mn-dialog')?.value).toBe(MODAL);
    expect(classZ.get('mn-sheet')?.value).toBe(MODAL);
    expect(classZ.get('mn-overlay')?.value).toBeLessThan(MODAL);
  });

  it('puts every portaled popup surface above the modal layer', () => {
    // Surfaces that portal to <body> next to an open Dialog, Sheet or Drawer.
    const portaled = ['mn-menu', 'mn-popover', 'mn-tooltip', 'mn-mention-picker'];
    for (const c of portaled) {
      const hit = classZ.get(c);
      expect(hit, `${c} has a z-index`).toBeDefined();
      expect(hit!.value, `${c} (${hit!.file})`).toBeGreaterThan(MODAL);
    }
    // Toasts and tooltips stay above popups.
    expect(Number(zIndex.toast)).toBeGreaterThan(Number(zIndex.popover));
    expect(Number(zIndex.tooltip)).toBeGreaterThan(Number(zIndex.popover));
  });

  for (const [surfaceName, surface] of Object.entries(surfaces)) {
    for (const [popupName, popup] of Object.entries(popups)) {
      it(`${popupName} inside ${surfaceName} opens above it`, async () => {
        const user = userEvent.setup();
        render(<>{surface(popup.element)}</>);
        const modal =
          screen.queryByRole('alertdialog') ??
          screen.getAllByRole('dialog').find((d) => d.matches('.mn-dialog, .mn-sheet'))!;
        expect(modal).toBeTruthy();
        await popup.open(user);
        const el = await popup.find();
        // Popups portal to <body>: they are not inside the modal's stacking context.
        expect(modal.contains(el)).toBe(false);
        expect(stackLevel(el)).toBeGreaterThan(stackLevel(modal));
        // The modal's scrim is below both.
        const overlay = document.querySelector('.mn-overlay');
        if (overlay) expect(stackLevel(overlay)).toBeLessThan(stackLevel(modal));
      });
    }
  }
});
