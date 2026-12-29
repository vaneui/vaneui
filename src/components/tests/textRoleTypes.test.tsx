import { render } from '@testing-library/react';
import { format } from 'util';
import { Text, Title, SectionTitle, PageTitle } from '../ui/typography';

// Does not compile unless Text, and only Text, declares the roles. textRoles.test.tsx checks the render.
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
    // The roles on headings are on purpose, so only that report may appear. React 18 puts "Warning: " before it.
    const unexpected = errors().filter(e => !/^(?:Warning: )?Received `true` for a non-boolean attribute `(caption|lead|metric)`\./.test(e));
    expect(unexpected).toEqual([]);
  });
});
