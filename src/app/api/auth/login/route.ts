import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

import {
    createLoginConsentValue,
    getLoginConsentCookieName,
    getLoginConsentMaxAgeSeconds,
} from '@/lib/login-consent';
import { CURRENT_POLICY_VERSION } from '@/lib/policy-version';
import { rejectInvalidOrigin } from '@/lib/request-security';

function buildGithubAuthUrl(request: NextRequest, state: string): string {
    const clientId = process.env.GITHUB_APP_CLIENT_ID || process.env.GITHUB_CLIENT_ID;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;

    if (!clientId) {
        throw new Error('GitHub Client ID not found');
    }

    const redirectUri = `${appUrl}/api/auth/callback`;
    const githubAuthUrl = new URL('https://github.com/login/oauth/authorize');
    githubAuthUrl.searchParams.set('client_id', clientId);
    githubAuthUrl.searchParams.set('redirect_uri', redirectUri);
    githubAuthUrl.searchParams.set('scope', 'user:email repo');
    githubAuthUrl.searchParams.set('state', state);

    return githubAuthUrl.toString();
}

function shouldUseSecureCookie(request: NextRequest): boolean {
    return request.nextUrl.protocol === 'https:';
}

export async function GET(request: NextRequest) {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;
    return NextResponse.redirect(`${appUrl}/login?error=consent_required`, { status: 302 });
}

export async function POST(request: NextRequest) {
    const invalidOriginResponse = rejectInvalidOrigin(request);
    if (invalidOriginResponse) {
        return invalidOriginResponse;
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;

    try {
        const formData = await request.formData();
        const termsAccepted = formData.get('terms_consent') === 'on';
        const privacyAccepted = formData.get('privacy_consent') === 'on';
        const marketingAccepted = formData.get('marketing_consent') === 'on';

        if (!termsAccepted || !privacyAccepted) {
            return NextResponse.redirect(`${appUrl}/login?error=consent_required`, { status: 303 });
        }

        const state = crypto.randomUUID();
        const consentValue = await createLoginConsentValue({
            terms: termsAccepted,
            privacy: privacyAccepted,
            marketing: marketingAccepted,
            policyVersion: CURRENT_POLICY_VERSION,
            state,
        });

        const cookieStore = await cookies();
        cookieStore.set(getLoginConsentCookieName(), consentValue, {
            httpOnly: true,
            secure: shouldUseSecureCookie(request),
            sameSite: 'lax',
            maxAge: getLoginConsentMaxAgeSeconds(),
            path: '/',
        });

        return NextResponse.redirect(buildGithubAuthUrl(request, state), { status: 303 });
    } catch (error) {
        console.error('Auth login error:', error);
        return NextResponse.redirect(`${appUrl}/login?error=auth_start_failed`, { status: 303 });
    }
}
