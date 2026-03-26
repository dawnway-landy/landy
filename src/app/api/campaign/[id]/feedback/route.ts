import { NextRequest, NextResponse } from 'next/server';

import { resolveMarketingAttribution, trackMarketingEvent } from '@/lib/marketing';
import { rejectInvalidOrigin } from '@/lib/request-security';
import { getSessionUserId } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabase/admin';

async function getPublishedCampaign(id: string, userId: string) {
    const { data: campaign, error } = await supabaseAdmin
        .from('campaigns')
        .select('id, name, user_id, status')
        .eq('id', id)
        .eq('user_id', userId)
        .single();

    if (error || !campaign) return null;
    if (campaign.status !== 'published') return null;
    return campaign;
}

export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> },
) {
    const { id } = await params;
    const userId = await getSessionUserId();

    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const campaign = await getPublishedCampaign(id, userId);
    if (!campaign) {
        return NextResponse.json({ error: 'Published campaign not found' }, { status: 404 });
    }

    const { data, error } = await supabaseAdmin
        .from('beta_feedback')
        .select('*')
        .eq('campaign_id', id)
        .eq('user_id', userId)
        .maybeSingle();

    if (error) {
        console.error('Feedback GET error:', error);
        return NextResponse.json({ error: 'Failed to load feedback' }, { status: 500 });
    }

    return NextResponse.json({ success: true, feedback: data ?? null });
}

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> },
) {
    const { id } = await params;
    const invalidOriginResponse = rejectInvalidOrigin(request);
    if (invalidOriginResponse) {
        return invalidOriginResponse;
    }
    const userId = await getSessionUserId();

    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const campaign = await getPublishedCampaign(id, userId);
    if (!campaign) {
        return NextResponse.json({ error: 'Published campaign not found' }, { status: 404 });
    }

    const body = await request.json();
    const rating = Number(body.rating);
    const willingToPayAmountKrw =
        body.willing_to_pay_amount_krw === null || body.willing_to_pay_amount_krw === undefined || body.willing_to_pay_amount_krw === ''
            ? null
            : Number(body.willing_to_pay_amount_krw);

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return NextResponse.json({ error: 'Rating must be between 1 and 5' }, { status: 400 });
    }

    if (
        willingToPayAmountKrw !== null &&
        (!Number.isInteger(willingToPayAmountKrw) || willingToPayAmountKrw < 0 || willingToPayAmountKrw > 100000000)
    ) {
        return NextResponse.json({ error: 'Invalid willing to pay amount' }, { status: 400 });
    }

    const payload = {
        user_id: userId,
        campaign_id: id,
        rating,
        best_part: typeof body.best_part === 'string' ? body.best_part : '',
        biggest_issue: typeof body.biggest_issue === 'string' ? body.biggest_issue : '',
        would_pay: typeof body.would_pay === 'string' ? body.would_pay : 'maybe',
        willing_to_pay_amount_krw: willingToPayAmountKrw,
        additional_feedback: typeof body.additional_feedback === 'string' ? body.additional_feedback : '',
        updated_at: new Date().toISOString(),
    };

    const { error } = await supabaseAdmin
        .from('beta_feedback')
        .upsert(payload, { onConflict: 'user_id,campaign_id' });

    if (error) {
        console.error('Feedback POST error:', error);
        return NextResponse.json({ error: 'Failed to save feedback' }, { status: 500 });
    }

    const attribution = await resolveMarketingAttribution(
        (name) => request.cookies.get(name)?.value,
        userId,
    );

    await trackMarketingEvent({
        visitorId: attribution.visitorId,
        userId,
        campaignId: id,
        eventType: 'feedback_submitted',
        source: attribution.source,
        medium: attribution.medium,
        campaignName: attribution.campaignName,
        path: `/campaign/${id}/feedback`,
        metadata: {
            rating,
            would_pay: payload.would_pay,
            willing_to_pay_amount_krw: payload.willing_to_pay_amount_krw,
        },
    });

    return NextResponse.json({ success: true });
}
