import Link from 'next/link';
import { PartyPopper, PenTool, Rocket, Sparkles } from 'lucide-react';

import HistoryViewer from '@/components/campaign/HistoryViewer';
import RegenerateButton from '@/components/campaign/RegenerateButton';
import { BETA_FREE_MODE_MESSAGE, MVP_BETA_FREE_MODE } from '@/lib/mvp';
import { getSessionUserId } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabase/admin';

async function getCampaign(id: string, userId: string) {
    const { data: campaign } = await supabaseAdmin
        .from('campaigns')
        .select('*')
        .eq('id', id)
        .eq('user_id', userId)
        .single();

    return campaign;
}

export default async function PreviewPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    const userId = await getSessionUserId();

    if (!userId) return null;

    const campaign = await getCampaign(id, userId);

    if (!campaign) {
        return (
            <div className="mx-auto max-w-4xl py-12 text-center">
                <h2 className="text-2xl font-bold text-gray-900">캠페인을 찾을 수 없습니다.</h2>
                <Link href="/dashboard" className="mt-4 inline-block text-blue-600 hover:underline">
                    대시보드로 돌아가기
                </Link>
            </div>
        );
    }

    const isPublished = campaign.status === 'published';
    const histories = isPublished ? [] : (campaign.business_info?.histories || []);

    return (
        <div className="mx-auto max-w-6xl px-4 py-8">
            <div className="mb-6 flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
                <div>
                    <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900">
                        <Sparkles size={24} className="text-yellow-500" />
                        {campaign.name}
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-sm font-normal text-gray-500">
                            {campaign.status}
                        </span>
                    </h1>
                    <p className="mt-1 text-gray-500">
                        생성된 랜딩페이지를 확인하고 다음 단계로 진행해 주세요.
                        {!isPublished && ' 여러 번 생성했다면 이전 히스토리도 다시 볼 수 있습니다.'}
                    </p>
                </div>

                <div className="flex gap-3">
                    <Link
                        href="/dashboard"
                        className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium transition-colors hover:bg-gray-50"
                    >
                        목록으로
                    </Link>
                </div>
            </div>

            <div className="mb-8 overflow-hidden rounded-lg border border-gray-200 shadow-lg md:mx-0 -mx-4">
                <div className="flex items-center gap-2 border-b border-gray-200 bg-gray-100 px-4 py-2">
                    <div className="flex gap-1.5">
                        <div className="h-3 w-3 rounded-full bg-red-400" />
                        <div className="h-3 w-3 rounded-full bg-yellow-400" />
                        <div className="h-3 w-3 rounded-full bg-green-400" />
                    </div>
                    <div className="flex-1 pr-12 text-center">
                        <span className="rounded-md bg-white px-3 py-1 font-mono text-xs text-gray-500 shadow-sm">
                            {campaign.published_url ? campaign.published_url.replace(/^https?:\/\//, '') : campaign.slug}
                        </span>
                    </div>
                </div>

                <HistoryViewer
                    campaignId={campaign.id}
                    currentHtml={campaign.preview_html || campaign.html_content}
                    histories={histories}
                />
            </div>

            <div className="mx-auto max-w-3xl space-y-6 pb-12 text-center">
                {isPublished ? (
                    <div className="rounded-2xl border border-green-100 bg-white p-8 shadow-sm">
                        <h3 className="mb-2 flex items-center justify-center text-xl font-bold text-gray-900">
                            배포가 완료되었습니다
                            <PartyPopper size={24} className="ml-2 text-green-500" />
                        </h3>
                        <p className="mb-6 text-gray-500">
                            이제 빌더에서 내용을 수정해 다시 배포할 수 있고, 실제 사용 경험에 대한 설문도 남길 수 있습니다.
                        </p>

                        <div className="flex flex-col justify-center gap-3 sm:flex-row">
                            <Link
                                href={`/campaign/${campaign.id}/builder`}
                                className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-8 py-3 text-lg font-bold text-white shadow-lg transition-colors hover:bg-blue-700"
                            >
                                <PenTool size={20} className="mr-2" />
                                빌더로 이동
                            </Link>
                            <Link
                                href={`/campaign/${campaign.id}/feedback`}
                                className="inline-flex items-center justify-center rounded-xl border border-gray-300 px-8 py-3 text-lg font-bold text-gray-700 transition-colors hover:bg-gray-50"
                            >
                                베타 설문 남기기
                            </Link>
                        </div>
                    </div>
                ) : (
                    <div className="rounded-2xl border border-gray-100 bg-white p-8 shadow-sm">
                        <h3 className="mb-2 text-xl font-bold text-gray-900">마음에 드시나요?</h3>
                        <p className="mb-6 text-gray-500">
                            {MVP_BETA_FREE_MODE ? BETA_FREE_MODE_MESSAGE : '지금 결제하고 빌더에서 자유롭게 수정한 뒤 배포해 보세요.'}
                        </p>

                        <div className="flex flex-col justify-center gap-4 sm:flex-row">
                            <Link
                                href={MVP_BETA_FREE_MODE ? `/campaign/${campaign.id}/builder` : `/campaign/${campaign.id}/payment`}
                                className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-8 py-3 text-lg font-bold text-white shadow-lg transition-colors hover:bg-blue-700"
                            >
                                <Rocket size={20} className="mr-2" />
                                {MVP_BETA_FREE_MODE ? '무료로 빌더 열기' : '결제하고 빌더로 이동하기'}
                            </Link>
                            <RegenerateButton campaignId={campaign.id} />
                        </div>

                        <p className="mt-6 rounded-lg border border-yellow-200 bg-yellow-50 p-4 text-lg font-bold text-gray-800">
                            빌더 화면에서 텍스트와 이미지를 마음껏 수정할 수 있습니다.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
