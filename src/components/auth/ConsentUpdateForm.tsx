'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

type ConsentUpdateFormProps = {
    defaultMarketingConsent: boolean;
};

export default function ConsentUpdateForm({ defaultMarketingConsent }: ConsentUpdateFormProps) {
    const router = useRouter();
    const [termsConsent, setTermsConsent] = useState(true);
    const [privacyConsent, setPrivacyConsent] = useState(true);
    const [marketingConsent, setMarketingConsent] = useState(defaultMarketingConsent);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!termsConsent || !privacyConsent) {
            setError('필수 항목에 모두 동의해 주세요.');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const response = await fetch('/api/user/consent', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    terms_consent: true,
                    privacy_consent: true,
                    marketing_consent: marketingConsent,
                }),
            });

            if (!response.ok) {
                const data = await response.json().catch(() => ({}));
                throw new Error(data.error || '동의 저장에 실패했습니다.');
            }

            router.push('/dashboard');
            router.refresh();
        } catch (submitError) {
            setError(submitError instanceof Error ? submitError.message : '동의 저장에 실패했습니다.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <label className="flex items-start gap-3 rounded-xl border border-gray-200 p-4">
                <input
                    type="checkbox"
                    checked={termsConsent}
                    onChange={(e) => setTermsConsent(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-gray-300"
                />
                <span className="text-sm text-gray-700">
                    <span className="font-semibold text-gray-900">[필수]</span>{' '}
                    <Link href="/terms" target="_blank" className="underline underline-offset-2">
                        서비스 이용약관
                    </Link>
                    에 동의합니다.
                </span>
            </label>

            <label className="flex items-start gap-3 rounded-xl border border-gray-200 p-4">
                <input
                    type="checkbox"
                    checked={privacyConsent}
                    onChange={(e) => setPrivacyConsent(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-gray-300"
                />
                <span className="text-sm text-gray-700">
                    <span className="font-semibold text-gray-900">[필수]</span>{' '}
                    <Link href="/privacy" target="_blank" className="underline underline-offset-2">
                        개인정보 수집·이용 및 처리방침
                    </Link>
                    을 확인하고 동의합니다.
                </span>
            </label>

            <label className="flex items-start gap-3 rounded-xl border border-gray-200 p-4">
                <input
                    type="checkbox"
                    checked={marketingConsent}
                    onChange={(e) => setMarketingConsent(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-gray-300"
                />
                <span className="text-sm text-gray-700">
                    <span className="font-semibold text-gray-900">[선택]</span> 서비스 개선을 위한 분석/마케팅 정보 수집에 동의합니다.
                </span>
            </label>

            <p className="rounded-xl bg-gray-50 px-4 py-3 text-xs leading-5 text-gray-500">
                환불정책은 별도 고지 문서입니다.{' '}
                <Link href="/refund" target="_blank" className="underline underline-offset-2">
                    환불정책 보기
                </Link>
            </p>

            {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {error}
                </div>
            )}

            <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-gray-900 px-4 py-3 text-sm font-semibold text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-400"
            >
                {loading ? '저장 중...' : '동의하고 계속'}
            </button>
        </form>
    );
}
