import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';

const SESSION_COOKIE_NAME = 'landy_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

type SessionPayload = {
    userId: string;
    exp: number;
};

function getSessionSecret(): string {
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
    const secret = getSessionSecret();
    if (!secret) {
        throw new Error('Missing session signing secret');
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

export async function createSignedSessionValue(userId: string): Promise<string> {
    const payload: SessionPayload = {
        userId,
        exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
    };

    const encodedPayload = encodeBase64Url(JSON.stringify(payload));
    const signature = await signPayload(encodedPayload);
    return `${encodedPayload}.${signature}`;
}

export async function verifySignedSessionValue(value?: string | null): Promise<string | null> {
    if (!value) return null;

    const [encodedPayload, signature] = value.split('.');
    if (!encodedPayload || !signature) return null;

    try {
        const isValid = await verifySignature(encodedPayload, signature);
        if (!isValid) return null;

        const payload = JSON.parse(decodeBase64Url(encodedPayload)) as SessionPayload;
        if (!payload?.userId || !payload?.exp) return null;
        if (payload.exp < Math.floor(Date.now() / 1000)) return null;
        return payload.userId;
    } catch {
        return null;
    }
}

export async function getSessionUserId(): Promise<string | null> {
    const cookieStore = await cookies();
    const sessionValue = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    return verifySignedSessionValue(sessionValue);
}

export async function getSessionUserIdFromRequest(request: NextRequest): Promise<string | null> {
    const sessionValue = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    return verifySignedSessionValue(sessionValue);
}

export function getSessionCookieName(): string {
    return SESSION_COOKIE_NAME;
}

export function getSessionMaxAgeSeconds(): number {
    return SESSION_TTL_SECONDS;
}
