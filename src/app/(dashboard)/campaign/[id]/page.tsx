import { redirect } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { canOpenBuilder } from '@/lib/mvp';
import { getSessionUserId } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function CampaignPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    const userId = await getSessionUserId();

    if (!userId) {
        redirect('/login');
    }

    const { data: campaign, error } = await supabaseAdmin
        .from('campaigns')
        .select('status')
        .eq('id', id)
        .eq('user_id', userId)
        .single();

    if (error || !campaign) {
        redirect('/dashboard');
    }

    if (canOpenBuilder(campaign.status)) {
        redirect(`/campaign/${id}/builder`);
    }

    redirect(`/campaign/${id}/preview`);
}
