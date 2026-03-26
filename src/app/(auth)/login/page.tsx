import Link from 'next/link';
import type { Metadata } from 'next';

import LoginConsentButton from '@/components/auth/LoginConsentButton';
import LoginGuide from '@/components/auth/LoginGuide';
import BrandMark from '@/components/site/BrandMark';

export const metadata: Metadata = {
    title: '로그인 - Landy',
};

export default async function LoginPage({
    searchParams,
}: {
    searchParams?: Promise<{ error?: string }>;
}) {
    const resolvedSearchParams = searchParams ? await searchParams : undefined;
    const error = resolvedSearchParams?.error;

    return (
        <div className="sm:mx-auto sm:w-full sm:max-w-xl">
            <div className="mb-8 text-center">
                <h1 className="m-auto flex max-w-max items-center justify-center gap-2 text-3xl font-bold text-gray-900">
                    <BrandMark size={32} priority />
                    <span>Landy</span>
                </h1>
                <p className="mt-2 text-gray-600">3분 만에 AI 랜딩페이지를 만들고 바로 배포해보세요.</p>
            </div>

            <div className="bg-white px-4 py-8 shadow sm:rounded-lg sm:px-10">
                <LoginConsentButton error={error} />

                <div className="mt-6">
                    <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-gray-300" />
                        </div>
                        <div className="relative flex justify-center text-sm">
                            <span className="bg-white px-2 text-gray-500">GitHub 계정이 없으신가요?</span>
                        </div>
                    </div>

                    <div className="mt-6 text-center">
                        <Link href="/github-guide" className="font-medium text-blue-600 hover:text-blue-500 hover:underline">
                            1분 만에 GitHub 가입하기 &rarr;
                        </Link>
                    </div>
                </div>

                <div className="mt-8 rounded-2xl border border-gray-100 bg-gray-50 p-4">
                    <p className="text-xs font-semibold text-gray-900">정책 안내</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                        <Link href="/pricing" className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700">
                            가격 안내
                        </Link>
                        <Link href="/terms" className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700">
                            서비스 약관
                        </Link>
                        <Link href="/privacy" className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700">
                            개인정보처리방침
                        </Link>
                        <Link href="/refund" className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700">
                            환불정책
                        </Link>
                    </div>
                </div>
            </div>

            <LoginGuide />
        </div>
    );
}
