import ReactDOM from 'react-dom/client';
import { TestHarness } from './test-fixtures';
import { sectionsFromUrl } from './sections';
import { fontsLoaded } from './fonts';

// First, so that a class the library uses too keeps the place the prebuilt sheet gives it.
import './fixture-utilities.css';
// Import VaneUI pre-built CSS
import '../../dist/ui.css';

// No StrictMode: these tests read computed CSS, and rendering twice halves their speed.
const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);
await fontsLoaded;
root.render(<TestHarness only={sectionsFromUrl()} />);
