// Error state for the list or the panel (S15, second card): what went wrong, what to do, one button.
import { states } from '../../copy/pages';
import { Button } from '../ui';
import './states.css';

export interface LoadErrorProps {
  /** which area failed; the words differ */
  area?: 'list' | 'panel';
  /** called by Try again; the default reloads the page */
  onRetry?: () => void;
}

export default function LoadError({ area = 'list', onRetry = () => window.location.reload() }: LoadErrorProps) {
  const copy = area === 'panel' ? states.panelError : states.listError;
  return (
    <div class="state-error" role="alert" data-state="error">
      <h2 class="state-error-title">{copy.heading}</h2>
      <p>{copy.body}</p>
      <Button variant="primary" onClick={onRetry}>
        {states.retry}
      </Button>
    </div>
  );
}
