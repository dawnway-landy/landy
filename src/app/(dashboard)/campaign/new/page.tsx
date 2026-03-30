import { redirect } from 'next/navigation';
import { Lightbulb } from 'lucide-react';

import CampaignForm from '@/components/campaign/CampaignForm';
import { getSessionUserId } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabase/admin';

async function getCampaignCreationState(userId: string) {
    const [{ data: campaigns }, { data: user }] = await Promise.all([
        supabaseAdmin
            .from('campaigns')
            .select('id')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(1),
        supabaseAdmin
            .from('users')
            .select('beta_project_created, is_beta_approved')
            .eq('id', userId)
            .single(),
    ]);

    return {
        existingCampaignId: campaigns?.[0]?.id ?? null,
        hasCreatedProject: user?.beta_project_created === true,
        isBetaApproved: user?.is_beta_approved === true,
    };
}

export default async function NewCampaignPage() {
    const userId = await getSessionUserId();

    if (!userId) {
        redirect('/login');
    }

    const { existingCampaignId, hasCreatedProject, isBetaApproved } = await getCampaignCreationState(userId);
    if (existingCampaignId) {
        redirect(`/campaign/${existingCampaignId}/preview`);
    }
    if (hasCreatedProject) {
        redirect('/dashboard');
    }
    if (!isBetaApproved) {
        redirect('/dashboard');
    }

    return (
        <div className="mx-auto max-w-4xl px-4 py-8">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">새 랜딩페이지 만들기</h1>
                <p className="mt-2 text-gray-600">
                    비즈니스 정보를 입력하면 AI가 빠르게 초안을 만들고, 이후 빌더에서 바로 수정할 수 있습니다.
                </p>
            </div>

            <CampaignForm />

            <div className="mt-8 space-y-2 text-center text-sm text-gray-500">
                <p className="flex items-center justify-center gap-1.5">
                    <Lightbulb size={16} className="text-yellow-500" />
                    입력한 정보는 이후에도 빌더에서 계속 수정할 수 있습니다.
                </p>
                <p className="flex items-center justify-center gap-1.5">
                    <Lightbulb size={16} className="text-yellow-500" />
                    베타 기간에는 계정당 프로젝트 1개만 생성할 수 있습니다.
                </p>
            </div>
        </div>
    );
}
