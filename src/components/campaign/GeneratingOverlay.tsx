'use client';

import { useEffect, useMemo, useState } from 'react';

interface GeneratingOverlayProps {
    isOpen: boolean;
}

const TOTAL_GENERATION_MS = 4 * 60 * 1000;
const PROGRESS_TICK_MS = 200;

const STEPS = [
    { pct: 0, msg: '비즈니스 정보 분석 중' },
    { pct: 10, msg: '업종과 타깃 고객 정리 중' },
    { pct: 20, msg: '브랜드 컬러와 톤 구성 중' },
    { pct: 30, msg: '히어로 섹션 설계 중' },
    { pct: 40, msg: '핵심 카피와 구조 작성 중' },
    { pct: 50, msg: '주요 섹션 배치 중' },
    { pct: 60, msg: 'CTA와 전환 요소 정리 중' },
    { pct: 70, msg: '반응형 레이아웃 최적화 중' },
    { pct: 80, msg: '이미지와 시각 요소 다듬는 중' },
    { pct: 90, msg: 'SEO와 최종 마감 진행 중' },
];

export default function GeneratingOverlay({ isOpen }: GeneratingOverlayProps) {
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const startedAt = Date.now();
        const resetTimeout = setTimeout(() => {
            setProgress(0);
        }, 0);

        const interval = setInterval(() => {
            const elapsed = Date.now() - startedAt;
            const nextProgress = Math.min((elapsed / TOTAL_GENERATION_MS) * 100, 100);
            setProgress(nextProgress);

            if (nextProgress >= 100) {
                clearInterval(interval);
            }
        }, PROGRESS_TICK_MS);

        return () => {
            clearTimeout(resetTimeout);
            clearInterval(interval);
        };
    }, [isOpen]);

    const stepIdx = useMemo(() => {
        const idx = STEPS.findLastIndex((step) => progress >= step.pct);
        return idx >= 0 ? idx : 0;
    }, [progress]);

    if (!isOpen) {
        return null;
    }

    const currentStep = STEPS[stepIdx];

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm">
            <div className="mx-4 w-full max-w-md text-center">
                <div className="relative mx-auto mb-8 h-48 w-48">
                    <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120">
                        <circle
                            cx="60"
                            cy="60"
                            r="52"
                            fill="none"
                            stroke="rgba(255,255,255,0.1)"
                            strokeWidth="8"
                        />
                        <circle
                            cx="60"
                            cy="60"
                            r="52"
                            fill="none"
                            stroke="url(#progressGradient)"
                            strokeWidth="8"
                            strokeLinecap="round"
                            strokeDasharray={`${2 * Math.PI * 52}`}
                            strokeDashoffset={`${2 * Math.PI * 52 * (1 - progress / 100)}`}
                            style={{ transition: 'stroke-dashoffset 0.4s ease' }}
                        />
                        <defs>
                            <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="#818CF8" />
                                <stop offset="100%" stopColor="#6366F1" />
                            </linearGradient>
                        </defs>
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="tabular-nums text-5xl font-black text-white">
                            {Math.round(progress)}
                        </span>
                        <span className="text-lg font-medium text-white/60">%</span>
                    </div>
                </div>

                <p className="mb-2 text-lg font-semibold text-white transition-all duration-300">
                    {currentStep.msg}...
                </p>
                <p className="text-sm text-white/50">
                    AI가 맞춤 랜딩페이지를 제작하고 있습니다
                </p>

                <div className="mt-6 flex justify-center gap-1.5">
                    {STEPS.map((_, index) => (
                        <div
                            key={index}
                            className={`h-1 rounded-full transition-all duration-300 ${
                                index <= stepIdx ? 'w-4 bg-indigo-400' : 'w-2 bg-white/20'
                            }`}
                        />
                    ))}
                </div>

                <p className="mt-8 text-xs text-white/30">
                    페이지를 닫지 마세요. 보통 3~4분 정도 소요됩니다
                </p>
            </div>
        </div>
    );
}
