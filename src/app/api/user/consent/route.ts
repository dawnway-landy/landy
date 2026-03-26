import { NextRequest, NextResponse } from 'next/server';

import { CURRENT_POLICY_VERSION } from '@/lib/policy-version';
import { rejectInvalidOrigin } from '@/lib/request-security';
import { getSessionUserId } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function POST(request: NextRequest) {
    const invalidOriginResponse = rejectInvalidOrigin(request);
    if (invalidOriginResponse) {
        return invalidOriginResponse;
    }

    const userId = await getSessionUserId();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const termsConsent = body?.terms_consent === true;
    const privacyConsent = body?.privacy_consent === true;
    const marketingConsent = body?.marketing_consent === true;

    if (!termsConsent || !privacyConsent) {
        return NextResponse.json({ error: 'Required consent is missing' }, { status: 400 });
    }

    const now = new Date().toISOString();

    const { error } = await supabaseAdmin
        .from('users')
        .update({
            terms_agreed_at: now,
            privacy_agreed_at: now,
            policy_version: CURRENT_POLICY_VERSION,
            marketing_consent: marketingConsent,
            marketing_consent_at: marketingConsent ? now : null,
            updated_at: now,
        })
        .eq('id', userId);

    if (error) {
        console.error('Failed to update user consent:', error);
        return NextResponse.json({ error: 'Failed to save consent' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
}
