import ReactDOM from 'react-dom/client';
import { TestHarness } from './test-fixtures';
import { sectionsFromUrl } from './sections';
import { fontsLoaded } from './fonts';

// Import Tailwind-consumer CSS (pre-built by @tailwindcss/cli before tests run)
import './tailwind-output.css';

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);
await fontsLoaded;
root.render(<TestHarness only={sectionsFromUrl()} />);
