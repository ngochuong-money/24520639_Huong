import type {
  ErrorRequestHandler,
} from 'express';
import { z } from 'zod';
import { IdempotencyConflictError } from '../services/idempotency.service.js';

const bodyErrorSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('entity.parse.failed'), status: z.literal(400) }),
  z.object({ type: z.literal('entity.too.large'), status: z.literal(413) }),
]);

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _request,
  response,
  next,
): void => {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (error instanceof IdempotencyConflictError) {
    response.status(409).json({ success: false, error: { code: 'IDEMPOTENCY_CONFLICT', message: error.message } });
    return;
  }

  const bodyError = bodyErrorSchema.safeParse(error);
  if (bodyError.success) {
    const tooLarge = bodyError.data.status === 413;
    response.status(bodyError.data.status).json({
      success: false,
      error: {
        code: tooLarge ? 'PAYLOAD_TOO_LARGE' : 'INVALID_JSON',
        message: tooLarge ? 'Request body exceeds the allowed size' : 'Request body must be valid JSON',
      },
    });
    return;
  }

  console.error('Unhandled API request error');

  response.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred',
    },
  });
};
