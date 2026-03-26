import { NextRequest, NextResponse } from 'next/server';

import { readAttributionFromCookies, trackMarketingEvent } from '@/lib/marketing';
import { rejectInvalidOrigin } from '@/lib/request-security';
import { getSessionUserIdFromRequest } from '@/lib/session';

function sanitizeReferrer(value: unknown): string | null {
    if (typeof value !== 'string' || !value.trim()) {
        return null;
    }

    try {
        const url = new URL(value);
        return `${url.origin}${url.pathname}`;
    } catch {
        return null;
    }
}

export async function POST(request: NextRequest) {
    try {
        const invalidOriginResponse = rejectInvalidOrigin(request);
        if (invalidOriginResponse) {
            return invalidOriginResponse;
        }

        const body = await request.json().catch(() => ({}));
        const attribution = readAttributionFromCookies((name) => request.cookies.get(name)?.value);
        const userId = await getSessionUserIdFromRequest(request);

        await trackMarketingEvent({
            visitorId: attribution.visitorId,
            userId,
            eventType: 'visit',
            source: attribution.source,
            medium: attribution.medium,
            campaignName: attribution.campaignName,
            path: typeof body.path === 'string' ? body.path : request.nextUrl.pathname,
            metadata: {
                referrer: sanitizeReferrer(body.referrer),
                title: typeof body.title === 'string' ? body.title : null,
            },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Marketing track error:', error);
        return NextResponse.json({ success: false }, { status: 500 });
    }
}
