import type { Metadata } from 'next';
import Link from 'next/link';
import { BadgeCheck, Clock3, Globe2, ShieldCheck, Sparkles, Wand2 } from 'lucide-react';

import PublicSiteFooter from '@/components/site/PublicSiteFooter';
import PublicSiteHeader from '@/components/site/PublicSiteHeader';
import { getSessionUserId } from '@/lib/session';

export const metadata: Metadata = {
    title: '가격안내 - Landy',
    description: 'Landy의 현재 베타 가격 정책과 정식 출시 전 안내를 확인할 수 있습니다.',
};

const includedItems = [
    'AI 랜딩페이지 초안 생성',
    '빌더에서 텍스트, 색상, 이미지, SEO 수정',
    'GitHub Pages 배포',
    '구글 SEO 연동 가이드',
    '구글 시트 폼 연동 가이드',
];

const betaNotes = [
    '현재는 오픈 베타 기간이라 핵심 기능을 무료로 제공합니다.',
    '베타 기간에는 정책 검증을 위해 기능 제한이나 사용 조건이 바뀔 수 있습니다.',
    '정식 유료 출시 전에는 실제 결제가 발생하지 않습니다.',
];

const futureNotes = [
    '정식 출시 시에는 페이지 제작 비용, 배포 비용, 사용 기간 조건이 별도로 안내될 수 있습니다.',
    '가격은 베타 피드백과 실제 운영 비용을 반영해 확정됩니다.',
    '결제 도입 시 가격 페이지와 결제 화면, 환불정책이 함께 업데이트됩니다.',
];

export default async function PricingPage() {
    const isLoggedIn = Boolean(await getSessionUserId());

    return (
        <div className="min-h-screen bg-white">
            <PublicSiteHeader />

            <main className="pt-16">
                <section className="relative overflow-hidden border-b border-gray-100 bg-gradient-to-b from-blue-50 via-white to-white">
                    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
                        <span className="inline-flex rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-semibold text-blue-700">
                            Pricing
                        </span>
                        <h1 className="mt-5 max-w-3xl text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl">
                            Landy 가격안내
                        </h1>
                        <p className="mt-5 max-w-3xl text-lg leading-8 text-gray-600">
                            현재 Landy는 베타 운영 중이며, 정식 출시 전까지 핵심 기능을 무료로 제공합니다.
                            유료 정책이 확정되면 이 페이지에서 가장 먼저 공개합니다.
                        </p>
                    </div>
                </section>

                <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
                        <div className="space-y-8">
                            <div className="rounded-3xl border border-blue-100 bg-gradient-to-br from-blue-600 to-indigo-700 p-8 text-white shadow-xl">
                                <div className="flex items-center gap-2 text-sm font-semibold text-blue-100">
                                    <Sparkles size={18} />
                                    Open Beta
                                </div>
                                <div className="mt-4 flex items-end gap-3">
                                    <span className="text-5xl font-black">무료</span>
                                    <span className="pb-2 text-sm text-blue-100">현재 베타 정책</span>
                                </div>
                                <p className="mt-4 max-w-2xl text-sm leading-7 text-blue-50">
                                    지금은 결제보다 제품 검증과 사용자 피드백 수집을 우선하고 있습니다.
                                    베타 기간에는 생성, 수정, 배포 흐름을 무료로 체험할 수 있습니다.
                                </p>
                                <div className="mt-6 flex flex-wrap gap-3">
                                    <Link
                                        href={isLoggedIn ? '/dashboard' : '/login'}
                                        className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-gray-900 transition-colors hover:bg-gray-100"
                                    >
                                        {isLoggedIn ? '대시보드로 이동' : '베타 사용 시작하기'}
                                    </Link>
                                    <Link
                                        href="/terms"
                                        className="rounded-full border border-white/30 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                                    >
                                        서비스약관 보기
                                    </Link>
                                </div>
                            </div>

                            <div className="grid gap-6 md:grid-cols-2">
                                <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
                                    <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                                        <BadgeCheck size={18} className="text-green-500" />
                                        현재 포함 기능
                                    </div>
                                    <div className="mt-5 space-y-3">
                                        {includedItems.map((item) => (
                                            <div key={item} className="flex items-start gap-3 rounded-2xl bg-gray-50 px-4 py-3 text-sm text-gray-700">
                                                <ShieldCheck size={18} className="mt-0.5 shrink-0 text-blue-600" />
                                                <span>{item}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
                                    <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                                        <Clock3 size={18} className="text-amber-500" />
                                        베타 안내
                                    </div>
                                    <div className="mt-5 space-y-3">
                                        {betaNotes.map((item) => (
                                            <div key={item} className="flex items-start gap-3 rounded-2xl bg-gray-50 px-4 py-3 text-sm text-gray-700">
                                                <Wand2 size={18} className="mt-0.5 shrink-0 text-indigo-600" />
                                                <span>{item}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-3xl border border-gray-100 bg-gray-50 p-8">
                                <h2 className="text-2xl font-bold text-gray-900">정식 출시 후 가격 정책</h2>
                                <div className="mt-4 space-y-4 text-sm leading-7 text-gray-700">
                                    {futureNotes.map((item) => (
                                        <p key={item}>{item}</p>
                                    ))}
                                    <p>
                                        현재 이 페이지는 Paddle 심사 및 공개 안내를 위해 항상 로그인 없이 접근 가능하게 유지됩니다.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start">
                            <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
                                <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                                    <Globe2 size={18} className="text-blue-600" />
                                    공개 정책 페이지
                                </div>
                                <div className="mt-4 space-y-3 text-sm leading-6 text-gray-600">
                                    <p>가격안내, 서비스약관, 개인정보 처리방침, 환불정책은 모두 공개 URL로 운영됩니다.</p>
                                    <p>정식 가격이 확정되면 이 페이지와 실제 결제 흐름을 함께 갱신합니다.</p>
                                </div>
                            </div>

                            <div className="rounded-3xl border border-blue-100 bg-blue-50 p-6">
                                <p className="text-sm font-semibold text-gray-900">다른 정책 확인</p>
                                <div className="mt-4 space-y-2">
                                    <Link href="/terms" className="block rounded-2xl bg-white px-4 py-3 text-sm font-medium text-gray-700">
                                        서비스약관 보기
                                    </Link>
                                    <Link href="/privacy" className="block rounded-2xl bg-white px-4 py-3 text-sm font-medium text-gray-700">
                                        개인정보 처리방침 보기
                                    </Link>
                                    <Link href="/refund" className="block rounded-2xl bg-white px-4 py-3 text-sm font-medium text-gray-700">
                                        환불정책 보기
                                    </Link>
                                </div>
                            </div>
                        </aside>
                    </div>
                </section>
            </main>

            <PublicSiteFooter />
        </div>
    );
}
