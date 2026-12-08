import { useEffect, useState } from 'react';

const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api/v2';

export default function App() {
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    const controller = new AbortController();

    async function checkHealth() {
      try {
        const response = await fetch(`${API_URL}/health`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error('Health check failed');
        }

        const result = await response.json();

        setStatus(
          result.success && result.data?.status === 'ok'
            ? 'connected'
            : 'disconnected'
        );
      } catch (error) {
        if (error.name !== 'AbortError') {
          setStatus('disconnected');
        }
      }
    }

    checkHealth();

    return () => controller.abort();
  }, []);

  const messages = {
    checking: 'Checking backend connection...',
    connected: 'Backend connected successfully',
    disconnected: 'Backend connection unavailable',
  };

  return (
    <main className="setup-page">
      <section
        className="setup-card"
        aria-labelledby="setup-title"
      >
        <p className="eyebrow">UIT · S3T · LAB 5</p>

        <h1 id="setup-title">
          Evidence &amp; Community Platform
        </h1>

        <p className="description">
          Integrated Telemetry Reels, Agentic WebMCP
          and Real-Time Chat.
        </p>

        <div className="status" role="status">
          <span
            className={`status-dot ${status}`}
            aria-hidden="true"
          />
          {messages[status]}
        </div>

        <ul className="stack" aria-label="Technology stack">
          <li>React 19</li>
          <li>Express 5</li>
          <li>Mongoose 8</li>
          <li>MongoDB</li>
        </ul>

        <p className="footer">
          Project Setup · Homework 1–3
        </p>
      </section>
    </main>
  );
}
