import { test, expect, segmentContrast } from './base';
import { MARK_FILLS, MARK_SCHEMES, MARK_SURFACES, WARNING_SEGMENT_LOOKS } from './fixtures/mark-fixtures';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['WarningSegmentFixtures'] });

// A selected segment shows which segment is on by its surface alone. A filled warning surface is an
// amber that read 1.33:1 against the segment beside it on the light page, so it takes an edge
// (WARNING STATES in rules.css): the warning ring color on the control's own track, and in a ghost
// control, which has no track, the warning edge, which is the fill's text color on a fill
// (fixtures/mark-fixtures.tsx, WarningSegmentFixtures). Each look is held to 3:1 against the
// segment that is not selected, over the track or the surface around the control, on the light
// page, a light Card, the dark page, a dark Card and a filled Card of every appearance in both
// schemes, as the selected segments of status-marks.spec.ts are:
//
// - in-ghost: `<SegmentedControl ghost>` with a selected `<SegmentedControlItem warning filled>`.
// - own-in-outline, own-in-filled: a selected `<SegmentedControlItem warning filled>` in an outline
//   and in a filled control. A segment with its own look paints its surface itself in every engine,
//   so this is the rule's selector for a segment that paints itself, which a filled warning control
//   uses in a browser without anchor positioning.
// - filled-warning: `<SegmentedControl warning filled>`, drawn by its sliding indicator with anchor
//   positioning and by the selected segment itself without, so the same check runs on the
//   indicator in Chromium and on the segment where an engine has no anchor positioning.
//
// The spec is in CROSS_ENGINE_SPECS: which of the two draws the surface is an engine's own. It
// reads computed colors only (segmentContrast in ./base), no layout.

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
