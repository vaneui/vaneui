import { test, expect, segmentContrast } from './base';
import { MARK_FILLS, MARK_SCHEMES, MARK_SURFACES, WARNING_SEGMENT_LOOKS } from './fixtures/mark-fixtures';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['WarningSegmentFixtures'] });

// A filled warning segment is a light amber, so it needs an edge, whoever draws the selected surface.

const MIN = 3;

const SURFACE_NAME: Record<string, string> = {
  'light-page': 'the light page', 'light-card': 'a light Card', 'dark-page': 'the dark page', 'dark-card': 'a dark Card',
};

/** The looks on `surfaces` below 3:1 or not drawn. */
function problems(measured: Record<string, number>, surfaces: readonly string[]) {
  return surfaces.flatMap(surface => WARNING_SEGMENT_LOOKS.flatMap(look => {
    const id = `wseg-${surface}-${look}`;
    const r = measured[id];
    if (r === undefined) return [`${id}: not drawn`];
    return r < MIN ? [`${id}: ${r}:1`] : [];
  }));
}

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="wseg-surface-dark-fill-info"]');
  await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; animation: none !important; }' });
});

test.describe('a selected filled warning segment', () => {
  for (const surface of MARK_SURFACES) {
    test(`stands apart at 3:1 from the segment beside it on ${SURFACE_NAME[surface]}: in a ghost control, with its own look, and in a filled warning control`, async ({ page }) => {
      const measured = await segmentContrast(page, `input[data-testid^="wseg-${surface}-"][data-testid$="-on"]`);
      expect(problems(measured, [surface])).toEqual([]);
    });
  }

  for (const scheme of MARK_SCHEMES) {
    test(`stands apart at 3:1 from the segment beside it in a filled Card of every appearance (${scheme}): in a ghost control, with its own look, and in a filled warning control`, async ({ page }) => {
      const measured = await segmentContrast(page, `input[data-testid^="wseg-${scheme}-fill-"][data-testid$="-on"]`);
      expect(problems(measured, MARK_FILLS.map(fill => `${scheme}-fill-${fill}`))).toEqual([]);
    });
  }
});
