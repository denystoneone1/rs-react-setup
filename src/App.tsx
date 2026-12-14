import './index.css';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WeatherDashboard } from './components/WeatherDashboard';

export function App() {
  return (
    <ErrorBoundary>
      <WeatherDashboard />
    </ErrorBoundary>
  );
}
