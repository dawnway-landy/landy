import Link from 'next/link';

import BrandMark from '@/components/site/BrandMark';
import { getSessionUserId } from '@/lib/session';

const navLinks = [
    { href: '/pricing', label: '가격안내' },
    { href: '/terms', label: '서비스약관' },
    { href: '/privacy', label: '개인정보' },
    { href: '/refund', label: '환불정책' },
];

export default async function PublicSiteHeader() {
    const isLoggedIn = Boolean(await getSessionUserId());
    const homeHref = isLoggedIn ? '/dashboard' : '/';

    return (
        <header className="fixed z-50 w-full border-b border-gray-100 bg-white/85 backdrop-blur-md">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                <Link href={homeHref} className="flex items-center gap-2 transition-opacity hover:opacity-80">
                    <BrandMark size={28} priority />
                    <span className="text-xl font-bold tracking-tight text-gray-900">Landy</span>
                </Link>

                <div className="hidden items-center gap-6 lg:flex">
                    {navLinks.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            className="text-sm font-medium text-gray-500 transition-colors hover:text-gray-900"
                        >
                            {link.label}
                        </Link>
                    ))}
                </div>

                <div className="flex items-center gap-3">
                    {isLoggedIn ? (
                        <>
                            <Link href="/dashboard" className="text-sm font-medium text-gray-500 transition-colors hover:text-gray-900">
                                대시보드
                            </Link>
                            <Link
                                href="/mypage"
                                className="inline-flex items-center justify-center rounded-full border border-transparent bg-gray-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-gray-800"
                            >
                                마이페이지
                            </Link>
                        </>
                    ) : (
                        <>
                            <Link href="/login" className="text-sm font-medium text-gray-500 transition-colors hover:text-gray-900">
                                로그인
                            </Link>
                            <Link
                                href="/login"
                                className="inline-flex items-center justify-center rounded-full border border-transparent bg-gray-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-gray-800"
                            >
                                시작하기
                            </Link>
                        </>
                    )}
                </div>
            </div>

            <div className="border-t border-gray-100 bg-white/90 px-4 py-2 lg:hidden">
                <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto">
                    {navLinks.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            className="whitespace-nowrap rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-600"
                        >
                            {link.label}
                        </Link>
                    ))}
                </div>
            </div>
        </header>
    );
}
