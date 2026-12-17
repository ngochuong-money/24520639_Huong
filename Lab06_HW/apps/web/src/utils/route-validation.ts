import { z } from 'zod';

export const dossierIdSchema = z
  .string()
  .regex(
    /^[a-fA-F0-9]{24}$/,
    'Invalid dossier identifier',
  );
