'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Lightbulb, Search, Sparkles } from 'lucide-react';

const googleSteps = [
    {
        title: 'Google Search Console 접속',
        description: '1번 단계는 Google Search Console에서 새 속성 추가를 시작하는 단계입니다.',
        imageSrc: '/images/google-seo-start.png',
        imageAlt: 'Google Search Console 시작 화면',
    },
    {
        title: 'URL 접두어에 배포 주소 입력',
        description: '배포된 페이지 주소를 복사해서 URL 접두어 방식으로 등록해 주세요.',
        imageSrc: '/images/google-seo-urlheader.png',
        imageAlt: 'Google Search Console URL 접두어 입력 화면',
    },
    {
        title: 'HTML 메타 태그 복사 후 자동 적용',
        description: 'Google에서 발급한 HTML 메타 태그 전체를 아래 입력란에 붙여 넣으면 Landy가 페이지에 자동 반영하고 다시 배포합니다.',
        imageSrc: '/images/google-seo-metatag.png',
        imageAlt: 'Google Search Console 메타 태그 복사 화면',
    },
];

function GuideImage({ src, alt }: { src: string; alt: string }) {
    return (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <Image
                src={src}
                alt={alt}
                width={1600}
                height={900}
                className="h-auto w-full"
            />
        </div>
    );
}

function SeoGuideContent() {
    const searchParams = useSearchParams();
    const campaignId = searchParams.get('campaignId');

    const [publishedUrl, setPublishedUrl] = useState('https://username.github.io/my-landing-page/');
    const [googleMetaTag, setGoogleMetaTag] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (!campaignId) return;

        fetch(`/api/campaign/${campaignId}`)
            .then((res) => res.json())
            .then((data) => {
                if (data.published_url) {
                    setPublishedUrl(data.published_url);
                }
            })
            .catch(console.error);
    }, [campaignId]);

    const handleCopy = async (text: string) => {
        await navigator.clipboard.writeText(text);
        alert('주소를 복사했습니다.');
    };

    const handleApplyMetaTag = async () => {
        if (!campaignId) {
            alert('캠페인 정보를 찾을 수 없습니다. 대시보드에서 다시 진입해 주세요.');
            return;
        }

        if (!googleMetaTag.trim().includes('<meta')) {
            alert('발급받은 메타 태그 전체를 그대로 붙여 넣어 주세요.');
            return;
        }

        try {
            setIsSubmitting(true);
            const res = await fetch(`/api/campaign/${campaignId}/seo`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ metaTag: googleMetaTag.trim() }),
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.error || '메타 태그 적용 중 오류가 발생했습니다.');
            }

            setGoogleMetaTag('');
            alert('Google 메타 태그를 적용했고 다시 배포했습니다. 실제 반영까지는 보통 1분, 길면 최대 5분 정도 걸릴 수 있습니다.');
        } catch (error) {
            console.error(error);
            alert(error instanceof Error ? error.message : '메타 태그 적용에 실패했습니다.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="mx-auto max-w-4xl px-4 py-12">
            <div className="mb-10 text-center">
                <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-blue-50 shadow-sm">
                    <Search size={48} className="text-blue-500" />
                </div>
                <h1 className="mb-3 text-3xl font-extrabold text-gray-900">Google SEO 연동 가이드</h1>
                <p className="font-medium text-gray-600">
                    배포된 페이지를 Google 검색 결과에 등록하는 방법입니다.
                </p>
            </div>

            <div className="mb-8 rounded-2xl border border-gray-100 bg-gray-50 p-5 shadow-sm">
                <div className="flex items-start gap-3">
                    <Lightbulb size={24} className="mt-0.5 shrink-0 text-yellow-500" />
                    <div>
                        <h2 className="mb-1 text-sm font-bold text-gray-800">참고해 주세요</h2>
                        <p className="text-sm leading-relaxed text-gray-600">
                            검색엔진 반영은 즉시 끝나지 않을 수 있습니다. 메타 태그 적용과 재배포 후에도 실제 검색엔진 반영까지는 보통 1분 이상, 상황에 따라 더 걸릴 수 있습니다.
                        </p>
                    </div>
                </div>
            </div>

            <div className="space-y-6 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
                {googleSteps.map((step, index) => (
                    <section key={step.title} className="rounded-2xl border border-gray-100 bg-gray-50 p-5 sm:p-6">
                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                                {index + 1}
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-gray-900">{step.title}</h3>
                                <p className="text-sm text-gray-600">
                                    {index === 0 ? (
                                        <>
                                            <a
                                                href="https://search.google.com/search-console"
                                                target="_blank"
                                                rel="noreferrer"
                                                className="font-semibold text-blue-700 underline underline-offset-2"
                                            >
                                                Google Search Console
                                            </a>
                                            에 접속한 뒤 새 속성 추가를 시작해 주세요.
                                        </>
                                    ) : (
                                        step.description
                                    )}
                                </p>
                            </div>
                        </div>

                        {index === 1 && (
                            <button
                                type="button"
                                onClick={() => handleCopy(publishedUrl)}
                                className="mb-4 flex w-full items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-left transition-colors hover:bg-blue-50"
                            >
                                <code className="truncate text-sm text-blue-700">{publishedUrl}</code>
                                <span className="shrink-0 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                                    복사하기
                                </span>
                            </button>
                        )}

                        <GuideImage src={step.imageSrc} alt={step.imageAlt} />
                    </section>
                ))}

                <section className="rounded-2xl border border-blue-100 bg-blue-50 p-5 sm:p-6">
                    <div className="mb-3 flex items-center gap-2">
                        <Sparkles size={18} className="text-blue-600" />
                        <h3 className="text-lg font-bold text-gray-900">Google 메타 태그 자동 적용</h3>
                    </div>
                    <p className="mb-4 text-sm text-gray-600">
                        Google에서 발급한 메타 태그 전체를 붙여 넣으면 Landy가 페이지에 반영하고 다시 배포합니다. 실제 반영까지는 보통 1분, 길면 최대 5분 정도 걸릴 수 있습니다.
                    </p>
                    <textarea
                        value={googleMetaTag}
                        onChange={(e) => setGoogleMetaTag(e.target.value)}
                        placeholder='<meta name="google-site-verification" content="..." />'
                        className="w-full rounded-2xl border border-gray-200 bg-white p-4 text-sm font-mono text-gray-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                        rows={4}
                    />
                    <button
                        type="button"
                        onClick={handleApplyMetaTag}
                        disabled={isSubmitting || !googleMetaTag.trim()}
                        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
                    >
                        {isSubmitting ? '적용 중...' : 'Google 메타 태그 적용 후 재배포'}
                    </button>
                </section>
            </div>

            <div className="mt-12 flex justify-center pb-12">
                <Link
                    href="/dashboard"
                    className="rounded-xl bg-gray-100 px-8 py-3 font-bold text-gray-700 shadow-sm transition-colors hover:bg-gray-200"
                >
                    대시보드로 돌아가기
                </Link>
            </div>
        </div>
    );
}

export default function SeoGuidePage() {
    return (
        <Suspense fallback={<div className="flex min-h-screen items-center justify-center">로딩 중...</div>}>
            <SeoGuideContent />
        </Suspense>
    );
}
