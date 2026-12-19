/**
 * React 19 entry point for CardCraft AI.
 * Mounts the root App component into `#root` inside StrictMode.
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
