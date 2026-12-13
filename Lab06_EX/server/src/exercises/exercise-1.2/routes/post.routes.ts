import { Router } from "express";

import {
  requireAuth,
  getAuthenticatedUser,
} from "../middleware/requireAuth.js";

import {
  createPostSchema,
} from "../schemas/post.schema.js";

import { Post } from "../models/Post.js";

import {
  MediaUpload,
} from "../../exercise-1.1/models/MediaUpload.js";

import {
  getR2Config,
} from "../../exercise-1.1/config/r2.config.js";

import {
  createPublicMediaUrl,
  isOwnedObject,
} from "../../exercise-1.1/utils/storage.utils.js";

import {
  MediaStorageError,
} from "../../exercise-1.1/services/storage.service.js";

import {
  getPusherServer,
} from "../config/pusher.config.js";

const router = Router();

router.get(
  "/posts",
  async (_req, res) => {
    const posts = await Post.find()
      .sort({
        createdAt: -1,
        _id: -1,
      })
      .limit(100)
      .lean();

    res.status(200).json(posts);
  }
);

router.post(
  "/posts",
  requireAuth,
  async (req, res) => {
    const user = getAuthenticatedUser(res);

    const input =
      createPostSchema.parse(req.body);

    let mediaUrl: string | null = null;

    if (input.uploadId) {
      const upload =
        await MediaUpload.findOne({
          uploadId: input.uploadId,
          authorUid: user.uid,
          status: "completed",
        });

      if (
        !upload ||
        !isOwnedObject(
          upload.objectKey,
          user.uid
        )
      ) {
        throw new MediaStorageError(
          "Completed media upload not found.",
          404
        );
      }

      const config = getR2Config();

      mediaUrl = createPublicMediaUrl(
        config.R2_PUBLIC_BASE_URL,
        upload.objectKey
      );
    }

    const authorName = (typeof user.name === "string" && user.name.trim()
      ? user.name.trim() : "Community Member").slice(0, 200);

    const post = await Post.create({
      authorUid: user.uid,
      authorName,
      caption: input.caption,
      mediaUrl,
      verified: false,

      ...(input.uploadId
        ? {
            mediaUploadId: input.uploadId,
          }
        : {}),
    });

    const payload = {
      _id: post._id.toString(),
      authorUid: post.authorUid,
      authorName: post.authorName,
      caption: post.caption,
      mediaUrl: post.mediaUrl,
      verified: post.verified,
      createdAt: post.createdAt.toISOString(),
    };

    try {
      await getPusherServer().trigger(
        "lab6-evidence-feed",
        "post-created",
        payload
      );
    } catch {
      console.error(
        "Post saved, but realtime delivery failed."
      );
    }

    res.status(201).json(payload);
  }
);

export default router;
