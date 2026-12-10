import {
  describe,
  it,
  expect,
  vi,
} from 'vitest';

import {
  registerEvidenceTools,
} from '../webmcp/registerEvidenceTools.js';

describe('WebMCP evidence registry', () => {
  it('registers exactly two readonly tools', async () => {
    const context = {
      registerTool: vi.fn(),
      unregisterTool: vi.fn(),
    };

    const registry =
      registerEvidenceTools(context);

    await registry.ready;

    expect(
      context.registerTool
    ).toHaveBeenCalledTimes(2);

    const tools =
      context.registerTool.mock.calls.map(
        ([tool]) => tool
      );

    expect(
      tools.map((tool) => tool.name)
    ).toEqual([
      'queryEvidenceTelemetry',
      'compareBanTimeline',
    ]);

    for (const tool of tools) {
      expect(
        tool.annotations.readOnlyHint
      ).toBe(true);

      expect(
        tool.inputSchema.additionalProperties
      ).toBe(false);
    }

    registry.dispose();
  });

  it('cleans up legacy tool registrations', async () => {
    const context = {
      registerTool: vi.fn(),
      unregisterTool: vi.fn(),
    };

    const registry =
      registerEvidenceTools(context);

    await registry.ready;

    registry.dispose();

    expect(
      context.unregisterTool
    ).toHaveBeenCalledTimes(2);
  });

  it('aborts modern registrations on cleanup', async () => {
    const context = {
      registerTool: vi.fn(),
    };

    const registry =
      registerEvidenceTools(context);

    await registry.ready;

    const signals =
      context.registerTool.mock.calls.map(
        ([, options]) => options.signal
      );

    registry.dispose();

    expect(
      signals.every(
        (signal) => signal.aborted
      )
    ).toBe(true);
  });

  it('supports browsers without WebMCP', async () => {
    const registry =
      registerEvidenceTools(null);

    expect(registry.supported).toBe(false);

    expect(
      await registry.ready
    ).toBe(false);

    expect(
      () => registry.dispose()
    ).not.toThrow();
  });

  it('cleans up after partial registration failure', async () => {
    const context = {
      registerTool: vi.fn()
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(
          new Error('Registration failed')
        ),

      unregisterTool: vi.fn(),
    };

    const registry =
      registerEvidenceTools(context);

    await expect(
      registry.ready
    ).rejects.toThrow();

    expect(
      context.unregisterTool
    ).toHaveBeenCalledWith(
      'queryEvidenceTelemetry'
    );
  });

  it('rejects malformed agent input', async () => {
    const context = {
      registerTool: vi.fn(),
    };

    const registry =
      registerEvidenceTools(context);

    await registry.ready;

    const [tool] =
      context.registerTool.mock.calls[0];

    const result = await tool.execute({
      reelId: 'invalid',
    });

    expect(result.success).toBe(false);

    registry.dispose();
  });

  it('cancels pending registration on disposal', async () => {
    let resolveRegistration;

    const context = {
      registerTool: vi.fn(
        () => new Promise((resolve) => {
          resolveRegistration = resolve;
        })
      ),
    };

    const registry =
      registerEvidenceTools(context);

    registry.dispose();

    resolveRegistration();

    expect(
      await registry.ready
    ).toBe(false);

    expect(
      context.registerTool
    ).toHaveBeenCalledTimes(1);
  });
});

it('serializes delayed legacy cleanup before StrictMode re-registration', async () => {
  let finish;
  const names = new Set();
  const context = {
    registerTool: vi.fn(tool => {
      if (names.has(tool.name)) throw new Error('Duplicate');
      names.add(tool.name);
      if (!finish) return new Promise(resolve => { finish = resolve; });
    }),
    unregisterTool: vi.fn(name => names.delete(name)),
  };
  const first = registerEvidenceTools(context);
  first.dispose();
  const second = registerEvidenceTools(context);
  expect(context.registerTool).toHaveBeenCalledTimes(1);
  finish();
  expect(await first.ready).toBe(false);
  expect(await second.ready).toBe(true);
  expect([...names]).toEqual(['queryEvidenceTelemetry', 'compareBanTimeline']);
  second.dispose();
  expect(names.size).toBe(0);
});
it('shares an active registry and releases only after its last owner', async () => {
  const context = { registerTool: vi.fn(), unregisterTool: vi.fn() };
  const first = registerEvidenceTools(context), second = registerEvidenceTools(context);
  await second.ready;
  expect(context.registerTool).toHaveBeenCalledTimes(2);
  first.dispose();
  expect(context.unregisterTool).not.toHaveBeenCalled();
  second.dispose(); second.dispose();
  expect(context.unregisterTool).toHaveBeenCalledTimes(2);
});
it('cancels an executing tool on disposal and handles agent cancellation', async () => {
  const context = { registerTool: vi.fn() };
  const registry = registerEvidenceTools(context); await registry.ready;
  const tool = context.registerTool.mock.calls[0][0];
  const fetchMock = vi.fn((url, { signal }) => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(new DOMException('Cancelled', 'AbortError')), { once: true });
  }));
  vi.stubGlobal('fetch', fetchMock);
  try {
    const pending = tool.execute({ reelId: '507f1f77bcf86cd799439011' });
    registry.dispose();
    expect((await pending).error.code).toBe('CANCELLED');
    const controller = new AbortController(); controller.abort();
    expect((await tool.execute({ reelId: '507f1f77bcf86cd799439011' }, { signal: controller.signal })).error.code).toBe('CANCELLED');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  } finally { vi.unstubAllGlobals(); }
});

it('registers all three tools under one lifecycle when consent UI is available', async () => {
  const context = { registerTool: vi.fn(), unregisterTool: vi.fn() };
  const registry = registerEvidenceTools(context, { requestConsent: vi.fn() });
  await registry.ready;
  const tools = context.registerTool.mock.calls.map(([tool]) => tool);
  expect(tools.map(tool => tool.name)).toEqual(['queryEvidenceTelemetry', 'compareBanTimeline', 'draftCommunityAppeal']);
  expect(tools.map(tool => tool.annotations.readOnlyHint)).toEqual([true, true, false]);
  expect((await tools[2].execute({}, {})).error.code).toBe('CONSENT_UNAVAILABLE');
  registry.dispose(); expect(context.unregisterTool).toHaveBeenCalledTimes(3);
});
