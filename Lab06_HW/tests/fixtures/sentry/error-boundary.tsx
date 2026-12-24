import { createRoot } from 'react-dom/client';
import AppErrorBoundary from '../../../apps/web/src/components/ui/AppErrorBoundary';

function BrokenFixture(): never {
  throw new Error('synthetic private fixture detail');
}

export function mountBoundaryFixture() {
  const host = document.createElement('div');
  host.id = 'boundary-fixture';
  document.body.append(host);
  createRoot(host).render(<AppErrorBoundary><BrokenFixture /></AppErrorBoundary>);
}
