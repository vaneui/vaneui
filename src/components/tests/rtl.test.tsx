import '@testing-library/jest-dom';
import { render } from '@testing-library/react';

import {
  Text,
  Title,
  SectionTitle,
  PageTitle,
  NavLink,
  MenuItem,
  MenuLabel,
  Field,
  Table,
  Tbody,
  Tr,
  Th,
  Td,
  Caption,
} from '../../index';

// Right-to-left behaviour that does not need a layout engine. The e2e RTL sweep (e2e/rtl.spec.ts)
// checks where the text actually lands.

describe('text starts at the reading start by default', () => {
  // Each component that shows text, rendered with no alignment prop: a left default put Arabic and
  // Hebrew text at the far edge of the box, away from where the line starts.
  const cases: [string, () => HTMLElement][] = [
    ['Text', () => render(<Text>Text</Text>).container.querySelector('p')!],
    ['Title', () => render(<Title>Title</Title>).container.querySelector('h3')!],
    ['SectionTitle', () => render(<SectionTitle>Section</SectionTitle>).container.querySelector('h2')!],
    ['PageTitle', () => render(<PageTitle>Page</PageTitle>).container.querySelector('h1')!],
    ['NavLink', () => render(<NavLink href="#a">Link</NavLink>).container.querySelector('a')!],
    ['MenuItem', () => render(<MenuItem>Item</MenuItem>).container.querySelector('.vane-menu-item') as HTMLElement],
    ['MenuLabel', () => render(<MenuLabel>Label</MenuLabel>).container.querySelector('.vane-menu-label') as HTMLElement],
    ['Field description', () => render(<Field label="Name" description="Help"><input /></Field>).container.querySelector('.vane-field-description') as HTMLElement],
    ['Field error', () => render(<Field label="Name" error="Wrong"><input /></Field>).container.querySelector('.vane-field-error') as HTMLElement],
    ['Th', () => render(<Table><Tbody><Tr><Th>Head</Th></Tr></Tbody></Table>).container.querySelector('th')!],
    ['Td', () => render(<Table><Tbody><Tr><Td>Cell</Td></Tr></Tbody></Table>).container.querySelector('td')!],
    ['Caption', () => render(<Table><Caption>Caption</Caption><Tbody><Tr><Td>Cell</Td></Tr></Tbody></Table>).container.querySelector('caption')!],
  ];

  it.each(cases)('%s', (_name, renderIt) => {
    const el = renderIt();
    expect(el).toBeTruthy();
    expect(el).toHaveClass('text-start');
    expect(el).not.toHaveClass('text-left');
  });

  it('textLeft still asks for the physical left side', () => {
    const { container } = render(<Text textLeft>Text</Text>);
    expect(container.querySelector('p')).toHaveClass('text-left');
    expect(container.querySelector('p')).not.toHaveClass('text-start');
  });
});
