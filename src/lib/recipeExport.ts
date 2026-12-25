import type { PartLayer, Paint } from '../types';
import { getPaintById } from './paintMatcher';

export interface RecipeRow {
  partName: string;
  paint: Paint | null;
  customHex: string | null;
  finish: PartLayer['finish'];
  coverage: number;
}

export function buildRecipeRows(parts: PartLayer[]): RecipeRow[] {
  return parts
    .filter((p) => p.visible && (p.paintId || p.customHex))
    .map((p) => ({
      partName: p.name,
      paint: p.paintId ? getPaintById(p.paintId) ?? null : null,
      customHex: p.customHex ?? null,
      finish: p.finish,
      coverage: p.coverage,
    }));
}

export function formatRecipeText(
  parts: PartLayer[],
  schemeName = 'Mini Paint Scheme'
): string {
  const rows = buildRecipeRows(parts);
  if (rows.length === 0) {
    return `${schemeName}\n(No paints assigned yet)`;
  }
  const lines = [schemeName, '='.repeat(schemeName.length), ''];
  for (const row of rows) {
    if (row.paint) {
      const code = row.paint.code ? ` [${row.paint.code}]` : '';
      lines.push(
        `- ${row.partName}: ${row.paint.brand} ${row.paint.range} — ${row.paint.name}${code} (${row.paint.hex}) | ${row.finish}, ${row.coverage}% coverage`
      );
    } else if (row.customHex) {
      lines.push(
        `- ${row.partName}: Custom Color (${row.customHex}) | ${row.finish}, ${row.coverage}% coverage`
      );
    }
  }
  return lines.join('\n');
}

export function formatRecipeMarkdown(
  parts: PartLayer[],
  schemeName = 'Mini Paint Scheme'
): string {
  const rows = buildRecipeRows(parts);
  if (rows.length === 0) {
    return `### ${schemeName}\n\n_No paints assigned yet._`;
  }
  const lines = [
    `### ${schemeName}`,
    '',
    '| Part | Brand | Range | Paint | Hex | Finish | Coverage |',
    '| --- | --- | --- | --- | --- | --- | --- |',
  ];
  for (const row of rows) {
    if (row.paint) {
      const name = row.paint.code
        ? `${row.paint.name} (${row.paint.code})`
        : row.paint.name;
      lines.push(
        `| ${row.partName} | ${row.paint.brand} | ${row.paint.range} | ${name} | \`${row.paint.hex}\` | ${row.finish} | ${row.coverage}% |`
      );
    } else if (row.customHex) {
      lines.push(
        `| ${row.partName} | Custom | — | Custom Swatch | \`${row.customHex}\` | ${row.finish} | ${row.coverage}% |`
      );
    }
  }
  return lines.join('\n');
}

export function formatRecipeJson(
  parts: PartLayer[],
  schemeName = 'Mini Paint Scheme'
): string {
  const rows = buildRecipeRows(parts);
  return JSON.stringify(
    {
      schemeName,
      exportedAt: new Date().toISOString(),
      parts: rows.map((r) => ({
        part: r.partName,
        brand: r.paint?.brand ?? 'Custom',
        range: r.paint?.range ?? null,
        name: r.paint?.name ?? 'Custom Color',
        code: r.paint?.code ?? null,
        paintId: r.paint?.id ?? null,
        hex: r.paint?.hex ?? r.customHex,
        metallic: r.paint?.metallic ?? r.finish === 'metallic',
        finish: r.finish,
        coverage: r.coverage,
      })),
    },
    null,
    2
  );
}
