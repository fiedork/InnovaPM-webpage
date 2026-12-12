import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SITE_ORIGIN = 'https://innova.pm';

export const ALLOWED_PATHS = Object.freeze([
  '/',
  '/cross-media/',
  '/cross-media/en/',
  '/polityka-prywatnosci/',
  '/wiedza/diagnostyka-fazy-zero/',
  '/wiedza/dotacje-feng-sciezka-smart/',
  '/wiedza/lekkie-pmo-msp/',
  '/wiedza/wdrozenie-ai-msp/',
]);

export const ALLOWED_MEDIUMS = Object.freeze([
  'organic_social',
  'paid_social',
  'email',
  'referral',
  'cpc',
]);

const ALLOWED_UTM_KEYS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
]);

const VALUE_PATTERN = /^[a-z0-9_-]+$/;
const PHONE_GROUP_PATTERN = /(?:^|[_-])\d{3}(?:[_-]?\d{3}){2,}(?:$|[_-])/;
const PHONE_INTL_PATTERN = /(?:^|[_-])\d{2}[_-]?\d{3}[_-]?\d{3}[_-]?\d{3}(?:$|[_-])/;

export const LINKEDIN_PRESETS = Object.freeze([
  {
    id: 'profil_prywatny',
    label: 'Profil prywatny LinkedIn (linkedin.com/in/kfiedorowicz)',
    path: '/',
    source: 'linkedin',
    medium: 'organic_social',
    campaign: '2026-12_linkedin_profile',
    content: 'founder_profile',
  },
  {
    id: 'profil_firmowy',
    label: 'Profil firmowy InnovaPM (linkedin.com/company/innovapmconsulting)',
    path: '/',
    source: 'linkedin',
    medium: 'organic_social',
    campaign: '2026-12_linkedin_company',
    content: 'company_profile',
  },
  {
    id: 'post_doradztwo',
    label: 'Post LinkedIn — doradztwo strategiczne, technologia i AI (/)',
    path: '/',
    source: 'linkedin',
    medium: 'organic_social',
    campaign: '2026-12_doradztwo_msp',
    content: 'post_cta',
  },
  {
    id: 'post_cross_media',
    label: 'Post LinkedIn — kampanie cross-media ZPR (/cross-media/)',
    path: '/cross-media/',
    source: 'linkedin',
    medium: 'organic_social',
    campaign: '2026-12_cross_media_zpr',
    content: 'post_cta',
  },
  {
    id: 'post_diagnostyka_fazy_zero',
    label: 'Post LinkedIn — Diagnostyka fazy zero (/wiedza/diagnostyka-fazy-zero/)',
    path: '/wiedza/diagnostyka-fazy-zero/',
    source: 'linkedin',
    medium: 'organic_social',
    campaign: '2026-12_diagnostyka_fazy_zero',
    content: 'post',
  },
  {
    id: 'post_wdrozenie_ai_msp',
    label: 'Post LinkedIn — Wdrożenie AI w MŚP (/wiedza/wdrozenie-ai-msp/)',
    path: '/wiedza/wdrozenie-ai-msp/',
    source: 'linkedin',
    medium: 'organic_social',
    campaign: '2026-12_ai_pilot_msp',
    content: 'post',
  },
  {
    id: 'post_dotacje_feng_smart',
    label: 'Post LinkedIn — Dotacje FENG i Ścieżka SMART (/wiedza/dotacje-feng-sciezka-smart/)',
    path: '/wiedza/dotacje-feng-sciezka-smart/',
    source: 'linkedin',
    medium: 'organic_social',
    campaign: '2026-12_dotacje_feng_smart',
    content: 'post',
  },
  {
    id: 'post_lekkie_pmo_msp',
    label: 'Post LinkedIn — Lekkie PMO w MŚP (/wiedza/lekkie-pmo-msp/)',
    path: '/wiedza/lekkie-pmo-msp/',
    source: 'linkedin',
    medium: 'organic_social',
    campaign: '2026-12_lekkie_pmo_msp',
    content: 'post',
  },
]);

function assertSafeValue(name, value, { required }) {
  if (value === undefined) {
    if (required) {
      throw new Error(`Missing required UTM parameter: ${name}`);
    }
    return undefined;
  }

  if (typeof value !== 'string') {
    throw new Error(`${name} must be a string`);
  }

  if (value.length === 0) {
    throw new Error(`${name} must not be empty`);
  }

  if (/\s/.test(value)) {
    throw new Error(`${name} must not contain whitespace: ${JSON.stringify(value)}`);
  }

  if (/[A-Z]/.test(value)) {
    throw new Error(`${name} must use lowercase ASCII only: ${JSON.stringify(value)}`);
  }

  if (!VALUE_PATTERN.test(value)) {
    throw new Error(
      `${name} must match ^[a-z0-9_-]+$ with no spaces, non-ASCII characters, or PII delimiters: ${JSON.stringify(value)}`,
    );
  }

  const digitParts = value.split(/[_-]+/).filter((part) => /^\d+$/.test(part));
  if (
    digitParts.some((part) => part.length >= 9) ||
    PHONE_GROUP_PATTERN.test(value) ||
    PHONE_INTL_PATTERN.test(value)
  ) {
    throw new Error(`${name} looks like a phone number or long numeric ID (PII is forbidden): ${JSON.stringify(value)}`);
  }

  return value;
}

function assertAllowedPath(path) {
  if (typeof path !== 'string' || path.length === 0) {
    throw new Error('path must be a non-empty string');
  }
  if (/\s/.test(path)) {
    throw new Error(`path must not contain whitespace: ${JSON.stringify(path)}`);
  }
  if (/^[a-z]+:\/\//i.test(path)) {
    throw new Error(`path must be a relative path on ${SITE_ORIGIN}, not a full URL: ${JSON.stringify(path)}`);
  }
  if (!ALLOWED_PATHS.includes(path)) {
    throw new Error(
      `Unsupported path ${JSON.stringify(path)}. Allowed paths from sitemap.xml: ${ALLOWED_PATHS.join(', ')}`,
    );
  }
  return path;
}

function assertAllowedMedium(medium) {
  const checked = assertSafeValue('utm_medium', medium, { required: true });
  if (!ALLOWED_MEDIUMS.includes(checked)) {
    throw new Error(
      `Unsupported utm_medium ${JSON.stringify(checked)}. Allowed values: ${ALLOWED_MEDIUMS.join(', ')}`,
    );
  }
  return checked;
}

function validateFieldObject(fields) {
  if (fields.origin !== undefined && fields.origin !== SITE_ORIGIN) {
    throw new Error(`Host must be ${SITE_ORIGIN}, received ${JSON.stringify(fields.origin)}`);
  }
  if (fields.host !== undefined && fields.host !== 'innova.pm') {
    throw new Error(`Host must be innova.pm, received ${JSON.stringify(fields.host)}`);
  }

  const path = assertAllowedPath(fields.path === undefined ? '/' : fields.path);
  const source = assertSafeValue('utm_source', fields.source ?? fields.utm_source, { required: true });
  const medium = assertAllowedMedium(fields.medium ?? fields.utm_medium);
  const campaign = assertSafeValue('utm_campaign', fields.campaign ?? fields.utm_campaign, { required: true });
  const rawContent = fields.content !== undefined ? fields.content : fields.utm_content;
  const content = assertSafeValue('utm_content', rawContent, { required: false });

  return {
    origin: SITE_ORIGIN,
    path,
    source,
    medium,
    campaign,
    ...(content !== undefined ? { content } : {}),
  };
}

function validateUrlInput(rawInput) {
  const rawString = rawInput instanceof URL ? rawInput.href : rawInput;
  if (typeof rawString !== 'string' || rawString.length === 0) {
    throw new Error('URL must be a non-empty string');
  }
  if (/\s/.test(rawString)) {
    throw new Error(`URL must not contain whitespace: ${JSON.stringify(rawString)}`);
  }

  let parsed;
  try {
    parsed = new URL(rawString);
  } catch {
    throw new Error(`Invalid URL: ${JSON.stringify(rawString)}`);
  }

  if (parsed.username || parsed.password) {
    throw new Error('URL must not contain credentials');
  }
  if (parsed.origin !== SITE_ORIGIN) {
    throw new Error(`URL host must be ${SITE_ORIGIN}, received ${parsed.origin}`);
  }
  if (parsed.hash) {
    throw new Error(`URL must not contain a hash fragment: ${parsed.hash}`);
  }

  const path = assertAllowedPath(parsed.pathname);

  const rawQuery = parsed.search.startsWith('?') ? parsed.search.slice(1) : '';
  if (!rawQuery) {
    throw new Error('URL must include utm_source, utm_medium, and utm_campaign query parameters');
  }

  const seenKeys = new Set();
  const extracted = {};

  for (const segment of rawQuery.split('&')) {
    const eqIndex = segment.indexOf('=');
    if (eqIndex === -1) {
      throw new Error(`Malformed query parameter segment: ${JSON.stringify(segment)}`);
    }
    const rawKey = segment.slice(0, eqIndex);
    const rawValue = segment.slice(eqIndex + 1);

    if (!ALLOWED_UTM_KEYS.has(rawKey)) {
      throw new Error(`Unexpected or invalid query parameter key: ${JSON.stringify(rawKey)}`);
    }
    if (seenKeys.has(rawKey)) {
      throw new Error(`Duplicate UTM parameter: ${rawKey}`);
    }
    seenKeys.add(rawKey);

    // Reject percent-encoding or '+' in raw query values so hidden spaces/uppercase cannot slip through.
    if (rawValue.includes('%') || rawValue.includes('+')) {
      throw new Error(`${rawKey} must not contain percent-encoded characters or '+': ${JSON.stringify(rawValue)}`);
    }

    extracted[rawKey] = rawValue;
  }

  const validated = validateFieldObject({
    origin: parsed.origin,
    path,
    utm_source: extracted.utm_source,
    utm_medium: extracted.utm_medium,
    utm_campaign: extracted.utm_campaign,
    utm_content: extracted.utm_content,
  });

  return {
    ...validated,
    url: parsed.toString(),
  };
}

/**
 * Validates UTM parameters provided either as a full campaign URL string/URL
 * or as a structured parameter object ({ path, source, medium, campaign, content }).
 */
export function validateUtmParams(input) {
  if (typeof input === 'string' || input instanceof URL) {
    return validateUrlInput(input);
  }
  if (input && typeof input === 'object' && !Array.isArray(input)) {
    if (input.url !== undefined && input.source === undefined && input.utm_source === undefined) {
      return validateUrlInput(input.url);
    }
    return validateFieldObject(input);
  }
  throw new Error('validateUtmParams expects a URL string, URL instance, or parameter object');
}

/**
 * Builds and validates a canonical https://innova.pm UTM campaign URL.
 */
export function buildUtmUrl({ path = '/', source, medium, campaign, content, origin, host } = {}) {
  const validated = validateUtmParams({
    path,
    source,
    medium,
    campaign,
    content,
    ...(origin !== undefined ? { origin } : {}),
    ...(host !== undefined ? { host } : {}),
  });
  const url = new URL(validated.path, SITE_ORIGIN);
  url.searchParams.set('utm_source', validated.source);
  url.searchParams.set('utm_medium', validated.medium);
  url.searchParams.set('utm_campaign', validated.campaign);
  if (validated.content !== undefined) {
    url.searchParams.set('utm_content', validated.content);
  }
  return url.toString();
}

export function getLinkedInPresetUrls() {
  return LINKEDIN_PRESETS.map((preset) => ({
    ...preset,
    url: buildUtmUrl(preset),
  }));
}

function parseCliArgs(argv) {
  const options = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--') continue;
    if (arg === '--help' || arg === '-h') {
      options.help = true;
      continue;
    }
    if (!arg.startsWith('--')) {
      throw new Error(`Unexpected positional argument: ${arg}. Use --help for usage.`);
    }

    const eqIndex = arg.indexOf('=');
    let flag;
    let value;
    if (eqIndex !== -1) {
      flag = arg.slice(2, eqIndex);
      value = arg.slice(eqIndex + 1);
    } else {
      flag = arg.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--') || next === '-h') {
        throw new Error(`Missing value for flag --${flag}`);
      }
      value = next;
      i += 1;
    }

    if (!['path', 'source', 'medium', 'campaign', 'content', 'validate', 'url'].includes(flag)) {
      throw new Error(`Unknown flag: --${flag}. Use --help for usage.`);
    }

    if (flag === 'url' || flag === 'validate') {
      options.validate = value;
    } else {
      options[flag] = value;
    }
  }
  return options;
}

function printHelp() {
  console.log(`InnovaPM UTM URL builder & validator (${SITE_ORIGIN})

Usage:
  npm run utm
      Print ready-to-copy LinkedIn UTM URLs.

  npm run utm -- --path <path> --source <source> --medium <medium> --campaign <campaign> [--content <content>]
      Build and validate a single campaign URL.

  npm run utm -- --validate <url>
      Validate an existing InnovaPM UTM URL.

Allowed paths (sitemap.xml):
  ${ALLOWED_PATHS.join(', ')}

Allowed utm_medium values:
  ${ALLOWED_MEDIUMS.join(', ')}

Value format:
  Lowercase ASCII [a-z0-9_-]+ only, no whitespace or PII.
`);
}

function main(argv = process.argv.slice(2)) {
  const meaningfulArgs = argv.filter((arg) => arg !== '--');
  if (meaningfulArgs.length === 0) {
    console.log('InnovaPM — gotowe linki UTM dla LinkedIn:\n');
    for (const preset of getLinkedInPresetUrls()) {
      console.log(`- ${preset.label}`);
      console.log(`  ${preset.url}\n`);
    }
    return;
  }

  const options = parseCliArgs(argv);
  if (options.help) {
    printHelp();
    return;
  }

  if (options.validate !== undefined) {
    const validated = validateUtmParams(options.validate);
    console.log(validated.url);
    return;
  }

  const url = buildUtmUrl({
    path: options.path,
    source: options.source,
    medium: options.medium,
    campaign: options.campaign,
    content: options.content,
  });
  console.log(url);
}

const isDirectExecution =
  typeof process.argv[1] === 'string' &&
  realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url));

if (isDirectExecution) {
  try {
    main();
  } catch (error) {
    console.error(`UTM error: ${error.message}`);
    process.exit(1);
  }
}
