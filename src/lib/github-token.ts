const ENCRYPTED_PREFIX = 'enc:v1:';

function getGithubTokenEncryptionSecret(): string {
    return (
        process.env.GITHUB_TOKEN_ENCRYPTION_KEY ||
        process.env.TOKEN_ENCRYPTION_KEY ||
        process.env.APP_ENCRYPTION_KEY ||
        process.env.SUPABASE_SERVICE_ROLE_KEY ||
        ''
    );
}

function encodeBase64Url(bytes: Uint8Array): string {
    return Buffer.from(bytes)
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/g, '');
}

function decodeBase64Url(value: string): Uint8Array {
    const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
    return Uint8Array.from(Buffer.from(padded, 'base64'));
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
    return new Uint8Array(bytes).buffer as ArrayBuffer;
}

async function getAesKey(): Promise<CryptoKey> {
    const secret = getGithubTokenEncryptionSecret();
    if (!secret) {
        throw new Error('Missing GitHub token encryption secret');
    }

    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
    return crypto.subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

export function isEncryptedGithubToken(value: string | null | undefined): boolean {
    return typeof value === 'string' && value.startsWith(ENCRYPTED_PREFIX);
}

export async function encryptGithubToken(token: string): Promise<string> {
    if (!token) {
        throw new Error('Cannot encrypt an empty GitHub token');
    }

    if (isEncryptedGithubToken(token)) {
        return token;
    }

    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await getAesKey();
    const encrypted = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        key,
        new TextEncoder().encode(token),
    );

    return `${ENCRYPTED_PREFIX}${encodeBase64Url(iv)}.${encodeBase64Url(new Uint8Array(encrypted))}`;
}

export async function decryptGithubToken(token: string | null | undefined): Promise<string | null> {
    if (!token) return null;
    if (!isEncryptedGithubToken(token)) return token;

    const serialized = token.slice(ENCRYPTED_PREFIX.length);
    const [ivPart, cipherPart] = serialized.split('.');
    if (!ivPart || !cipherPart) {
        throw new Error('Invalid encrypted GitHub token format');
    }

    const key = await getAesKey();
    const iv = decodeBase64Url(ivPart);
    const cipherBytes = decodeBase64Url(cipherPart);
    const decrypted = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: toArrayBuffer(iv) },
        key,
        toArrayBuffer(cipherBytes),
    );

    return new TextDecoder().decode(decrypted);
}

export async function getGithubTokenForUse(
    token: string | null | undefined,
    onPlaintextDetected?: (encryptedToken: string) => Promise<void>,
): Promise<string | null> {
    if (!token) return null;

    if (!isEncryptedGithubToken(token)) {
        if (onPlaintextDetected) {
            const encryptedToken = await encryptGithubToken(token);
            await onPlaintextDetected(encryptedToken);
        }
        return token;
    }

    return decryptGithubToken(token);
}
