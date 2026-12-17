import { Router } from 'express';

import {
  healthResponseSchema,
} from '@s3t/shared';

export const healthRouter = Router();

healthRouter.get('/', (_request, response) => {
  const payload = healthResponseSchema.parse({
    status: 'ok',
    service: 's3t-pulse-api',
    timestamp: new Date().toISOString(),
  });

  response.status(200).json(payload);
});
