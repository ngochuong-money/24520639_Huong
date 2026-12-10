import AppealDraft from
  '../models/AppealDraft.js';

import EvidenceReel from
  '../models/EvidenceReel.js';

function serviceError(status, code, message) {
  return Object.assign(
    new Error(message),
    { status, code }
  );
}

function resolveExisting(existing, input) {
  if (
    existing.reelId.toString() !==
      input.reelId ||
    existing.verifiedData !==
      input.verifiedData
  ) {
    throw serviceError(
      409,
      'IDEMPOTENCY_CONFLICT',
      'Operation key was reused with different content.'
    );
  }

  return {
    created: false,
    draft: existing,
  };
}

export async function createAppealDraft(input) {
  const {
    reelId,
    authorId,
    verifiedData,
    idempotencyKey,
  } = input;

  const filter = {
    authorId,
    idempotencyKey,
  };

  const existing =
    await AppealDraft.findOne(filter).exec();

  if (existing) {
    return resolveExisting(
      existing,
      input
    );
  }

  const evidence =
    await EvidenceReel.exists({
      _id: reelId,
    }).exec();

  if (!evidence) {
    throw serviceError(
      404,
      'EVIDENCE_NOT_FOUND',
      'Evidence record not found.'
    );
  }

  try {
    const draft = await AppealDraft.create({
      reelId,
      authorId,
      verifiedData,
      idempotencyKey,
      status: 'DRAFT',
    });

    return {
      created: true,
      draft,
    };
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }

    const duplicate =
      await AppealDraft.findOne(filter).exec();

    if (!duplicate) {
      throw error;
    }

    return resolveExisting(
      duplicate,
      input
    );
  }
}
