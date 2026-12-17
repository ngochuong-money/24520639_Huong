import { useEffect, useState } from 'react';

import { getHealth } from '../services/health.service';

import type { HealthResponse } from '@s3t/shared';

type HealthState =
  | { status: 'loading' }
  | { status: 'success'; data: HealthResponse }
  | { status: 'error'; message: string };

export function useHealth(): HealthState {
  const [state, setState] = useState<HealthState>({
    status: 'loading',
  });

  useEffect(() => {
    const controller = new AbortController();

    void getHealth(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setState({
            status: 'success',
            data,
          });
        }
      })
      .catch(() => {
        if (controller.signal.aborted) {
          return;
        }

        setState({
          status: 'error',
          message: 'Unable to connect to the API.',
        });
      });

    return () => {
      controller.abort();
    };
  }, []);

  return state;
}
