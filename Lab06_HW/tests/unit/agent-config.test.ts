import { describe, expect, it } from 'vitest';

import {
  agentConfig,
} from '../../packages/mcp-audit/src/config/agent.config.js';

describe('Agent foundation configuration', () => {
  it('defines the homework step limit', () => {
    expect(agentConfig.maxSteps).toBe(15);
  });

  it('requires mutation approval', () => {
    expect(
      agentConfig.requireMutationApproval,
    ).toBe(true);
  });

  it('disallows unrestricted filesystem access', () => {
    expect(
      agentConfig.allowUnrestrictedFilesystemAccess,
    ).toBe(false);
  });

  it('disallows production mutations', () => {
    expect(
      agentConfig.allowProductionMutations,
    ).toBe(false);
  });
});
