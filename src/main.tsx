import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { CreatorProvider } from './context/CreatorContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <CreatorProvider>
      <App />
    </CreatorProvider>
  </ErrorBoundary>
);
