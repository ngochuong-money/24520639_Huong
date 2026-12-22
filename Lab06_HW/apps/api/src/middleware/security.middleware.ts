import helmet from "helmet";
import cors from "cors";

import type {
  Express,
  RequestHandler,
} from "express";

interface SecurityOptions {
  production: boolean;
  allowedOrigins: string[];
  trustProxyHops: number;
  hstsPreload: boolean;
}

export function configureSecurity(
  app: Express,
  options: SecurityOptions,
) {
  if (!Number.isInteger(options.trustProxyHops) || options.trustProxyHops < 0 || options.trustProxyHops > 3 || options.allowedOrigins.length === 0) throw new Error("Invalid security configuration");
  const origins = new Set(
    options.allowedOrigins.map(value => {
      const url = new URL(value);

      if (
        options.production &&
        url.protocol !== "https:"
      ) {
        throw new Error(
          "Production origins must use HTTPS",
        );
      }

      if (!["http:", "https:"].includes(url.protocol) || value !== url.origin) {
        throw new Error("Invalid CORS origin");
      }

      return url.origin;
    }),
  );

  app.disable("x-powered-by");

  app.set(
    "trust proxy",
    options.trustProxyHops,
  );

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,

        directives: {
          defaultSrc: ["'none'"],
          scriptSrc: ["'none'"],
          styleSrc: ["'none'"],
          imgSrc: ["'none'"],
          objectSrc: ["'none'"],
          baseUri: ["'none'"],
          frameAncestors: ["'none'"],
          formAction: ["'none'"],
        },
      },

      strictTransportSecurity:
        options.production
          ? {
              maxAge: 31536000,
              includeSubDomains: true,
              preload: options.hstsPreload,
            }
          : false,

      noSniff: true,

      referrerPolicy: {
        policy: "no-referrer",
      },
    }),
  );

  const requireHttps: RequestHandler = (
    req,
    res,
    next,
  ) => {
    if (
      options.production &&
      !req.secure
    ) {
      res.status(400).json({
        success: false,

        error: {
          code: "HTTPS_REQUIRED",
          message: "HTTPS is required",
        },
      });

      return;
    }

    next();
  };

  app.use(requireHttps);

  app.use((req, res, next) => {
    const origin = req.headers.origin;

    if (origin && !origins.has(origin)) {
      res.status(403).json({
        success: false,

        error: {
          code: "FORBIDDEN_ORIGIN",
          message: "Origin is not allowed",
        },
      });

      return;
    }

    next();
  });

  app.use(
    cors({
      origin(origin, callback) {
        callback(
          null,
          Boolean(origin && origins.has(origin)),
        );
      },

      methods: [
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS",
      ],

      allowedHeaders: [
        "Content-Type",
        "Authorization",
        "Idempotency-Key",
      ],

      credentials: false,

      maxAge: 600,

      optionsSuccessStatus: 204,
    }),
  );
}
