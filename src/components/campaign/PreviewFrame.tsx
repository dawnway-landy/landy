'use client';

import { normalizeLegacyBranding } from '@/lib/branding';

interface PreviewFrameProps {
    html: string | null;
}

export default function PreviewFrame({ html }: PreviewFrameProps) {
    if (!html) {
        return (
            <div className="flex flex-col items-center justify-center p-12 text-center text-gray-500 bg-gray-50 rounded-lg min-h-[400px]">
                <div className="text-4xl mb-4">⏳</div>
                <p className="text-lg font-medium">아직 생성된 결과물이 없습니다.</p>
                <p className="text-sm mt-2">AI 생성을 요청하거나 잠시 기다려주세요.</p>
            </div>
        );
    }

    const normalizedHtml = normalizeLegacyBranding(html) || html;

    return (
        <div className="relative w-full h-[600px] border border-gray-200 rounded-b-lg overflow-hidden bg-white">
            <iframe
                srcDoc={normalizedHtml}
                className="w-full h-full border-0"
                sandbox="allow-scripts"
                title="Landing Page Preview"
            />
        </div>
    );
}
