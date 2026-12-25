import { describe, expect, it } from 'vitest';
import type { PartLayer } from '../../types';
import { filterPaints } from '../paintMatcher';
import {
  formatRecipeJson,
  formatRecipeMarkdown,
  formatRecipeText,
} from '../recipeExport';

describe('Paint recipe export formatting', () => {
  const [citadelPaint] = filterPaints({ brand: 'Citadel', query: 'Mephiston Red' });
  const [vallejoPaint] = filterPaints({ brand: 'Vallejo', finish: 'metallic' });

  const sampleParts: PartLayer[] = [
    {
      id: 'cloak',
      name: 'Cloak',
      paintId: citadelPaint.id,
      coverage: 80,
      finish: 'matte',
      visible: true,
      guideColor: '#f59e0b',
    },
    {
      id: 'weapon',
      name: 'Weapon',
      paintId: vallejoPaint.id,
      coverage: 90,
      finish: 'metallic',
      visible: true,
      guideColor: '#38bdf8',
    },
    {
      id: 'hidden',
      name: 'Hidden Part',
      paintId: citadelPaint.id,
      coverage: 80,
      finish: 'matte',
      visible: false,
      guideColor: '#aaa',
    },
  ];

  it('formats plain text recipe excluding hidden parts', () => {
    const text = formatRecipeText(sampleParts, 'Blood Knight');
    expect(text).toContain('Blood Knight');
    expect(text).toContain('Cloak');
    expect(text).toContain(citadelPaint.name);
    expect(text).toContain('Citadel');
    expect(text).toContain('Weapon');
    expect(text).toContain('Vallejo');
    expect(text).not.toContain('Hidden Part');
  });

  it('formats Markdown table with hex codes and finishes', () => {
    const md = formatRecipeMarkdown(sampleParts, 'Blood Knight');
    expect(md).toContain('| Part | Brand | Range | Paint | Hex | Finish | Coverage |');
    expect(md).toContain(citadelPaint.hex);
    expect(md).toContain('| metallic | 90% |');
  });

  it('exports valid JSON with structured part records', () => {
    const parsed = JSON.parse(formatRecipeJson(sampleParts, 'Blood Knight'));
    expect(parsed.schemeName).toBe('Blood Knight');
    expect(parsed.parts).toHaveLength(2);
    expect(parsed.parts[0].brand).toBe('Citadel');
    expect(parsed.parts[1].brand).toBe('Vallejo');
  });
});
