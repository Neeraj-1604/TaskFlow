const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

/**
 * Centralized environment configuration.
 *
 * Every module reads config from here instead of touching `process.env`
 * directly. Required values are validated once at startup so the process
 * fails fast with a readable message instead of failing later with
 * "undefined is not a function" style errors.
 */

const required = (name) => {
    const value = process.env[name];
    if (value === undefined || value === '') {
        return undefined;
    }
    return value;
};

const optional = (name, fallback) => {
    const value = process.env[name];
    return value === undefined || value === '' ? fallback : value;
};

const nodeEnv = optional('NODE_ENV', 'development');
const isProduction = nodeEnv === 'production';

/**
 * Express `trust proxy` setting.
 *
 * Behind any managed host or reverse proxy (Render, Railway, Fly.io, nginx,
 * Cloudflare) the socket IP is the proxy, and the real client arrives in
 * `X-Forwarded-For`. Without this the rate limiter buckets every user under
 * one IP and the whole userbase shares a single 300-request window, so one
 * hop is the default in production. Directly exposed containers should set
 * `TRUST_PROXY=false`, and multi-hop setups should use the hop count or a
 * named preset (`loopback`, `linklocal`, `uniquelocal`).
 */
const parseTrustProxy = (fallback) => {
    const raw = String(optional('TRUST_PROXY', fallback)).trim();
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    if (/^\d+$/.test(raw)) return Number(raw);
    return raw;
};

const DURATION_UNITS_MS = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
};

/**
 * Convert a jsonwebtoken-style duration (`900`, `15m`, `12h`, `7d`) to
 * milliseconds, so the refresh cookie's `maxAge` cannot drift away from
 * REFRESH_EXPIRES_IN. A bare number is seconds, matching jsonwebtoken.
 */
const durationToMs = (value, name) => {
    const raw = String(value).trim();
    if (/^\d+$/.test(raw)) return Number(raw) * 1000;

    const match = /^(\d+)\s*([smhd])$/i.exec(raw);
    if (!match) {
        throw new Error(`${name} must be a number of seconds or a value like 15m, 12h or 7d (got "${raw}")`);
    }
    return Number(match[1]) * DURATION_UNITS_MS[match[2].toLowerCase()];
};

const parseOrigins = (value) => {
    if (value === '*') return '*';
    return value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean);
};

const SAME_SITE_VALUES = ['strict', 'lax', 'none'];

const refreshExpiresIn = optional('REFRESH_EXPIRES_IN', '7d');
const cookieSameSite = String(optional('COOKIE_SAME_SITE', 'strict')).toLowerCase();

const env = {
    nodeEnv,
    isProduction,
    isTest: nodeEnv === 'test',
    port: Number(optional('PORT', 5000)),
    // Hop count (or Express preset) used to derive req.ip from X-Forwarded-For.
    trustProxy: parseTrustProxy(isProduction ? '1' : 'false'),
    cors: {
        // `*` reflects any origin (fine locally); an array of exact origins in production.
        origins: parseOrigins(optional('CORS_ORIGIN', '*')),
    },
    logLevel: optional('LOG_LEVEL', 'info'),
    db: {
        host: required('DB_HOST'),
        port: Number(optional('DB_PORT', 5432)),
        user: required('DB_USER'),
        password: required('DB_PASSWORD'),
        name: required('DB_NAME'),
        poolMax: Number(optional('DB_POOL_MAX', 20)),
    },
    jwt: {
        accessSecret: required('ACCESS_TOKEN_SECRET'),
        accessExpiresIn: optional('ACCESS_EXPIRES_IN', '15m'),
        refreshSecret: required('REFRESH_TOKEN_SECRET'),
        refreshExpiresIn,
    },
    cookie: {
        // strict = client and API share an origin; none = separate hosts (requires HTTPS).
        sameSite: cookieSameSite,
        // SameSite=None is only honoured on secured connections, so force it on.
        secure: isProduction || cookieSameSite === 'none',
        // Unset means host-only, which is what same-origin and most subdomain
        // setups want. Set it (e.g. `.example.com`) to share across subdomains.
        domain: optional('COOKIE_DOMAIN'),
        // Keep the browser-side lifetime in lockstep with the token lifetime.
        refreshMaxAgeMs: durationToMs(refreshExpiresIn, 'REFRESH_EXPIRES_IN'),
    },
    cloudinary: {
        cloudName: optional('CLOUDINARY_CLOUD_NAME'),
        apiKey: optional('CLOUDINARY_API_KEY'),
        apiSecret: optional('CLOUDINARY_API_SECRET'),
    },
};

const missing = [];
if (!env.db.host) missing.push('DB_HOST');
if (!env.db.user) missing.push('DB_USER');
if (!env.db.password) missing.push('DB_PASSWORD');
if (!env.db.name) missing.push('DB_NAME');
if (!env.jwt.accessSecret) missing.push('ACCESS_TOKEN_SECRET');
if (!env.jwt.refreshSecret) missing.push('REFRESH_TOKEN_SECRET');

if (missing.length > 0) {
    throw new Error(
        `Missing required environment variables: ${missing.join(', ')}. ` +
        'Copy server/.env.example to server/.env and fill in the values.'
    );
}

if (Number.isNaN(env.port)) {
    throw new Error('PORT must be a number');
}

if (!SAME_SITE_VALUES.includes(env.cookie.sameSite)) {
    throw new Error(
        `COOKIE_SAME_SITE must be one of ${SAME_SITE_VALUES.join(', ')} ` +
        `(got "${env.cookie.sameSite}").`
    );
}

if (env.cors.origins !== '*') {
    const invalid = env.cors.origins.filter((origin) => !/^https?:\/\/[^/]+$/.test(origin));
    if (invalid.length > 0) {
        throw new Error(
            `CORS_ORIGIN entries must be bare origins without a path or trailing slash, ` +
            `for example https://app.example.com (got: ${invalid.join(', ')}).`
        );
    }
}

// A wildcard origin combined with `credentials: true` reflects *any* site, which
// would let an unrelated page make authenticated calls. Refuse to boot that way.
if (env.isProduction && env.cors.origins === '*') {
    throw new Error(
        'CORS_ORIGIN must list the exact client origins in production, not `*`. ' +
        'Set it to your deployed client origin, for example https://app.example.com'
    );
}

module.exports = env;
