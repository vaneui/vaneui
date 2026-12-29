import { render } from '@testing-library/react';
import { ThemeProvider } from '../ThemeProvider';
import { Modal } from '../ui/modal';
import { Title } from '../ui/typography';
import type { ModalProps } from '../ui/modal';

// The native `title` attribute is a string and must not narrow the prop, which takes any node.
describe('ModalProps title type', () => {
  it('should accept a ReactNode title at the type level and render it', () => {
    // does not compile if the native attribute narrows the type
    const reactNodeTitle: ModalProps['title'] = <Title>Custom node title</Title>;

    const { getByText } = render(
      <ThemeProvider>
        <Modal open title={reactNodeTitle} portal={false}>
          Body content
        </Modal>
      </ThemeProvider>
    );

    expect(getByText('Custom node title')).toBeInTheDocument();
  });

  it('should still accept a plain string title', () => {
    const { getByText } = render(
      <ThemeProvider>
        <Modal open title="String title" portal={false}>
          Body content
        </Modal>
      </ThemeProvider>
    );

    expect(getByText('String title')).toBeInTheDocument();
  });
});
