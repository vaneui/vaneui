import ReactDOM from 'react-dom/client';
import { TestHarness } from './test-fixtures';
import { sectionsFromUrl } from './sections';

// The utilities the fixtures add themselves (className), which the prebuilt sheet does not hold.
// First, so that a class the library uses too keeps the place the prebuilt sheet gives it.
import './fixture-utilities.css';
// Import VaneUI pre-built CSS
import '../../dist/ui.css';

// No StrictMode: e2e reads computed CSS only — double-rendering halves throughput
// for no test-value gain. Re-add if a future test exercises effect cleanup.
const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);
root.render(<TestHarness only={sectionsFromUrl()} />);
