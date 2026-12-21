import {
  openDB,
  type DBSchema,
} from "idb";

import {
  queueItemSchema,
  type QueueItem,
} from "./offline.types";

interface OfflineDatabase extends DBSchema {
  mutations: {
    key: string;
    value: QueueItem;

    indexes: {
      "by-owner": string;
    };
  };
}

let database:
  | ReturnType<typeof openDB<OfflineDatabase>>
  | undefined;

function getDatabase() {
  database ??= openDB<OfflineDatabase>(
    "s3t-pulse-offline",
    1,
    {
      upgrade(db) {
        const store = db.createObjectStore(
          "mutations",
          {
            keyPath: "clientRequestId",
          },
        );

        store.createIndex(
          "by-owner",
          "ownerId",
        );
      },
    },
  );

  return database;
}

export async function saveMutation(
  item: QueueItem,
) {
  const validated = queueItemSchema.parse(item);

  if (
    validated.clientRequestId !==
    validated.payload.clientRequestId
  ) {
    throw new Error("Request ID mismatch");
  }

  const db = await getDatabase();

  const tx = db.transaction('mutations', 'readwrite');
  const existing = await tx.store.get(validated.clientRequestId);
  if (existing && existing.ownerId !== validated.ownerId) {
    await tx.done;
    throw new Error('Request ID belongs to another account');
  }
  await tx.store.put(validated);
  await tx.done;
}

export async function getMutations(
  ownerId: string,
) {
  const db = await getDatabase();

  const records = await db.getAllFromIndex(
    "mutations",
    "by-owner",
    ownerId,
  );

  return records
    .map(item => queueItemSchema.parse(item))
    .sort(
      (a, b) =>
        a.createdAt - b.createdAt ||
        a.clientRequestId.localeCompare(
          b.clientRequestId,
        ),
    );
}

export async function removeMutation(
  ownerId: string,
  requestId: string,
) {
  const db = await getDatabase();

  const tx = db.transaction(
    "mutations",
    "readwrite",
  );

  const item = await tx.store.get(requestId);

  if (item?.ownerId === ownerId) {
    await tx.store.delete(requestId);
  }

  await tx.done;
}

export async function changeFailedMutation(ownerId: string, requestId: string, retry: boolean) {
  const db = await getDatabase();
  const tx = db.transaction('mutations', 'readwrite');
  const current = await tx.store.get(requestId);
  if (current?.ownerId === ownerId && current.status === 'FAILED') {
    if (retry) await tx.store.put({ ...current, status: 'PENDING', error: undefined });
    else await tx.store.delete(requestId);
  }
  await tx.done;
}
