'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import PreviewFrame from './PreviewFrame';
import { Sparkles, AlertTriangle } from 'lucide-react';

interface HistoryViewerProps {
    campaignId: string;
    currentHtml: string | null;
    histories: Array<{ html: string; createdAt: string }>;
}

export default function HistoryViewer({ campaignId, currentHtml, histories }: HistoryViewerProps) {
    const router = useRouter();
    const [selectedIndex, setSelectedIndex] = useState<number>(0);
    const [isRestoring, setIsRestoring] = useState(false);

    // 저장된 히스토리가 없으면 현재 HTML 표시
    const activeHtml = (histories && histories.length > 0)
        ? histories[selectedIndex]?.html
        : currentHtml;

    // 현재 선택된 버전이 최신(인데덱스 0)인지 확인
    const isCurrent = selectedIndex === 0;

    const handleRestore = async () => {
        if (!activeHtml) return;
        setIsRestoring(true);
        try {
            const res = await fetch(`/api/campaign/${campaignId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    html_content: activeHtml,
                    preview_html: activeHtml,
                }),
            });

            if (res.ok) {
                // 복원이 성공하면 현재 HTML 자체를 서버에 반영했으므로, 
                // 새로고침하면 복원된 걸로 보이게 됩니다. (generate/route.ts를 다시 태우지 않는 한 history 배열 자체는 그대로임)
                // 만약 이 복원된 HTML을 새로운 history [0]으로 밀어넣고 싶다면, 백엔드 로직 수정이 조금 더 필요합니다만 현재로선 충분합니다.
                alert('해당 버전이 실시간 미리보기/배포될 결과물로 복원되었습니다!');
                setSelectedIndex(0); // 강제로 0으로 보내거나, 아니면 페이지 리프레시
                router.refresh();
            } else {
                alert('복원 중 오류가 발생했습니다.');
            }
        } catch (error) {
            console.error('Failed to restore history', error);
            alert('복원 중 오류가 발생했습니다.');
        } finally {
            setIsRestoring(false);
        }
    };

    return (
        <div className="w-full">
            {/* 상단: 히스토리 버전 선택 탭 */}
            {histories && histories.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4 justify-center bg-gray-50 p-3 rounded-lg border border-gray-100">
                    {histories.map((history, idx) => {
                        const dateObj = new Date(history.createdAt);
                        const timeStr = dateObj.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });

                        return (
                            <button
                                key={idx}
                                onClick={() => setSelectedIndex(idx)}
                                className={`px-4 py-2 text-sm font-semibold rounded-full transition-all shadow-sm ${selectedIndex === idx
                                    ? 'bg-indigo-600 text-white border-2 border-indigo-700'
                                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-100'
                                    }`}
                            >
                                {idx === 0 ? <span className="flex items-center gap-1"><Sparkles size={14} /> 가장 최신 (현재)</span> : `이전 버전 ${idx} (${timeStr})`}
                            </button>
                        );
                    })}
                </div>
            )}

            {/* 과거 버전을 보고 있을 때: 버전을 원래대로(DB에) 적용시키는 버튼 */}
            {!isCurrent && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 flex flex-col sm:flex-row items-center justify-between mx-4 mb-4 shadow-sm">
                    <p className="text-sm text-yellow-800 font-medium mb-2 sm:mb-0 flex items-center gap-2">
                        <AlertTriangle size={16} /> 과거 버전을 미리보고 있습니다. 이 버전이 마음에 든다면 최종 결과물로 확정하세요.
                    </p>
                    <button
                        onClick={handleRestore}
                        disabled={isRestoring}
                        className="px-5 py-2 bg-yellow-400 hover:bg-yellow-500 text-yellow-900 font-bold rounded-md transition-colors"
                    >
                        {isRestoring ? '적용 중...' : '이 버전을 최종본으로 선택'}
                    </button>
                </div>
            )}

            {/* 미리보기 Iframe */}
            <PreviewFrame html={activeHtml} />
        </div>
    );
}
