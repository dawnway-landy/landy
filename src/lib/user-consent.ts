import { CURRENT_POLICY_VERSION } from '@/lib/policy-version';
import { supabaseAdmin } from '@/lib/supabase/admin';

export type UserConsentRecord = {
    terms_agreed_at: string | null;
    privacy_agreed_at: string | null;
    policy_version: string | null;
    marketing_consent: boolean | null;
    marketing_consent_at: string | null;
};

export function hasCurrentRequiredConsent(consent: UserConsentRecord | null | undefined): boolean {
    if (!consent) return false;
    return Boolean(
        consent.terms_agreed_at &&
        consent.privacy_agreed_at &&
        consent.policy_version === CURRENT_POLICY_VERSION,
    );
}

export async function getUserConsentRecord(userId: string): Promise<UserConsentRecord | null> {
    const { data, error } = await supabaseAdmin
        .from('users')
        .select('terms_agreed_at, privacy_agreed_at, policy_version, marketing_consent, marketing_consent_at')
        .eq('id', userId)
        .maybeSingle();

    if (error || !data) {
        return null;
    }

    return data as UserConsentRecord;
}
