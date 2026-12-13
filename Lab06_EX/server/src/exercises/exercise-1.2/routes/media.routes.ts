import { Router } from "express";

import {
  rateLimit,
} from "express-rate-limit";

import {
  requireAuth,
  getAuthenticatedUser,
} from "../middleware/requireAuth.js";

import {
  avatarUpload,
} from "../middleware/avatarUpload.js";

import {
  createSignedUpload,
  completeMediaUpload,
  MediaStorageError,
} from "../../exercise-1.1/services/storage.service.js";

import {
  uploadAvatar,
} from "../services/avatar.service.js";

const router = Router();

const mediaLimiter = rateLimit({
  windowMs: 60_000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,

  message: {
    error: "Too many media requests.",
  },
});

router.use(
  "/media",
  mediaLimiter,
  requireAuth
);

router.post(
  "/media/sign",
  async (req, res) => {
    const user = getAuthenticatedUser(res);

    const result = await createSignedUpload(
      user.uid,
      req.body
    );

    res.status(200).json(result);
  }
);

router.post(
  "/media/complete",
  async (req, res) => {
    const user = getAuthenticatedUser(res);

    const result = await completeMediaUpload(
      user.uid,
      req.body
    );

    res.status(200).json(result);
  }
);

router.post(
  "/media/avatar",
  avatarUpload,
  async (req, res) => {
    const user = getAuthenticatedUser(res);

    if (!req.file) {
      throw new MediaStorageError(
        "Avatar image is required.",
        400
      );
    }

    const result = await uploadAvatar(
      user.uid,
      req.file
    );

    res.status(201).json(result);
  }
);

export default router;
