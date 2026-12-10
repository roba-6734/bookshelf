import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './App';
import { ErrorBoundary } from './ui/ErrorBoundary';
import './styles/global.css';

async function start() {
  if (import.meta.env.DEV) {
    const { installDevTools } = await import('./data/devTools');
    // sample data is a convenience: if it can't be stored, start anyway
    await installDevTools().catch((e: unknown) => console.error('Seeding failed', e));
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ErrorBoundary>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <App />
        </BrowserRouter>
      </ErrorBoundary>
    </StrictMode>,
  );
}

void start();
