import { describe, expect, it } from 'vitest';

import { chatTopicMetadataUpdateSchema } from './topic';

describe('chatTopicMetadataUpdateSchema', () => {
  it('parses a scheduled heterogeneous continuation patch', () => {
    const metadata = {
      scheduledRun: {
        createdAt: '2026-07-12T00:00:00.000Z',
        failedAssistantMessageId: 'assistant-1',
        kind: 'resume_after_rate_limit',
        rateLimit: { rateLimitType: 'seven_day', resetsAt: 1_800_000_000 },
        resume: { sessionId: 'session-1', workingDirectory: '/repo' },
        runAt: '2027-01-15T22:40:00.000Z',
        source: 'heterogeneous_agent',
        updatedAt: '2026-07-12T00:00:00.000Z',
        userMessageId: 'user-1',
      },
    };

    expect(chatTopicMetadataUpdateSchema.parse(metadata)).toEqual(metadata);
    expect(chatTopicMetadataUpdateSchema.parse({ scheduledRun: null })).toEqual({
      scheduledRun: null,
    });
  });

  it('parses a delayed-start patch', () => {
    const metadata = {
      scheduledRun: {
        createdAt: '2026-07-12T00:00:00.000Z',
        kind: 'delayed_start',
        runAt: '2026-07-12T03:00:00.000Z',
        updatedAt: '2026-07-12T00:00:00.000Z',
        userMessageId: 'user-1',
      },
    };

    expect(chatTopicMetadataUpdateSchema.parse(metadata)).toEqual(metadata);
  });

  it('rejects a delayed start with no user message — the persisted turn IS the prompt', () => {
    const result = chatTopicMetadataUpdateSchema.safeParse({
      scheduledRun: {
        createdAt: '2026-07-12T00:00:00.000Z',
        kind: 'delayed_start',
        runAt: '2026-07-12T03:00:00.000Z',
        updatedAt: '2026-07-12T00:00:00.000Z',
      },
    });

    expect(result.success).toBe(false);
  });

  it('rejects a scheduled run with no runAt — an absent due gate must not read as "due now"', () => {
    const result = chatTopicMetadataUpdateSchema.safeParse({
      scheduledRun: {
        createdAt: '2026-07-12T00:00:00.000Z',
        kind: 'delayed_start',
        updatedAt: '2026-07-12T00:00:00.000Z',
        userMessageId: 'user-1',
      },
    });

    expect(result.success).toBe(false);
  });

  it('keeps the onboarding feedback comment limit at the shared contract boundary', () => {
    const result = chatTopicMetadataUpdateSchema.safeParse({
      onboardingFeedback: {
        comment: 'x'.repeat(501),
        rating: 'good',
        submittedAt: '2026-07-12T00:00:00.000Z',
      },
    });

    expect(result.success).toBe(false);
  });
});
