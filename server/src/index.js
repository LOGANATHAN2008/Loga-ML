import http from 'http';
import app from './app.js';
import { env } from './config/env.js';
import { reconcileScheduledFestivals } from './services/festivalService.js';
import { ensureLatestPricingCatalog } from './services/publicService.js';

const server = http.createServer(app);

server.listen(env.port, () => {
  console.log(`[server] Loga ML API listening on http://localhost:${env.port}`);
  ensureLatestPricingCatalog();
  reconcileScheduledFestivals({ force: true });
  setInterval(() => {
    reconcileScheduledFestivals();
  }, 60 * 1000);
});
