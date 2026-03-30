import Link from 'next/link';
import { AlertCircle, FolderOpen, Gift, Hand, Sparkles } from 'lucide-react';

import CampaignCard from '@/components/campaign/CampaignCard';
import { BETA_APPROVAL_REQUIRED_MESSAGE, MVP_BETA_FREE_MODE } from '@/lib/mvp';
import { getSessionUserId } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabase/admin';

async function getUserAndCampaigns() {
    const userId = await getSessionUserId();

    if (!userId) return { user: null, campaigns: [] };

    const [userRes, campaignsRes] = await Promise.all([
        supabaseAdmin.from('users').select('*').eq('id', userId).single(),
        supabaseAdmin.from('campaigns').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    ]);

    return {
        user: userRes.data,
        campaigns: campaignsRes.data || [],
    };
}

export default async function DashboardPage() {
    const { user, campaigns } = await getUserAndCampaigns();

    if (!user) {
        return null;
    }

    const primaryCampaign = campaigns[0];
    const hasCampaign = campaigns.length > 0;
    const canCreateCampaign = user.is_beta_approved === true;
    const primaryActionHref = hasCampaign ? `/campaign/${primaryCampaign.id}/preview` : (canCreateCampaign ? '/campaign/new' : '/dashboard');
    const primaryActionLabel = hasCampaign ? '기존 프로젝트 이어서 작업하기' : canCreateCampaign ? '+ 새 랜딩페이지 만들기' : '베타 승인 대기 중';
    const freeGenerationAvailable = MVP_BETA_FREE_MODE || !user.free_generation_used;

    return (
        <div className="mx-auto max-w-6xl px-4 py-8">
            <div className="mb-8">
                <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900">
                    <Hand className="text-yellow-500" size={28} />
                    안녕하세요, {user.github_username}님
                </h1>
                <p className="mt-2 text-gray-600">이번 주 베타 테스트를 위한 프로젝트 현황을 확인하고 바로 이어서 작업해 보세요.</p>
            </div>

            {!canCreateCampaign && !hasCampaign && (
                <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                    <div className="flex items-start gap-2">
                        <AlertCircle size={18} className="mt-0.5 shrink-0" />
                        <div>
                            <p className="font-semibold">베타 승인 대기 중입니다.</p>
                            <p className="mt-1">{BETA_APPROVAL_REQUIRED_MESSAGE}</p>
                        </div>
                    </div>
                </div>
            )}

            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                <Link
                    href={primaryActionHref}
                    className={`inline-flex items-center gap-2 rounded-lg px-6 py-3 text-white shadow-sm transition-colors ${
                        canCreateCampaign || hasCampaign ? 'bg-gray-900 hover:bg-gray-800' : 'cursor-default bg-gray-400'
                    }`}
                    aria-disabled={!canCreateCampaign && !hasCampaign}
                >
                    <span>{primaryActionLabel}</span>
                </Link>

                <div className="flex flex-wrap items-center gap-2">
                    {freeGenerationAvailable && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-sm font-medium text-green-700">
                            <Gift size={16} />
                            {MVP_BETA_FREE_MODE ? '베타 기간 무료 이용 중' : '무료 생성 1회 가능'}
                        </span>
                    )}
                    {hasCampaign && (
                        <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
                            베타 제한: 계정당 프로젝트 1개
                        </span>
                    )}
                </div>
            </div>

            <div>
                <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-gray-900">
                    <span className="flex items-center gap-2">
                        <FolderOpen size={20} className="text-blue-500" />
                        내 프로젝트
                    </span>
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-sm font-normal text-gray-500">
                        {campaigns.length}
                    </span>
                </h2>

                {campaigns.length === 0 ? (
                    <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50 py-20 text-center">
                        <div className="mb-4 flex justify-center text-blue-500">
                            <Sparkles size={40} />
                        </div>
                        <h3 className="mb-2 text-lg font-medium text-gray-900">아직 만든 랜딩페이지가 없어요</h3>
                        <p className="mb-6 text-gray-500">첫 프로젝트를 만들면 이후에는 그 프로젝트를 계속 수정하고 배포할 수 있습니다.</p>
                        {canCreateCampaign ? (
                            <Link href="/campaign/new" className="font-medium text-blue-600 hover:underline">
                                지금 만들기 &rarr;
                            </Link>
                        ) : (
                            <p className="font-medium text-amber-700">관리자 승인 후 프로젝트 생성을 시작할 수 있습니다.</p>
                        )}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {campaigns.map((campaign) => (
                            <CampaignCard key={campaign.id} campaign={campaign} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
