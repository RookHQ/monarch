import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Glide, useGlide } from './glide.js';

function List() {
  const ref = useGlide<HTMLDivElement>('.row');
  return (
    <div ref={ref} data-testid="list">
      <Glide className="fill" />
      <button className="row">One</button>
      <button className="row">Two</button>
      <p>Heading</p>
    </div>
  );
}

const over = (el: Element, pointerType: string) =>
  fireEvent(el, Object.assign(new MouseEvent('pointerover', { bubbles: true }), { pointerType }));

describe('useGlide', () => {
  it('follows the mouse over rows and steps back everywhere else', () => {
    render(<List />);
    const list = screen.getByTestId('list');
    expect(list.querySelector('.fill')).toHaveAttribute('aria-hidden', 'true');
    over(screen.getByText('One'), 'mouse');
    expect(list).toHaveAttribute('data-glide');
    over(screen.getByText('Heading'), 'mouse');
    expect(list).not.toHaveAttribute('data-glide');
    over(screen.getByText('Two'), 'mouse');
    fireEvent(list, new MouseEvent('pointerleave'));
    expect(list).not.toHaveAttribute('data-glide');
  });

  it('leaves touch to the rows’ own fill', () => {
    render(<List />);
    over(screen.getByText('One'), 'touch');
    expect(screen.getByTestId('list')).not.toHaveAttribute('data-glide');
  });
});
