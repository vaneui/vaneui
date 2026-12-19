import ReactDOM from 'react-dom/client';
import { TestHarness } from './test-fixtures';
import { sectionsFromUrl } from './sections';

// Import Tailwind-consumer CSS (pre-built by @tailwindcss/cli before tests run)
import './tailwind-output.css';

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);
root.render(<TestHarness only={sectionsFromUrl()} />);
