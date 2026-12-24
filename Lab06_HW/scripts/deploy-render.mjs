import { setTimeout } from 'node:timers/promises';

const sha = process.env.EXPECTED_SHA;
const token = process.env.RENDER_API_KEY;
const serviceId = process.env.RENDER_SERVICE_ID;
const apiOrigin = new URL(process.env.PRODUCTION_API_URL || 'https://invalid.invalid');
if (!sha || !/^[a-f0-9]{40}$/.test(sha) || !token || !serviceId || !/^srv-[a-z0-9-]+$/i.test(serviceId) ||
    apiOrigin.protocol !== 'https:' || apiOrigin.username || apiOrigin.password || apiOrigin.pathname !== '/') {
  throw new Error('Invalid exact-release deployment configuration');
}
const base = 'https://api.render.com/v1/services/' + serviceId + '/deploys';
const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', Accept: 'application/json' };
async function request(url, options = {}) {
  const response = await fetch(url, { ...options, headers, redirect: 'error', signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error('Render deployment API failed with status ' + response.status);
  return response.json();
}
const deployment = await request(base, { method: 'POST', body: JSON.stringify({ commitId: sha }) });
if (typeof deployment.id !== 'string' || !/^dep-[a-z0-9-]+$/i.test(deployment.id)) throw new Error('Invalid deployment response');
for (let attempt = 0; attempt < 75; attempt++) {
  const current = await request(base + '/' + deployment.id);
  if (current.commit?.id && current.commit.id !== sha) throw new Error('Unexpected deployed commit');
  if (current.status === 'live') {
    if (current.commit?.id !== sha) throw new Error('Missing release identity');
    for (let retry = 0; retry < 20; retry++) {
      const response = await fetch(new URL('/api/v2/ready', apiOrigin), { cache:'no-store', redirect:'error', signal:AbortSignal.timeout(10000) }).catch(() => undefined);
      if (response?.ok) {
        const body = await response.json().catch(() => undefined);
        if (body?.status === 'ready' && body.release === sha) {
          console.log('Verified API release ' + sha);
          process.exit(0);
        }
      }
      await setTimeout(5000);
    }
    throw new Error('API release readiness did not match expected SHA');
  }
  if (['build_failed','update_failed','pre_deploy_failed','canceled','deactivated','failed'].includes(current.status)) {
    throw new Error('Deployment did not succeed');
  }
  await setTimeout(10000);
}
throw new Error('Deployment polling timed out');
