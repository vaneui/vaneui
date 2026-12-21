import { render } from '@testing-library/react';
import { format } from 'util';
import { Text, Title, SectionTitle, PageTitle } from '../ui/typography';

// The text roles are JSX props of Text in TypeScript (`<Text caption>`), and of Text only: the
// headings take none. This file fails to compile while Text's props do not declare them;
// textRoles.test.tsx checks what they render.
describe('Text role props in TypeScript', () => {
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    errorSpy.mockRestore();
  });

  /** What React reported, as it would print it. */
  const errors = () => errorSpy.mock.calls.map(args => format(...args));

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
    // React reports an unknown attribute on the DOM (`caption="true"`) as an error
    expect(errors()).toEqual([]);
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
    // The cases above pass a role a heading does not take, on purpose, so React may report the
    // attribute on the DOM; any other error is a new one. React 19 prints the report as it is;
    // React 18, also in the peer range, puts "Warning: " before it (and the component stack after).
    const unexpected = errors().filter(e => !/^(?:Warning: )?Received `true` for a non-boolean attribute `(caption|lead|metric)`\./.test(e));
    expect(unexpected).toEqual([]);
  });
});
