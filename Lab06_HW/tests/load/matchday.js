/* global __ENV */
import http from "k6/http";

import {
  check,
  sleep,
} from "k6";

const BASE_URL =
  __ENV.BASE_URL ||
  "http://127.0.0.1:3000";

const local = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE_URL);
const authorizedStaging = __ENV.ALLOW_STAGING_LOAD === "true" &&
  BASE_URL === __ENV.AUTHORIZED_STAGING_ORIGIN && /^https:\/\/[a-zA-Z0-9.-]+(:\d+)?$/.test(BASE_URL);
if (!local && !authorizedStaging) throw new Error("Load tests require authorized staging");

export const options = {
  stages: [
    {
      duration: "30s",
      target: 5,
    },
    {
      duration: "1m",
      target: 10,
    },
    {
      duration: "1m",
      target: 20,
    },
    {
      duration: "30s",
      target: 0,
    },
  ],

  thresholds: {
    http_req_failed: ["rate<0.01"],

    http_req_duration: ["p(95)<1000"],

    checks: ["rate>0.99"],
  },
};

export default function () {
  const responses = http.batch([
    [
      "GET",
      `${BASE_URL}/api/v2/football/dashboard`,
    ],
    [
      "GET",
      `${BASE_URL}/api/v2/posts`,
    ],
    [
      "GET",
      `${BASE_URL}/api/v2/petition`,
    ],
  ]);

  for (const response of responses) {
    check(response, {
      "status is 200": r =>
        r.status === 200,

      "response is JSON": r =>
        String(
          r.headers["Content-Type"]
        ).includes("application/json"),
    });
  }

  sleep(15);
}
