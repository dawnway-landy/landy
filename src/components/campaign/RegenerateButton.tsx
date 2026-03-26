'use client';

import { useState } from 'react';
import GeneratingOverlay from './GeneratingOverlay';

export default function RegenerateButton({ campaignId }: { campaignId: string }) {
    const [loading, setLoading] = useState(false);

    const handleRegenerate = async () => {
        if (loading) return;
        if (!confirm('새로운 디자인으로 다시 생성하시겠습니까?')) return;

        setLoading(true);
        try {
            const res = await fetch('/api/campaign/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ campaignId }),
            });

            if (!res.ok) {
                const errData = await res.json().catch(() => ({}));
                throw new Error(errData.error || 'Generation failed');
            }

            window.location.reload();
        } catch (error: unknown) {
            console.error('Regenerate error:', error);
            alert(error instanceof Error ? error.message : '생성에 실패했습니다. 다시 시도해 주세요.');
            setLoading(false);
        }
    };

    return (
        <>
            <GeneratingOverlay isOpen={loading} />
            <button
                onClick={handleRegenerate}
                disabled={loading}
                className={`inline-flex items-center justify-center px-6 py-3 border border-gray-300 rounded-xl 
                    font-medium transition-colors ${loading
                        ? 'bg-gray-100 text-gray-400 cursor-wait'
                        : 'hover:bg-gray-50 text-gray-700 cursor-pointer'
                    }`}
            >
                {loading ? '생성 중...' : '다시 생성하기'}
            </button>
        </>
    );
}
