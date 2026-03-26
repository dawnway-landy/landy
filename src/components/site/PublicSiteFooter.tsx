import Link from 'next/link';

const footerLinks = [
    { href: '/pricing', label: '가격안내' },
    { href: '/terms', label: '서비스약관' },
    { href: '/privacy', label: '개인정보 처리방침' },
    { href: '/refund', label: '환불정책' },
];

export default function PublicSiteFooter() {
    return (
        <footer className="border-t border-gray-100 bg-white py-12">
            <div className="mx-auto flex max-w-7xl flex-col items-center px-4 text-center sm:px-6 lg:px-8">
                <div className="mb-4 flex flex-wrap items-center justify-center gap-3 text-sm text-gray-400">
                    {footerLinks.map((link, index) => (
                        <div key={link.href} className="flex items-center gap-3">
                            <Link href={link.href} className="transition-colors hover:text-gray-600">
                                {link.label}
                            </Link>
                            {index < footerLinks.length - 1 ? <span>|</span> : null}
                        </div>
                    ))}
                </div>
                <p className="max-w-2xl text-sm text-gray-400">
                    Landy는 Dawnway가 운영하는 AI 랜딩페이지 제작 서비스입니다. 현재는 베타 운영 단계이며,
                    정식 출시 전까지 정책과 안내 문구가 업데이트될 수 있습니다.
                </p>
                <p className="mt-3 text-sm text-gray-400">&copy; {new Date().getFullYear()} Landy. All rights reserved.</p>
            </div>
        </footer>
    );
}
