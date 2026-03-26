'use client';

import { useState } from 'react';

interface BetaFeedbackFormProps {
    campaignId: string;
    campaignName: string;
    initialFeedback?: {
        rating?: number | null;
        best_part?: string | null;
        biggest_issue?: string | null;
        would_pay?: string | null;
        willing_to_pay_amount_krw?: number | null;
        additional_feedback?: string | null;
    } | null;
}

const ratingOptions = [1, 2, 3, 4, 5];
const wouldPayOptions = [
    { value: 'yes', label: '네, 충분히 지불할 의향이 있어요' },
    { value: 'maybe', label: '조건이 맞으면 고려할게요' },
    { value: 'no', label: '아직은 아니에요' },
];

export default function BetaFeedbackForm({
    campaignId,
    campaignName,
    initialFeedback,
}: BetaFeedbackFormProps) {
    const [rating, setRating] = useState<number>(initialFeedback?.rating ?? 4);
    const [bestPart, setBestPart] = useState(initialFeedback?.best_part ?? '');
    const [biggestIssue, setBiggestIssue] = useState(initialFeedback?.biggest_issue ?? '');
    const [wouldPay, setWouldPay] = useState(initialFeedback?.would_pay ?? 'maybe');
    const [willingToPayAmountKrw, setWillingToPayAmountKrw] = useState(
        initialFeedback?.willing_to_pay_amount_krw ? String(initialFeedback.willing_to_pay_amount_krw) : '',
    );
    const [additionalFeedback, setAdditionalFeedback] = useState(initialFeedback?.additional_feedback ?? '');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSaved, setIsSaved] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setIsSubmitting(true);
        setErrorMessage('');
        setIsSaved(false);

        try {
            const response = await fetch(`/api/campaign/${campaignId}/feedback`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    rating,
                    best_part: bestPart,
                    biggest_issue: biggestIssue,
                    would_pay: wouldPay,
                    willing_to_pay_amount_krw: willingToPayAmountKrw ? Number(willingToPayAmountKrw) : null,
                    additional_feedback: additionalFeedback,
                }),
            });

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || '피드백 저장에 실패했습니다.');
            }

            setIsSaved(true);
        } catch (error) {
            setErrorMessage(error instanceof Error ? error.message : '피드백 저장에 실패했습니다.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-8">
            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
                <p className="text-sm font-semibold text-blue-600">배포 완료 피드백</p>
                <h2 className="mt-2 text-2xl font-bold text-gray-900">{campaignName}</h2>
                <p className="mt-2 text-sm leading-6 text-gray-500">
                    이번 설문은 베타 테스트 개선용입니다. 응답은 관리자 화면에서 채널별 반응과 함께 확인됩니다.
                </p>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
                <label className="block text-sm font-bold text-gray-900">1. 전체 만족도는 어느 정도였나요?</label>
                <div className="mt-4 flex flex-wrap gap-3">
                    {ratingOptions.map((value) => (
                        <button
                            key={value}
                            type="button"
                            onClick={() => setRating(value)}
                            className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                                rating === value
                                    ? 'border-blue-600 bg-blue-600 text-white'
                                    : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                            }`}
                        >
                            {value}점
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
                    <label htmlFor="bestPart" className="block text-sm font-bold text-gray-900">
                        2. 가장 좋았던 점은 무엇이었나요?
                    </label>
                    <textarea
                        id="bestPart"
                        value={bestPart}
                        onChange={(event) => setBestPart(event.target.value)}
                        className="mt-3 h-36 w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        placeholder="예: 입력만으로 초안이 빨리 만들어져서 좋았습니다."
                    />
                </div>

                <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
                    <label htmlFor="biggestIssue" className="block text-sm font-bold text-gray-900">
                        3. 가장 크게 막혔던 점은 무엇이었나요?
                    </label>
                    <textarea
                        id="biggestIssue"
                        value={biggestIssue}
                        onChange={(event) => setBiggestIssue(event.target.value)}
                        className="mt-3 h-36 w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        placeholder="예: 색상 수정이 처음에는 바로 반영되지 않았습니다."
                    />
                </div>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
                <label className="block text-sm font-bold text-gray-900">4. 정식 출시 후 비용을 지불할 의향이 있나요?</label>
                <div className="mt-4 space-y-3">
                    {wouldPayOptions.map((option) => (
                        <label key={option.value} className="flex items-center gap-3 rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-700">
                            <input
                                type="radio"
                                name="wouldPay"
                                value={option.value}
                                checked={wouldPay === option.value}
                                onChange={(event) => setWouldPay(event.target.value)}
                                className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            {option.label}
                        </label>
                    ))}
                </div>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
                <label htmlFor="willingToPayAmountKrw" className="block text-sm font-bold text-gray-900">
                    5. 정식 서비스로 출시되면, 한 페이지 제작에 최대 얼마까지 지불할 의향이 있나요?
                </label>
                <div className="mt-3">
                    <input
                        id="willingToPayAmountKrw"
                        type="number"
                        min="0"
                        step="1000"
                        inputMode="numeric"
                        value={willingToPayAmountKrw}
                        onChange={(event) => setWillingToPayAmountKrw(event.target.value.replace(/[^0-9]/g, ''))}
                        className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        placeholder="예: 39000"
                    />
                    <p className="mt-2 text-xs text-gray-500">
                        숫자만 입력해 주세요. 원 기준이며, 비워두면 미응답으로 저장됩니다.
                    </p>
                </div>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
                <label htmlFor="additionalFeedback" className="block text-sm font-bold text-gray-900">
                    6. 추가로 남기고 싶은 피드백이 있으면 자유롭게 적어주세요.
                </label>
                <textarea
                    id="additionalFeedback"
                    value={additionalFeedback}
                    onChange={(event) => setAdditionalFeedback(event.target.value)}
                    className="mt-3 h-40 w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    placeholder="예: 빌더에서 색상 변경 결과가 더 직관적으로 보이면 좋겠습니다."
                />
            </div>

            {errorMessage && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {errorMessage}
                </div>
            )}

            {isSaved && (
                <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                    피드백이 저장되었습니다. 베타 개선에 소중하게 반영하겠습니다.
                </div>
            )}

            <div className="flex items-center justify-between gap-4 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
                <p className="text-sm text-gray-500">한 번 저장한 뒤에도 같은 프로젝트에서 다시 수정해서 제출할 수 있습니다.</p>
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center justify-center rounded-xl bg-gray-900 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {isSubmitting ? '저장 중...' : '피드백 저장하기'}
                </button>
            </div>
        </form>
    );
}
