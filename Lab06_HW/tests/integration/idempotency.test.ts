import { randomUUID } from "node:crypto";
import mongoose, { Schema, model } from "mongoose";
import { z } from "zod";

import {
  beforeAll,
  afterAll,
  describe,
  expect,
  it,
} from "vitest";

import {
  executeIdempotent,
} from "../../apps/api/src/services/idempotency.service.js";

import {
  IdempotencyRecord,
} from "../../apps/api/src/models/idempotency.model.js";

const dbName =
  `s3t_idempotency_test_${randomUUID()}`;

const Counter = model(
  "IdempotencyTestCounter",

  new Schema({
    value: {
      type: Number,
      default: 0,
    },
  }),
);

beforeAll(async () => {
  const uri = process.env.TEST_MONGODB_URI;

  if (!uri) {
    throw new Error(
      "TEST_MONGODB_URI is required",
    );
  }

  await mongoose.connect(uri, { dbName });

  await IdempotencyRecord.init();
  await Counter.init();
});

afterAll(async () => {
  if (mongoose.connection.name === dbName) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});

describe("Exactly-once intended mutation", () => {
  it("applies concurrent requests only once", async () => {
    const counter = await Counter.create({
      value: 0,
    });

    const clientRequestId = randomUUID();

    const results = await Promise.all(
      Array.from({ length: 20 }, () =>
        executeIdempotent({
          userId: "test-user",

          clientRequestId,

          operation: "TEST_INCREMENT",

          payload: {
            counterId: String(counter._id),
          },

          schema: z.object({
            value: z.number(),
          }),

          execute: async session => {
            const updated =
              await Counter.findByIdAndUpdate(
                counter._id,

                {
                  $inc: { value: 1 },
                },

                {
                  new: true,
                  session,
                },
              ).orFail();

            return {
              value: updated.value,
            };
          },
        }),
      ),
    );

    const final = await Counter.findById(
      counter._id,
    ).orFail();

    expect(final.value).toBe(1);

    expect(
      results.every(
        result => result.value === 1,
      ),
    ).toBe(true);

    expect(
      await IdempotencyRecord.countDocuments({
        userId: "test-user",
        clientRequestId,
      }),
    ).toBe(1);
  });
});

it('rejects request ID reuse with different payload', async () => {
  const clientRequestId = randomUUID();
  const options = {
    userId: 'conflict-user', clientRequestId, operation: 'TEST',
    payload: { value: 1 }, schema: z.object({ value: z.number() }),
    execute: async () => ({ value: 1 }),
  };
  await executeIdempotent(options);
  await expect(executeIdempotent({ ...options, payload: { value: 2 } })).rejects.toMatchObject({ status: 409 });
});

it('rolls back the mutation and request record when execution fails', async () => {
  const counter = await Counter.create({ value: 0 });
  const clientRequestId = randomUUID();
  await expect(executeIdempotent({
    userId: 'rollback-user', clientRequestId, operation: 'TEST_INCREMENT',
    payload: {}, schema: z.object({ value: z.number() }),
    execute: async session => {
      await Counter.updateOne({ _id: counter._id }, { $inc: { value: 1 } }, { session });
      throw new Error('Controlled transaction rollback fixture');
    },
  })).rejects.toThrow('Controlled transaction rollback fixture');
  expect((await Counter.findById(counter._id).orFail()).value).toBe(0);
  expect(await IdempotencyRecord.countDocuments({ userId: 'rollback-user', clientRequestId })).toBe(0);
});
