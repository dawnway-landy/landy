import { supabaseAdmin } from '@/lib/supabase/admin';
import {
    VISITOR_COOKIE_NAME,
    UTM_CAMPAIGN_COOKIE_NAME,
    UTM_MEDIUM_COOKIE_NAME,
    UTM_SOURCE_COOKIE_NAME,
} from '@/lib/marketing-cookies';

export type MarketingEventType =
    | 'visit'
    | 'signup'
    | 'campaign_created'
    | 'campaign_generated'
    | 'campaign_deployed'
    | 'feedback_submitted';

export interface MarketingAttribution {
    visitorId: string | null;
    source: string | null;
    medium: string | null;
    campaignName: string | null;
}

interface TrackMarketingEventInput {
    visitorId?: string | null;
    userId?: string | null;
    campaignId?: string | null;
    eventType: MarketingEventType;
    source?: string | null;
    medium?: string | null;
    campaignName?: string | null;
    path?: string | null;
    metadata?: Record<string, unknown> | null;
}

function normalizeAttributionValue(value?: string | null): string | null {
    if (!value) return null;
    const normalized = value.trim().toLowerCase();
    return normalized.length > 0 ? normalized : null;
}

export function readAttributionFromCookies(
    getCookieValue: (name: string) => string | undefined,
): MarketingAttribution {
    return {
        visitorId: getCookieValue(VISITOR_COOKIE_NAME) ?? null,
        source: normalizeAttributionValue(getCookieValue(UTM_SOURCE_COOKIE_NAME)) ?? 'direct',
        medium: normalizeAttributionValue(getCookieValue(UTM_MEDIUM_COOKIE_NAME)),
        campaignName: normalizeAttributionValue(getCookieValue(UTM_CAMPAIGN_COOKIE_NAME)),
    };
}

export async function getUserSignupAttribution(userId: string): Promise<MarketingAttribution> {
    try {
        const { data, error } = await supabaseAdmin
            .from('marketing_events')
            .select('visitor_id, source, medium, campaign_name')
            .eq('user_id', userId)
            .eq('event_type', 'signup')
            .order('created_at', { ascending: true })
            .limit(1)
            .maybeSingle();

        if (error || !data) {
            return {
                visitorId: null,
                source: 'direct',
                medium: null,
                campaignName: null,
            };
        }

        return {
            visitorId: data.visitor_id ?? null,
            source: normalizeAttributionValue(data.source) ?? 'direct',
            medium: normalizeAttributionValue(data.medium),
            campaignName: normalizeAttributionValue(data.campaign_name),
        };
    } catch (error) {
        console.warn('[marketing] Failed to fetch signup attribution:', error);
        return {
            visitorId: null,
            source: 'direct',
            medium: null,
            campaignName: null,
        };
    }
}

export async function resolveMarketingAttribution(
    getCookieValue: (name: string) => string | undefined,
    userId?: string | null,
): Promise<MarketingAttribution> {
    const cookieAttribution = readAttributionFromCookies(getCookieValue);
    if (cookieAttribution.source !== 'direct' || cookieAttribution.medium || cookieAttribution.campaignName) {
        return cookieAttribution;
    }

    if (!userId) {
        return cookieAttribution;
    }

    const signupAttribution = await getUserSignupAttribution(userId);
    return {
        visitorId: cookieAttribution.visitorId ?? signupAttribution.visitorId,
        source: signupAttribution.source ?? cookieAttribution.source,
        medium: signupAttribution.medium ?? cookieAttribution.medium,
        campaignName: signupAttribution.campaignName ?? cookieAttribution.campaignName,
    };
}

export async function trackMarketingEvent({
    visitorId,
    userId,
    campaignId,
    eventType,
    source,
    medium,
    campaignName,
    path,
    metadata,
}: TrackMarketingEventInput): Promise<void> {
    try {
        const { error } = await supabaseAdmin.from('marketing_events').insert({
            visitor_id: visitorId ?? null,
            user_id: userId ?? null,
            campaign_id: campaignId ?? null,
            event_type: eventType,
            source: normalizeAttributionValue(source) ?? 'direct',
            medium: normalizeAttributionValue(medium),
            campaign_name: normalizeAttributionValue(campaignName),
            path: path ?? null,
            metadata: metadata ?? null,
        });

        if (error) {
            console.warn('[marketing] Failed to insert event:', error.message);
        }
    } catch (error) {
        console.warn('[marketing] Failed to insert event:', error);
    }
}
