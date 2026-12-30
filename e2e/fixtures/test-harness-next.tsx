import ReactDOM from 'react-dom/client';
import { TestHarness } from './test-fixtures';
import { sectionsFromUrl } from './sections';
import { fontsLoaded } from './fonts';

// A consumer's CSS as a Next.js build lowers it. Loaded as text, so this build does not process it again.
import css from './next-output.css?raw';

const style = document.createElement('style');
style.textContent = css;
document.head.append(style);

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);
await fontsLoaded;
root.render(<TestHarness only={sectionsFromUrl()} />);
