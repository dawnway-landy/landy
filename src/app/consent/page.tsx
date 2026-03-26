import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import ConsentUpdateForm from '@/components/auth/ConsentUpdateForm';
import BrandMark from '@/components/site/BrandMark';
import { CURRENT_POLICY_VERSION } from '@/lib/policy-version';
import { getSessionUserId } from '@/lib/session';
import { getUserConsentRecord, hasCurrentRequiredConsent } from '@/lib/user-consent';

export const metadata: Metadata = {
    title: '동의 확인 - Landy',
    description: 'Landy 서비스를 계속 이용하려면 현재 약관 및 개인정보 처리 기준을 확인해 주세요.',
};

export default async function ConsentPage() {
    const userId = await getSessionUserId();

    if (!userId) {
        redirect('/login');
    }

    const consent = await getUserConsentRecord(userId);

    if (hasCurrentRequiredConsent(consent)) {
        redirect('/dashboard');
    }

    return (
        <div className="min-h-screen bg-gray-50 px-4 py-10">
            <div className="mx-auto max-w-2xl rounded-3xl border border-gray-100 bg-white p-8 shadow-sm">
                <div className="mb-8 text-center">
                    <div className="mx-auto flex max-w-max items-center gap-2 text-2xl font-bold text-gray-900">
                        <BrandMark size={30} priority />
                        Landy
                    </div>
                    <h1 className="mt-6 text-3xl font-bold text-gray-900">서비스 이용 전 동의 확인</h1>
                    <p className="mt-3 text-sm leading-6 text-gray-600">
                        현재 정책 버전은 <strong>{CURRENT_POLICY_VERSION}</strong>입니다.
                        서비스를 계속 이용하려면 필수 약관과 개인정보 처리 기준을 다시 확인해 주세요.
                    </p>
                </div>

                <ConsentUpdateForm defaultMarketingConsent={Boolean(consent?.marketing_consent)} />
            </div>
        </div>
    );
}
