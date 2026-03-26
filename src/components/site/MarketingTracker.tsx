'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export default function MarketingTracker() {
    const pathname = usePathname();

    useEffect(() => {
        if (!pathname) return;

        const query = typeof window !== 'undefined' ? window.location.search : '';
        const pathWithQuery = `${pathname}${query}`;
        const storageKey = `landy:visit:${pathWithQuery}`;

        try {
            if (sessionStorage.getItem(storageKey)) {
                return;
            }
            sessionStorage.setItem(storageKey, '1');
        } catch {
            // Tracking should never block the app.
        }

        void fetch('/api/marketing/track', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                path: pathWithQuery,
                referrer: document.referrer || null,
                title: document.title || null,
            }),
            keepalive: true,
        }).catch(() => {
            // Tracking should never block the app.
        });
    }, [pathname]);

    return null;
}
