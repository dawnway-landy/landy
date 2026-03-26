import { NextRequest, NextResponse } from 'next/server';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function rejectInvalidOrigin(request: NextRequest): NextResponse | null {
    if (SAFE_METHODS.has(request.method.toUpperCase())) {
        return null;
    }

    const expectedOrigin = request.nextUrl.origin;
    const origin = request.headers.get('origin');
    const referer = request.headers.get('referer');

    if (origin) {
        return origin === expectedOrigin
            ? null
            : NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
    }

    if (referer) {
        try {
            const refererOrigin = new URL(referer).origin;
            return refererOrigin === expectedOrigin
                ? null
                : NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
        } catch {
            return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
        }
    }

    return NextResponse.json({ error: 'Missing request origin' }, { status: 403 });
}
