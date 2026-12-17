import {
  useCallback,
  useEffect,
  useState,
} from 'react';

import { getHealth } from '../services/health.service';

import type {
  HealthResponse,
} from '@s3t/shared';

type HealthState =
  | { status: 'loading' }
  | {
      status: 'success';
      data: HealthResponse;
    }
  | {
      status: 'error';
      message: string;
    };

interface HealthResult {
  state: HealthState;
  retry: () => void;
}

export function useHealth(): HealthResult {
  const [state, setState] =
    useState<HealthState>({
      status: 'loading',
    });

  const [requestVersion, setRequestVersion] =
    useState(0);

  const retry = useCallback(() => {
    setState({
      status: 'loading',
    });

    setRequestVersion(
      (previous) => previous + 1,
    );
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    void getHealth(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) {
          return;
        }

        setState({
          status: 'success',
          data,
        });
      })
      .catch((error: unknown) => {
        if (
          controller.signal.aborted ||
          (
            error instanceof Error &&
            error.name === 'AbortError'
          )
        ) {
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
  }, [requestVersion]);

  return {
    state,
    retry,
  };
}
