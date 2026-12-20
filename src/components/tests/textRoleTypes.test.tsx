import { render } from '@testing-library/react';
import { Text, Title, SectionTitle, PageTitle } from '../ui/typography';

// The text roles are JSX props of Text in TypeScript (`<Text caption>`), and of Text only: the
// headings take none. This file fails to compile while Text's props do not declare them;
// textRoles.test.tsx checks what they render.
describe('Text role props in TypeScript', () => {
  it('Text accepts lead, label, caption and metric', () => {
    const { container } = render(
      <>
        <Text lead>Lead</Text>
        <Text label>Label</Text>
        <Text caption>Caption</Text>
        <Text metric>1,284</Text>
        <Text caption danger>Caption in danger</Text>
      </>,
    );
    expect(container.querySelectorAll('p')).toHaveLength(5);
  });

  it('the headings take no role', () => {
    const { container } = render(
      <>
        {/* @ts-expect-error a heading has no text role */}
        <Title caption>Title</Title>
        {/* @ts-expect-error a heading has no text role */}
        <SectionTitle lead>Section title</SectionTitle>
        {/* @ts-expect-error a heading has no text role */}
        <PageTitle metric>Page title</PageTitle>
      </>,
    );
    expect(container.children).toHaveLength(3);
  });
});
