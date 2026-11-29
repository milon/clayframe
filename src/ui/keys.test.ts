import { describe, expect, it } from 'vitest';
import { helpGroups, type Shortcut } from './keys';

const noop = () => undefined;

describe('helpGroups', () => {
  it('groups in order and merges keys that share a label', () => {
    const shortcuts: Shortcut[] = [
      { key: ' ', label: 'Capture', group: 'Shoot', run: noop },
      { key: ',', label: 'Previous', group: 'Navigate', run: noop },
      { key: 'ArrowLeft', label: 'Previous', group: 'Navigate', run: noop },
      { key: 'x', label: 'Hidden', run: noop },
    ];
    expect(helpGroups(shortcuts)).toEqual([
      { group: 'Shoot', rows: [{ label: 'Capture', keys: ['Space'] }] },
      { group: 'Navigate', rows: [{ label: 'Previous', keys: [',', '←'] }] },
    ]);
  });
});
