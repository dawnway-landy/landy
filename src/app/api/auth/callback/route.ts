import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

import { clearLoginConsentCookie, getLoginConsentFromRequest } from '@/lib/login-consent';
import { readAttributionFromCookies, trackMarketingEvent } from '@/lib/marketing';
import { CURRENT_POLICY_VERSION } from '@/lib/policy-version';
import { encryptGithubToken } from '@/lib/github-token';
import { createSignedSessionValue, getSessionCookieName, getSessionMaxAgeSeconds } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabase/admin';

function shouldUseSecureCookie(request: NextRequest): boolean {
    return request.nextUrl.protocol === 'https:';
}

function resolveAppUrl(request: NextRequest): string {
    return request.nextUrl.origin;
}

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const appUrl = resolveAppUrl(request);
    const githubClientId = process.env.GITHUB_APP_CLIENT_ID || process.env.GITHUB_CLIENT_ID;
    const githubClientSecret = process.env.GITHUB_APP_CLIENT_SECRET || process.env.GITHUB_CLIENT_SECRET;

    if (!code) {
        return NextResponse.redirect(`${appUrl}/login?error=no_code`);
    }

    if (!githubClientId || !githubClientSecret) {
        return NextResponse.redirect(`${appUrl}/login?error=github_env_missing`);
    }

    try {
        const consentPayload = await getLoginConsentFromRequest(request);
        if (!state || !consentPayload || consentPayload.state !== state) {
            await clearLoginConsentCookie();
            return NextResponse.redirect(`${appUrl}/login?error=invalid_oauth_state`);
        }

        const attribution = readAttributionFromCookies((name) => request.cookies.get(name)?.value);

        const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
            },
            body: JSON.stringify({
                client_id: githubClientId,
                client_secret: githubClientSecret,
                code,
            }),
        });

        const tokenData = await tokenResponse.json();

        if (tokenData.error) {
            throw new Error(tokenData.error_description);
        }

        const accessToken = tokenData.access_token;
        const encryptedAccessToken = await encryptGithubToken(accessToken);

        const userResponse = await fetch('https://api.github.com/user', {
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        });
        const githubUser = await userResponse.json();

        const emailResponse = await fetch('https://api.github.com/user/emails', {
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        });
        const emails = await emailResponse.json();
        const primaryEmail = Array.isArray(emails)
            ? emails.find((email: { primary?: boolean; email?: string }) => email.primary)?.email
            : null;

        const { data: existingUser } = await supabaseAdmin
            .from('users')
            .select('*')
            .eq('github_id', githubUser.id)
            .single();

        let user;

        if (existingUser) {
            const { data: updatedUser, error: updateError } = await supabaseAdmin
                .from('users')
                .update({
                    github_username: githubUser.login,
                    github_email: primaryEmail,
                    github_avatar_url: githubUser.avatar_url,
                    github_access_token: encryptedAccessToken,
                    terms_agreed_at: existingUser.terms_agreed_at || (consentPayload.terms ? new Date().toISOString() : null),
                    privacy_agreed_at: existingUser.privacy_agreed_at || (consentPayload.privacy ? new Date().toISOString() : null),
                    policy_version: existingUser.policy_version || consentPayload.policyVersion || CURRENT_POLICY_VERSION,
                    marketing_consent: consentPayload.marketing,
                    marketing_consent_at: consentPayload.marketing ? (existingUser.marketing_consent_at || new Date().toISOString()) : null,
                    updated_at: new Date().toISOString(),
                })
                .eq('id', existingUser.id)
                .select()
                .single();

            if (updateError) throw updateError;
            user = updatedUser;
        } else {
            const { data: newUser, error: insertError } = await supabaseAdmin
                .from('users')
                .insert({
                    github_id: githubUser.id,
                    github_username: githubUser.login,
                    github_email: primaryEmail,
                    github_avatar_url: githubUser.avatar_url,
                    github_access_token: encryptedAccessToken,
                    terms_agreed_at: consentPayload.terms ? new Date().toISOString() : null,
                    privacy_agreed_at: consentPayload.privacy ? new Date().toISOString() : null,
                    policy_version: consentPayload.policyVersion || CURRENT_POLICY_VERSION,
                    marketing_consent: consentPayload.marketing,
                    marketing_consent_at: consentPayload.marketing ? new Date().toISOString() : null,
                })
                .select()
                .single();

            if (insertError) throw insertError;
            user = newUser;

            await trackMarketingEvent({
                visitorId: attribution.visitorId,
                userId: user.id,
                eventType: 'signup',
                source: attribution.source,
                medium: attribution.medium,
                campaignName: attribution.campaignName,
                path: '/api/auth/callback',
                metadata: {
                    github_username: githubUser.login,
                },
            });
        }

        const cookieStore = await cookies();
        const sessionValue = await createSignedSessionValue(user.id);
        const maxAge = getSessionMaxAgeSeconds();

        cookieStore.set(getSessionCookieName(), sessionValue, {
            httpOnly: true,
            secure: shouldUseSecureCookie(request),
            sameSite: 'lax',
            maxAge,
            path: '/',
        });
        cookieStore.delete('landy_login_consent');

        return NextResponse.redirect(`${appUrl}/dashboard`);
    } catch (error) {
        console.error('Auth callback error:', error);
        await clearLoginConsentCookie();
        return NextResponse.redirect(`${appUrl}/login?error=auth_failed`);
    }
}
