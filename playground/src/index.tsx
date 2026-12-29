import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// First, so that a class the library uses too keeps the place the prebuilt sheet gives it.
import './playground-utilities.css';
// Import VaneUI CSS
import '../../dist/ui.css';

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);

root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);