import Link from 'next/link';
import type { ReactNode } from 'react';

import PublicSiteFooter from '@/components/site/PublicSiteFooter';
import PublicSiteHeader from '@/components/site/PublicSiteHeader';
import { getSessionUserId } from '@/lib/session';

interface LegalPageLayoutProps {
    eyebrow: string;
    title: string;
    summary: string;
    lastUpdated: string;
    children: ReactNode;
}

const quickLinks = [
    { href: '/pricing', label: '가격안내' },
    { href: '/terms', label: '서비스약관' },
    { href: '/privacy', label: '개인정보 처리방침' },
    { href: '/refund', label: '환불정책' },
];

export default async function LegalPageLayout({
    eyebrow,
    title,
    summary,
    lastUpdated,
    children,
}: LegalPageLayoutProps) {
    const isLoggedIn = Boolean(await getSessionUserId());

    return (
        <div className="min-h-screen bg-white">
            <PublicSiteHeader />

            <main className="pt-16">
                <section className="relative overflow-hidden border-b border-gray-100 bg-gradient-to-b from-blue-50 via-white to-white">
                    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
                        <span className="inline-flex rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-semibold text-blue-700">
                            {eyebrow}
                        </span>
                        <h1 className="mt-5 max-w-3xl text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl">
                            {title}
                        </h1>
                        <p className="mt-5 max-w-3xl text-lg leading-8 text-gray-600">
                            {summary}
                        </p>
                        <p className="mt-6 text-sm text-gray-500">최종 업데이트: {lastUpdated}</p>
                    </div>
                </section>

                <section className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:px-8">
                    <article className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
                        <div className="prose prose-gray max-w-none prose-headings:scroll-mt-24 prose-headings:text-gray-900 prose-p:text-gray-700 prose-li:text-gray-700">
                            {children}
                        </div>
                    </article>

                    <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
                        <div className="rounded-3xl border border-gray-100 bg-gray-50 p-5">
                            <p className="text-sm font-semibold text-gray-900">정책 바로가기</p>
                            <div className="mt-4 space-y-2">
                                {quickLinks.map((link) => (
                                    <Link
                                        key={link.href}
                                        href={link.href}
                                        className="block rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-700 transition-colors hover:border-gray-300 hover:text-gray-900"
                                    >
                                        {link.label}
                                    </Link>
                                ))}
                            </div>
                        </div>

                        <div className="rounded-3xl border border-blue-100 bg-blue-50 p-5">
                            <p className="text-sm font-semibold text-gray-900">현재 서비스 상태</p>
                            <p className="mt-2 text-sm leading-6 text-gray-600">
                                Landy는 현재 베타 운영 중이며, 정식 출시 전까지 가격과 정책이 조정될 수 있습니다.
                                최신 기준은 이 공개 페이지에서 계속 갱신됩니다.
                            </p>
                            <Link
                                href={isLoggedIn ? '/dashboard' : '/login'}
                                className="mt-4 inline-flex rounded-full bg-gray-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-gray-800"
                            >
                                {isLoggedIn ? '대시보드로 돌아가기' : 'Landy 시작하기'}
                            </Link>
                        </div>
                    </aside>
                </section>
            </main>

            <PublicSiteFooter />
        </div>
    );
}
