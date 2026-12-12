import { readFileSync, readdirSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SITE_HOST = 'innova.pm';
export const SITE_ORIGIN = `https://${SITE_HOST}`;
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';

const KEY_FILE_PATTERN = /^([0-9a-f]{32})\.txt$/;

export function discoverIndexNowKey(rootDir = resolve(import.meta.dirname, '..')) {
  const matches = readdirSync(rootDir).filter((entry) => KEY_FILE_PATTERN.test(entry)).sort();
  if (matches.length !== 1) {
    throw new Error(`Expected exactly 1 IndexNow 32-char hex key file in ${rootDir}, found ${matches.length}`);
  }

  const fileName = matches[0];
  const expectedKey = fileName.match(KEY_FILE_PATTERN)[1];
  const content = readFileSync(resolve(rootDir, fileName), 'utf8').trim();
  if (content !== expectedKey) {
    throw new Error(`IndexNow key file ${fileName} contents do not match its filename key`);
  }

  return {
    fileName,
    key: expectedKey,
    keyLocation: `${SITE_ORIGIN}/${fileName}`,
  };
}

export function readSitemapUrls(sitemapPath = resolve(import.meta.dirname, '..', 'sitemap.xml')) {
  const xml = readFileSync(sitemapPath, 'utf8');
  const urls = [];
  for (const [, rawUrl] of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const trimmed = rawUrl.trim();
    const parsed = new URL(trimmed);
    if (parsed.origin !== SITE_ORIGIN || parsed.search || parsed.hash) {
      throw new Error(`Invalid sitemap URL for IndexNow: ${trimmed}`);
    }
    urls.push(parsed.href);
  }
  if (urls.length === 0) {
    throw new Error('sitemap.xml contains no <loc> URLs');
  }
  return [...new Set(urls)];
}

export function buildIndexNowPayload({
  rootDir = resolve(import.meta.dirname, '..'),
  urls = null,
} = {}) {
  const { key, keyLocation } = discoverIndexNowKey(rootDir);
  const urlList = urls && urls.length > 0 ? [...new Set(urls)] : readSitemapUrls(resolve(rootDir, 'sitemap.xml'));

  for (const item of urlList) {
    const parsed = new URL(item);
    if (parsed.origin !== SITE_ORIGIN) {
      throw new Error(`IndexNow URL must belong to ${SITE_ORIGIN}: ${item}`);
    }
  }

  return {
    host: SITE_HOST,
    key,
    keyLocation,
    urlList,
  };
}

export async function submitIndexNow({
  dryRun = false,
  rootDir = resolve(import.meta.dirname, '..'),
  urls = null,
  fetchImpl = globalThis.fetch,
} = {}) {
  const payload = buildIndexNowPayload({ rootDir, urls });
  if (dryRun) {
    return {
      dryRun: true,
      endpoint: INDEXNOW_ENDPOINT,
      payload,
    };
  }

  if (typeof fetchImpl !== 'function') {
    throw new Error('Global fetch is unavailable in this Node runtime');
  }

  const response = await fetchImpl(INDEXNOW_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const details = await response.text().catch(() => '');
    throw new Error(`IndexNow submission failed with HTTP ${response.status}${details ? `: ${details}` : ''}`);
  }

  return {
    dryRun: false,
    endpoint: INDEXNOW_ENDPOINT,
    status: response.status,
    payload,
  };
}

function parseArgs(argv) {
  const options = { dryRun: false, help: false, urls: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--') continue;
    if (arg === '--dry-run') {
      options.dryRun = true;
      continue;
    }
    if (arg === '--help' || arg === '-h') {
      options.help = true;
      continue;
    }
    if (arg === '--url') {
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        throw new Error('Missing value for --url');
      }
      options.urls.push(next);
      i += 1;
      continue;
    }
    if (arg.startsWith('--url=')) {
      options.urls.push(arg.slice('--url='.length));
      continue;
    }
    throw new Error(`Unknown argument: ${arg}. Use --help for usage.`);
  }
  return options;
}

function printHelp() {
  console.log(`InnovaPM IndexNow submission CLI (${SITE_ORIGIN})

Usage:
  npm run indexnow -- --dry-run
      Validate key file + sitemap.xml and print the IndexNow JSON payload without network calls.

  npm run indexnow
      Submit all URLs from sitemap.xml to ${INDEXNOW_ENDPOINT}.

  npm run indexnow -- --url https://innova.pm/wiedza/diagnostyka-fazy-zero/
      Submit one or more specific URLs.
`);
}

async function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  if (options.help) {
    printHelp();
    return;
  }

  const result = await submitIndexNow({
    dryRun: options.dryRun,
    urls: options.urls.length > 0 ? options.urls : null,
  });

  if (result.dryRun) {
    console.log(JSON.stringify({ endpoint: result.endpoint, ...result.payload }, null, 2));
    return;
  }

  console.log(`IndexNow ping succeeded (HTTP ${result.status}, ${result.payload.urlList.length} URLs submitted).`);
}

const isDirectExecution =
  typeof process.argv[1] === 'string' &&
  realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url));

if (isDirectExecution) {
  main().catch((error) => {
    console.error(`IndexNow error: ${error.message}`);
    process.exit(1);
  });
}
