import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';

import { CURRENT_POLICY_VERSION } from '@/lib/policy-version';

const LOGIN_CONSENT_COOKIE_NAME = 'landy_login_consent';
const LOGIN_CONSENT_TTL_SECONDS = 60 * 10;

type LoginConsentPayload = {
    terms: boolean;
    privacy: boolean;
    marketing: boolean;
    policyVersion: string;
    state: string;
    exp: number;
};

function getSigningSecret(): string {
    return (
        process.env.SESSION_SIGNING_SECRET ||
        process.env.APP_SESSION_SECRET ||
        process.env.GITHUB_APP_CLIENT_SECRET ||
        process.env.GITHUB_CLIENT_SECRET ||
        process.env.SUPABASE_SERVICE_ROLE_KEY ||
        ''
    );
}

function encodeBase64Url(value: string): string {
    return Buffer.from(value, 'utf-8')
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/g, '');
}

function decodeBase64Url(value: string): string {
    const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
    return Buffer.from(padded, 'base64').toString('utf-8');
}

async function signPayload(payload: string): Promise<string> {
    const secret = getSigningSecret();
    if (!secret) {
        throw new Error('Missing login consent signing secret');
    }

    const key = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign'],
    );

    const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
    return Buffer.from(signature)
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/g, '');
}

async function verifySignature(payload: string, signature: string): Promise<boolean> {
    const expected = await signPayload(payload);
    return expected === signature;
}

export async function createLoginConsentValue(input: {
    terms: boolean;
    privacy: boolean;
    marketing: boolean;
    policyVersion?: string;
    state: string;
}): Promise<string> {
    const payload: LoginConsentPayload = {
        terms: input.terms,
        privacy: input.privacy,
        marketing: input.marketing,
        policyVersion: input.policyVersion || CURRENT_POLICY_VERSION,
        state: input.state,
        exp: Math.floor(Date.now() / 1000) + LOGIN_CONSENT_TTL_SECONDS,
    };

    const encodedPayload = encodeBase64Url(JSON.stringify(payload));
    const signature = await signPayload(encodedPayload);
    return `${encodedPayload}.${signature}`;
}

export async function verifyLoginConsentValue(value?: string | null): Promise<LoginConsentPayload | null> {
    if (!value) return null;

    const [encodedPayload, signature] = value.split('.');
    if (!encodedPayload || !signature) return null;

    try {
        const isValid = await verifySignature(encodedPayload, signature);
        if (!isValid) return null;

        const payload = JSON.parse(decodeBase64Url(encodedPayload)) as LoginConsentPayload;
        if (!payload?.state || !payload?.policyVersion || !payload?.exp) return null;
        if (payload.exp < Math.floor(Date.now() / 1000)) return null;
        if (!payload.terms || !payload.privacy) return null;
        return payload;
    } catch {
        return null;
    }
}

export async function getLoginConsentFromRequest(request: NextRequest): Promise<LoginConsentPayload | null> {
    return verifyLoginConsentValue(request.cookies.get(LOGIN_CONSENT_COOKIE_NAME)?.value);
}

export async function clearLoginConsentCookie() {
    const cookieStore = await cookies();
    cookieStore.delete(LOGIN_CONSENT_COOKIE_NAME);
}

export function getLoginConsentCookieName(): string {
    return LOGIN_CONSENT_COOKIE_NAME;
}

export function getLoginConsentMaxAgeSeconds(): number {
    return LOGIN_CONSENT_TTL_SECONDS;
}
