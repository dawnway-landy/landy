import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

import {
    UTM_CAMPAIGN_COOKIE_NAME,
    UTM_MEDIUM_COOKIE_NAME,
    UTM_SOURCE_COOKIE_NAME,
    VISITOR_COOKIE_NAME,
} from '@/lib/marketing-cookies';
import { getSessionUserIdFromRequest } from '@/lib/session';

const protectedRoutes = ['/dashboard', '/campaign', '/consent'];
const authRoutes = ['/login'];

function applyTrackingCookies(request: NextRequest, response: NextResponse) {
    const visitorId = request.cookies.get(VISITOR_COOKIE_NAME)?.value;
    if (!visitorId) {
        response.cookies.set(VISITOR_COOKIE_NAME, crypto.randomUUID(), {
            httpOnly: false,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            maxAge: 60 * 60 * 24 * 365,
            path: '/',
        });
    }

    const trackingCookieOptions = {
        httpOnly: false,
        sameSite: 'lax' as const,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 60 * 60 * 24 * 30,
        path: '/',
    };

    const utmSource = request.nextUrl.searchParams.get('utm_source');
    const utmMedium = request.nextUrl.searchParams.get('utm_medium');
    const utmCampaign = request.nextUrl.searchParams.get('utm_campaign');

    if (utmSource) {
        response.cookies.set(UTM_SOURCE_COOKIE_NAME, utmSource, trackingCookieOptions);
    }
    if (utmMedium) {
        response.cookies.set(UTM_MEDIUM_COOKIE_NAME, utmMedium, trackingCookieOptions);
    }
    if (utmCampaign) {
        response.cookies.set(UTM_CAMPAIGN_COOKIE_NAME, utmCampaign, trackingCookieOptions);
    }
}

export async function proxy(request: NextRequest) {
    const userId = await getSessionUserIdFromRequest(request);
    const { pathname } = request.nextUrl;

    if (protectedRoutes.some((route) => pathname.startsWith(route)) && !userId) {
        const response = NextResponse.redirect(new URL('/login', request.url));
        applyTrackingCookies(request, response);
        return response;
    }

    if (authRoutes.some((route) => pathname.startsWith(route)) && userId) {
        const response = NextResponse.redirect(new URL('/dashboard', request.url));
        applyTrackingCookies(request, response);
        return response;
    }

    const response = NextResponse.next();
    applyTrackingCookies(request, response);
    return response;
}

export const config = {
    matcher: [
        '/((?!api|_next/static|_next/image|favicon.ico).*)',
    ],
};
