import { PAGE_PRESETS, SITE_URL } from '../src/presets-data.mjs';

const INDEXNOW_KEY = 'oic-indexnow-8f4e2a1c9b7d6e3a';
const host = new URL(SITE_URL).hostname;
const keyLocation = `${SITE_URL}/${INDEXNOW_KEY}.txt`;

const urlList = [
  ...PAGE_PRESETS.map((p) => `${SITE_URL}${p.path}`),
  `${SITE_URL}/privacy/`,
  `${SITE_URL}/terms/`,
];

async function main() {
  const payload = {
    host,
    key: INDEXNOW_KEY,
    keyLocation,
    urlList,
  };

  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });

  const body = await res.text().catch(() => '');
  console.log(`IndexNow response: HTTP ${res.status} (${urlList.length} URLs submitted)`);
  if (body) console.log(body);
  if (!res.ok && res.status !== 202) {
    process.exitCode = 1;
  }
}

void main();
