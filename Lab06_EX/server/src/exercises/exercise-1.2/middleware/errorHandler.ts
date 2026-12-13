import type {
  ErrorRequestHandler,
} from "express";

import { ZodError } from "zod";
import multer from "multer";

import {
  MediaStorageError,
} from "../../exercise-1.1/services/storage.service.js";

export const errorHandler: ErrorRequestHandler =
  (error, _req, res, next) => {
    if (res.headersSent) {
      next(error);
      return;
    }

    if (error instanceof ZodError) {
      res.status(400).json({
        error: "Validation failed.",

        details: error.issues.map(
          (issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })
        ),
      });

      return;
    }

    if (error instanceof multer.MulterError) {
      res.status(400).json({
        error:
          error.code === "LIMIT_FILE_SIZE"
            ? "File must not exceed 5 MB."
            : "Invalid multipart upload.",
      });

      return;
    }

    if (error instanceof MediaStorageError) {
      res.status(error.statusCode).json({
        error: error.message,
      });

      return;
    }

    if (
      typeof error === "object" &&
      error !== null
    ) {
      if (
        "code" in error &&
        error.code === 11000
      ) {
        res.status(409).json({
          error: "Duplicate resource.",
        });

        return;
      }

      if (
        "name" in error &&
        (
          error.name === "NotFound" ||
          error.name === "NoSuchKey"
        )
      ) {
        res.status(404).json({
          error: "Media object not found.",
        });

        return;
      }

      if (
        "status" in error &&
        (
          error.status === 400 ||
          error.status === 413
        )
      ) {
        res.status(400).json({
          error: "Invalid request body.",
        });

        return;
      }
    }

    console.error(
      "Unhandled server error:",
      error instanceof Error
        ? error.name
        : "UnknownError"
    );

    res.status(500).json({
      error: "Internal server error.",
    });
  };
