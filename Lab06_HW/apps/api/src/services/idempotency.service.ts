import { createHash } from "node:crypto";
import mongoose, {
  type ClientSession,
} from "mongoose";

import { z } from "zod";

import {
  IdempotencyRecord,
} from "../models/idempotency.model.js";

export class IdempotencyConflictError extends Error {
  readonly status = 409;

  constructor() {
    super(
      "Request ID was already used with different data",
    );
  }
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }

  if (
    value !== null &&
    typeof value === "object"
  ) {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, item]) => [
          key,
          canonicalize(item),
        ]),
    );
  }

  return value;
}

export function hashRequest(payload: unknown) {
  return createHash("sha256")
    .update(JSON.stringify(canonicalize(payload)))
    .digest("hex");
}

interface MutationOptions<T> {
  userId: string;
  clientRequestId: string;
  operation: string;
  payload: unknown;
  schema: z.ZodType<T>;

  execute: (
    session: ClientSession,
  ) => Promise<T>;
}

export async function executeIdempotent<T>(
  options: MutationOptions<T>,
): Promise<T> {
  const filter = {
    userId: options.userId,
    clientRequestId: options.clientRequestId,
  };

  const requestHash = hashRequest(
    options.payload,
  );

  async function findExisting() {
    const record = await IdempotencyRecord
      .findOne(filter)
      .lean();

    if (!record) return null;

    if (
      record.operation !== options.operation ||
      record.requestHash !== requestHash
    ) {
      throw new IdempotencyConflictError();
    }

    return {
      response: options.schema.parse(
        record.response,
      ),
    };
  }

  const existing = await findExisting();

  if (existing) {
    return existing.response;
  }

  const session = await mongoose.startSession();

  try {
    return await session.withTransaction(
      async () => {
        const record = await IdempotencyRecord
          .findOne(filter)
          .session(session)
          .lean();

        if (record) {
          if (
            record.operation !== options.operation ||
            record.requestHash !== requestHash
          ) {
            throw new IdempotencyConflictError();
          }

          return options.schema.parse(
            record.response,
          );
        }

        const response = options.schema.parse(
          await options.execute(session),
        );

        await IdempotencyRecord.create(
          [
            {
              ...filter,
              operation: options.operation,
              requestHash,
              response,
            },
          ],
          { session },
        );

        return response;
      },
    );
  } catch (error) {
    const duplicate = z.object({
      code: z.literal(11000),
    }).safeParse(error);

    if (duplicate.success) {
      const record = await findExisting();

      if (record) {
        return record.response;
      }
    }

    throw error;
  } finally {
    await session.endSession();
  }
}
