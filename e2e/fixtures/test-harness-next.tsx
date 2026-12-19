import ReactDOM from 'react-dom/client';
import { TestHarness } from './test-fixtures';
import { sectionsFromUrl } from './sections';

// The Tailwind-consumer CSS as a Next.js build lowers it for its default browser targets
// (scripts/nextConsumerCss.ts, run before tests). Loaded as text and added to the page as it is,
// so the harness build does not process it again.
import css from './next-output.css?raw';

const style = document.createElement('style');
style.textContent = css;
document.head.append(style);

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);
root.render(<TestHarness only={sectionsFromUrl()} />);
