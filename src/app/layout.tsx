import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';

import MarketingTracker from '@/components/site/MarketingTracker';

import './globals.css';

const geistSans = Geist({
    variable: '--font-geist-sans',
    subsets: ['latin'],
});

const geistMono = Geist_Mono({
    variable: '--font-geist-mono',
    subsets: ['latin'],
});

export const metadata: Metadata = {
    title: 'Landy - AI Landing Page Builder',
    description: 'Create professional landing pages in minutes with AI',
    icons: {
        icon: [
            { url: '/favicon.ico?v=20260326', type: 'image/x-icon' },
        ],
        shortcut: '/favicon.ico?v=20260326',
        apple: '/images/Dawnway_Symbol.png?v=20260326',
    },
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="ko">
            <head>
                {process.env.NEXT_PUBLIC_GA_ID && (
                    <>
                        <script async src={`https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_GA_ID}`}></script>
                        <script
                            dangerouslySetInnerHTML={{
                                __html: `
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  gtag('js', new Date());
                  gtag('config', '${process.env.NEXT_PUBLIC_GA_ID}', {
                    page_path: window.location.pathname,
                  });
                `,
                            }}
                        />
                    </>
                )}
            </head>
            <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
                <MarketingTracker />
                {children}
            </body>
        </html>
    );
}
