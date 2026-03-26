'use client';

import { use, useState } from 'react';
import { CreditCard, Rocket } from 'lucide-react';

import { BETA_FREE_MODE_MESSAGE, MVP_BETA_FREE_MODE } from '@/lib/mvp';

export default function PaymentPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = use(params);
    const [loading, setLoading] = useState(false);

    const handleContinue = async () => {
        setLoading(true);

        try {
            if (MVP_BETA_FREE_MODE) {
                window.location.href = `/campaign/${id}/builder`;
                return;
            }

            alert('상업 결제는 아직 활성화되지 않았습니다. Paddle 연동 후 다시 오픈할 예정입니다.');
            setLoading(false);
        } catch (error) {
            console.error('Payment page flow failed:', error);
            alert('이동 처리에 실패했습니다. 다시 시도해 주세요.');
            setLoading(false);
        }
    };

    return (
        <div className="mx-auto max-w-md px-4 py-16">
            <div className="mb-8 text-center">
                <h1 className="mb-2 flex items-center justify-center gap-2 text-3xl font-bold">
                    <CreditCard size={32} />
                    {MVP_BETA_FREE_MODE ? '베타 이용 안내' : '결제 준비 중'}
                </h1>
                <p className="text-gray-500">
                    {MVP_BETA_FREE_MODE
                        ? '현재는 결제 없이 바로 빌더로 이동할 수 있습니다.'
                        : '정식 결제는 Paddle 연동 이후 오픈할 예정입니다.'}
                </p>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-8 shadow-lg">
                <div className="mb-6 flex items-center justify-between">
                    <span className="font-medium text-gray-600">이용 항목</span>
                    <span className="font-bold text-gray-900">
                        {MVP_BETA_FREE_MODE ? '베타 무료 이용' : '상업 결제 준비 중'}
                    </span>
                </div>

                <div className="mb-8 flex items-center justify-between border-b border-gray-100 pb-8">
                    <span className="font-medium text-gray-600">현재 상태</span>
                    <div className="text-right">
                        <span className={`text-3xl font-bold ${MVP_BETA_FREE_MODE ? 'text-blue-600' : 'text-amber-600'}`}>
                            {MVP_BETA_FREE_MODE ? '무료 (Beta)' : 'Coming Soon'}
                        </span>
                    </div>
                </div>

                <ul className="mb-8 space-y-3">
                    <li className="flex items-center gap-3 text-sm text-gray-600">
                        <svg className="h-5 w-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                        </svg>
                        빌더에서 텍스트, 이미지, SEO를 자유롭게 수정
                    </li>
                    <li className="flex items-center gap-3 text-sm text-gray-600">
                        <svg className="h-5 w-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                        </svg>
                        GitHub Pages 배포 가능
                    </li>
                    <li className="flex items-center gap-3 text-sm text-gray-600">
                        <svg className="h-5 w-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                        </svg>
                        {MVP_BETA_FREE_MODE ? BETA_FREE_MODE_MESSAGE : '정식 결제 전까지는 베타 운영 정책이 우선 적용됩니다.'}
                    </li>
                </ul>

                <button
                    onClick={handleContinue}
                    disabled={loading}
                    className="w-full rounded-xl bg-blue-600 py-4 text-lg font-bold text-white shadow-lg transition-all hover:scale-[1.02] hover:bg-blue-700 disabled:bg-gray-400"
                >
                    {loading ? (
                        '이동 준비 중...'
                    ) : MVP_BETA_FREE_MODE ? (
                        <span className="inline-flex items-center gap-2">
                            <Rocket size={18} />
                            무료로 빌더 열기
                        </span>
                    ) : (
                        'Paddle 결제 준비 중'
                    )}
                </button>

                <p className="mt-4 text-center text-xs text-gray-400">
                    {MVP_BETA_FREE_MODE
                        ? '베타 종료 전까지는 별도 결제 없이 테스트 참여가 가능합니다.'
                        : '결제 오픈 시 가격, 약관, 환불 정책이 함께 안내됩니다.'}
                </p>
            </div>
        </div>
    );
}
