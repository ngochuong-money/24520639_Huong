import { setTimeout } from 'node:timers/promises';
const sha = process.env.EXPECTED_SHA;
const origin = new URL(process.env.PRODUCTION_WEB_URL || 'https://invalid.invalid');
if (!sha || !/^[a-f0-9]{40}$/.test(sha) || origin.protocol !== 'https:' || origin.username || origin.password || origin.pathname !== '/') {
  throw new Error('Invalid frontend release configuration');
}
for (let attempt = 0; attempt < 20; attempt++) {
  const response = await fetch(new URL('/release.json?sha=' + sha, origin), {cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)}).catch(() => undefined);
  if (response?.ok && (await response.json().catch(()=>undefined))?.release === sha) {
    for (const path of ['/', '/justice', '/football']) {
      const route = await fetch(new URL(path,origin), {redirect:'error',signal:AbortSignal.timeout(10000)});
      if (!route.ok || !route.headers.get('content-type')?.includes('text/html')) throw new Error('SPA route unavailable');
    }
    console.log('Verified frontend release ' + sha);
    process.exit(0);
  }
  await setTimeout(5000);
}
throw new Error('Frontend release identity did not match expected SHA');
