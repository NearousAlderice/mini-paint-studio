# Paint Data Sources & Attribution

Mini Paint Studio uses verified, real miniature paint color data from the open-source **Paintdex** project. No paint names or hex codes in this repository are fabricated.

## Source Repository

- **Project:** [s10-steve/paintdex](https://github.com/s10-steve/paintdex)
- **License:** MIT License (`Copyright (c) 2026 Paintdex contributors`)
- **Files Used:**
  - `https://raw.githubusercontent.com/s10-steve/paintdex/main/data/paints/warhammer.json` (Warhammer / Citadel Colour)
  - `https://raw.githubusercontent.com/s10-steve/paintdex/main/data/paints/vallejo.json` (Vallejo)
  - `https://raw.githubusercontent.com/s10-steve/paintdex/main/data/paints/army-painter.json` (The Army Painter)

## Filtering Applied

In accordance with the project's 3-brand focus, `src/data/paints.json` includes **only** active, valid-hex color paints from:

| Brand | Bundled Paints | Metallic Paints |
| --- | ---: | ---: |
| **Citadel** (Warhammer) | 524 | 37 |
| **Vallejo** | 1,205 | 75 |
| **The Army Painter** | 734 | 60 |
| **Total** | **2,463** | **172** |

Records excluded during trimming:
- All other paint brands (none included).
- Discontinued paints (`discontinued: true`).
- Clear mediums and varnishes (`type: "medium"` or `type: "varnish"`).

## Color Matching Method

Cross-brand paint equivalents are calculated locally in the browser using **CIEDE2000 (ΔE00)** perceptual color difference in CIE L*a*b* (D65) space per Sharma, Wu & Dalal (2005).
