'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, User } from 'lucide-react';

import BrandMark from '@/components/site/BrandMark';

const navLinks = [
    { name: '대시보드', href: '/dashboard', icon: <LayoutDashboard size={18} /> },
];

const policyLinks = [
    { name: '가격', href: '/pricing' },
    { name: '약관', href: '/terms' },
    { name: '개인정보', href: '/privacy' },
    { name: '환불', href: '/refund' },
];

export default function DashboardHeader() {
    const pathname = usePathname();

    return (
        <nav className="sticky top-0 z-50 border-b border-gray-200 bg-white">
            <div className="w-full px-6 lg:px-12">
                <div className="flex h-16 justify-between">
                    <div className="flex items-center gap-8 border-r border-transparent pr-8 lg:border-gray-100">
                        <Link href="/dashboard" className="flex flex-shrink-0 items-center gap-2 transition-opacity hover:opacity-80">
                            <BrandMark size={28} priority />
                            <span className="text-xl font-bold tracking-tight text-gray-900">Landy</span>
                        </Link>

                        <div className="hidden space-x-1 md:flex">
                            {navLinks.map((link) => {
                                const isActive = pathname.startsWith(link.href) && (link.href !== '/dashboard' || pathname === '/dashboard');
                                return (
                                    <Link
                                        key={link.name}
                                        href={link.href}
                                        className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition-all ${
                                            isActive
                                                ? 'bg-gray-100 text-gray-900'
                                                : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
                                        }`}
                                    >
                                        <span>{link.icon}</span>
                                        {link.name}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <div className="hidden items-center gap-1 lg:flex">
                            {policyLinks.map((link) => (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    className="rounded-lg px-3 py-2 text-xs font-semibold text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-900"
                                >
                                    {link.name}
                                </Link>
                            ))}
                        </div>

                        <Link
                            href="/mypage"
                            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition-all ${
                                pathname.startsWith('/mypage')
                                    ? 'bg-blue-50 text-blue-700'
                                    : 'text-gray-600 hover:bg-gray-100'
                            }`}
                        >
                            <User size={18} />
                            마이페이지
                        </Link>

                        <div className="mx-2 h-6 w-px bg-gray-200"></div>

                        <form action="/api/auth/logout" method="POST">
                            <button
                                type="submit"
                                className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
                                title="로그아웃"
                            >
                                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path>
                                </svg>
                            </button>
                        </form>
                    </div>
                </div>
            </div>

            <div className="flex gap-2 overflow-x-auto border-t border-gray-100 bg-gray-50 px-4 py-2 md:hidden">
                {navLinks.map((link) => {
                    const isActive = pathname.startsWith(link.href) && (link.href !== '/dashboard' || pathname === '/dashboard');
                    return (
                        <Link
                            key={link.name}
                            href={link.href}
                            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold ${
                                isActive
                                    ? 'bg-gray-900 text-white'
                                    : 'border border-gray-200 bg-white text-gray-600'
                            }`}
                        >
                            {link.name}
                        </Link>
                    );
                })}
                {policyLinks.map((link) => (
                    <Link
                        key={link.href}
                        href={link.href}
                        className="whitespace-nowrap rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-600"
                    >
                        {link.name}
                    </Link>
                ))}
            </div>
        </nav>
    );
}
