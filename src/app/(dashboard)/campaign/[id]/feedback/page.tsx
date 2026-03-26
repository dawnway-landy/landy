import Link from 'next/link';
import { redirect } from 'next/navigation';

import BetaFeedbackForm from '@/components/campaign/BetaFeedbackForm';
import { getSessionUserId } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabase/admin';

async function getFeedbackPageData(id: string, userId: string) {
    const [campaignRes, feedbackRes] = await Promise.all([
        supabaseAdmin
            .from('campaigns')
            .select('id, name, status, published_url')
            .eq('id', id)
            .eq('user_id', userId)
            .single(),
        supabaseAdmin
            .from('beta_feedback')
            .select('rating, best_part, biggest_issue, would_pay, willing_to_pay_amount_krw, additional_feedback')
            .eq('campaign_id', id)
            .eq('user_id', userId)
            .maybeSingle(),
    ]);

    return {
        campaign: campaignRes.data,
        feedback: feedbackRes.data,
    };
}

export default async function CampaignFeedbackPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    const userId = await getSessionUserId();

    if (!userId) {
        redirect('/login');
    }

    const { campaign, feedback } = await getFeedbackPageData(id, userId);

    if (!campaign) {
        return (
            <div className="mx-auto max-w-3xl px-4 py-12">
                <div className="rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-sm">
                    <h1 className="text-2xl font-bold text-gray-900">프로젝트를 찾을 수 없습니다.</h1>
                    <p className="mt-3 text-sm text-gray-500">삭제되었거나 접근 권한이 없는 프로젝트일 수 있습니다.</p>
                    <Link href="/dashboard" className="mt-6 inline-flex rounded-xl bg-gray-900 px-5 py-3 text-sm font-bold text-white">
                        대시보드로 돌아가기
                    </Link>
                </div>
            </div>
        );
    }

    if (campaign.status !== 'published') {
        return (
            <div className="mx-auto max-w-3xl px-4 py-12">
                <div className="rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-sm">
                    <h1 className="text-2xl font-bold text-gray-900">배포 완료 후 설문에 참여할 수 있습니다.</h1>
                    <p className="mt-3 text-sm text-gray-500">
                        이 설문은 실제 공개된 페이지 경험을 기준으로 받습니다. 먼저 프로젝트를 배포해 주세요.
                    </p>
                    <div className="mt-6 flex justify-center gap-3">
                        <Link href={`/campaign/${campaign.id}/builder`} className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white">
                            빌더로 이동
                        </Link>
                        <Link href={`/campaign/${campaign.id}/preview`} className="rounded-xl border border-gray-300 px-5 py-3 text-sm font-bold text-gray-700">
                            미리보기로 이동
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-4xl px-4 py-10">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <p className="text-sm font-semibold text-blue-600">Landy Beta Survey</p>
                    <h1 className="mt-2 text-3xl font-bold text-gray-900">배포 후 설문조사</h1>
                    <p className="mt-2 text-sm text-gray-500">
                        배포된 페이지를 실제로 확인한 뒤 느낀 점을 남겨 주세요. 응답은 제품 개선과 가격 판단에 직접 반영됩니다.
                    </p>
                </div>
                <Link
                    href={campaign.published_url || `/campaign/${campaign.id}/preview`}
                    target={campaign.published_url ? '_blank' : undefined}
                    className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
                >
                    배포 페이지 다시 보기
                </Link>
            </div>

            <BetaFeedbackForm
                campaignId={campaign.id}
                campaignName={campaign.name}
                initialFeedback={feedback}
            />
        </div>
    );
}
