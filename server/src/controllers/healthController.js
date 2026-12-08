import { getSystemHealth } from '../services/healthService.js';
import { asyncHandler } from '../utils/errors.js';

export const getHealth = asyncHandler(async (_req, res) => {
  const health = await getSystemHealth();
  res.status(health.ok ? 200 : 503).json(health);
});
