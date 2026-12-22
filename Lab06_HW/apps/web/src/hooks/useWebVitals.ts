import {
  onCLS,
  onINP,
  onLCP,
  type Metric,
} from "web-vitals";

let initialized = false;

function reportMetric(metric: Metric) {
  const result = {
    name: metric.name,
    value: metric.value,
    rating: metric.rating,
    id: metric.id,
  };

  window.dispatchEvent(
    new CustomEvent(
      "s3t:web-vital",
      {
        detail: result,
      },
    ),
  );

  if (import.meta.env.DEV) {
    console.info(
      "[Web Vitals]",
      result,
    );
  }
}

export function initializeWebVitals() {
  if (initialized) return;

  initialized = true;

  onLCP(reportMetric, {
    reportAllChanges: true,
  });

  onINP(reportMetric, {
    reportAllChanges: true,
  });

  onCLS(reportMetric, {
    reportAllChanges: true,
  });
}
