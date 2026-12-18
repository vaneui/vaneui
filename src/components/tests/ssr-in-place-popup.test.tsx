/**
 * @jest-environment node
 */
import { useRef } from 'react';
import { renderToString } from 'react-dom/server';
import { ThemeProvider, Popup, PopupTrigger, Menu, MenuItem, Tooltip, Button, Text } from '../../index';

// An open popup rendered in place (portal={false}) is placed by an anchor name the client sets on
// its trigger. Server markup for it sat unpositioned at the corner of its containing block, over the
// page, until hydration; like a portaled popup, it opens on the first client commit instead.
function InPlace() {
  const ref = useRef<HTMLButtonElement>(null);
  return (<><Button ref={ref}>Anchor</Button><Popup open portal={false} anchorRef={ref} aria-label="P">Popup body</Popup></>);
}

describe('server markup of open in-place popups', () => {
  it('has no popup for Popup, PopupTrigger, Menu and Tooltip', () => {
    const html = renderToString(
      <ThemeProvider>
        <InPlace />
        <PopupTrigger defaultOpen popupProps={{ portal: false }} popup={<Text>Trigger body</Text>}><Button>PT</Button></PopupTrigger>
        <Menu defaultOpen portal={false} trigger={<Button>Menu</Button>}><MenuItem>Item</MenuItem></Menu>
        <Tooltip defaultOpen popupProps={{ portal: false }} content="Tip"><Button>TT</Button></Tooltip>
      </ThemeProvider>
    );
    expect(html).toContain('Anchor');
    expect(html).not.toContain('vane-popup');
    expect(html).not.toContain('Popup body');
    expect(html).not.toContain('Trigger body');
    expect(html).not.toContain('role="menu"');
    expect(html).not.toContain('role="tooltip"');
  });

  it('keeps the content of a keepMounted in-place popup hidden', () => {
    function Kept() {
      const ref = useRef<HTMLButtonElement>(null);
      return (<><Button ref={ref}>Anchor</Button><Popup open keepMounted portal={false} anchorRef={ref} aria-label="P">Kept body</Popup></>);
    }
    const html = renderToString(<ThemeProvider><Kept /></ThemeProvider>);
    // in the markup for search engines and no-script readers, but not shown over the page
    expect(html).toMatch(/class="[^"]*\bhidden\b[^"]*"[^>]*>.*Kept body/);
  });
});
