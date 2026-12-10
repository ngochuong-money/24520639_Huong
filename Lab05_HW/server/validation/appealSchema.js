import { z } from 'zod';

export function sanitizeAppealText(value) {
  return [...value.normalize('NFC')].filter(character => {
    const code = character.codePointAt(0);
    return !(code < 9 || code === 11 || code === 12 || (code >= 14 && code <= 31)
      || code === 127 || (code >= 0x202a && code <= 0x202e) || (code >= 0x2066 && code <= 0x2069));
  }).join('').trim();
}
export const appealSchema = z.object({
  reelId: z.string().regex(/^[a-fA-F0-9]{24}$/).transform(value => value.toLowerCase()),
  verifiedData: z.string().max(4000).transform(sanitizeAppealText).pipe(z.string().min(20).max(2000)),
}).strict();
export const idempotencyKeySchema = z.string().uuid();
