import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";

import {
  Petition,
  initializePetition,
} from "../../apps/api/src/models/petition.model.js";

import {
  getPetition,
  signPetition,
} from "../../apps/api/src/services/petition.service.js";

const dbName = `s3t_petition_test_${randomUUID()}`;

beforeAll(async () => {
  const uri = process.env.TEST_MONGODB_URI;

  if (!uri) {
    throw new Error("TEST_MONGODB_URI is required");
  }

  await mongoose.connect(uri, { dbName });
  await Petition.init();
});

beforeEach(async () => {
  await Petition.deleteMany({});
  await initializePetition();
});

afterAll(async () => {
  if (mongoose.connection.name === dbName) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});

describe("Atomic community petition", () => {
  it("counts concurrent signatures from different users", async () => {
    const users = Array.from(
      { length: 30 },
      () => randomUUID(),
    );

    await Promise.all(users.map((id) => signPetition(id)));

    const result = await getPetition();

    expect(result.count).toBe(30);
  });

  it("prevents duplicate concurrent signatures", async () => {
    const userId = randomUUID();

    await Promise.all(
      Array.from({ length: 20 }, () => signPetition(userId)),
    );

    const result = await getPetition(userId);

    expect(result.count).toBe(1);
    expect(result.signed).toBe(true);
  });

  it("keeps public petition data anonymous", async () => {
    await signPetition(randomUUID());

    expect(await getPetition()).toEqual({
      count: 1,
      signed: false,
    });
  });
});
