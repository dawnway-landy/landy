'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Palette, Flame, ShoppingCart, Building2, Bot, X } from 'lucide-react';

import { MVP_BETA_FREE_MODE, ONE_PROJECT_BETA_MESSAGE } from '@/lib/mvp';

interface ExistingCampaign {
    id: string;
    name: string;
}

export default function TemplatesGalleryPage() {
    const router = useRouter();
    const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
    const [name, setName] = useState('');
    const [slug, setSlug] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [existingCampaign, setExistingCampaign] = useState<ExistingCampaign | null>(null);

    useEffect(() => {
        if (MVP_BETA_FREE_MODE) {
            router.replace('/dashboard');
            return;
        }

        fetch('/api/campaign')
            .then((res) => res.json())
            .then((data) => {
                const firstCampaign = data.campaigns?.[0];
                if (firstCampaign) {
                    setExistingCampaign({
                        id: firstCampaign.id,
                        name: firstCampaign.name,
                    });
                }
            })
            .catch((error) => {
                console.error('Failed to load existing campaigns', error);
            });
    }, [router]);

    if (MVP_BETA_FREE_MODE) {
        return null;
    }

    const handleCreateTemplate = async (e: React.FormEvent) => {
        e.preventDefault();

        if (existingCampaign) {
            alert(ONE_PROJECT_BETA_MESSAGE);
            router.push(`/campaign/${existingCampaign.id}/preview`);
            return;
        }

        if (!selectedTemplate || !name || !slug) return;

        setIsSubmitting(true);
        try {
            const res = await fetch('/api/campaign/template', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    templateId: selectedTemplate,
                    name,
                    slug: slug.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                alert(data.error || '템플릿 생성에 실패했습니다.');
                if (data.existingCampaignId) {
                    router.push(`/campaign/${data.existingCampaignId}/preview`);
                }
                setIsSubmitting(false);
                return;
            }

            router.push(`/campaign/${data.campaign.id}/preview`);
        } catch (error) {
            console.error('Failed to create via template', error);
            alert('오류가 발생했습니다.');
            setIsSubmitting(false);
        }
    };

    const templateCards = [
        {
            id: 'saas',
            title: '스타트업 SaaS',
            description: '서비스 소개와 리드 수집에 맞춘 템플릿입니다.',
            icon: Flame,
            iconClass: 'text-orange-500',
            backgroundClass: 'from-blue-50 to-indigo-50',
        },
        {
            id: 'commerce',
            title: '온라인 상품 판매',
            description: '상품 강점과 구매 전환을 강조하는 템플릿입니다.',
            icon: ShoppingCart,
            iconClass: 'text-pink-500',
            backgroundClass: 'from-pink-50 to-red-50',
        },
    ];

    return (
        <div className="mx-auto max-w-6xl px-4 py-12">
            <div className="mb-16 text-center">
                <div className="mb-6 flex justify-center">
                    <Palette size={48} className="text-gray-900" />
                </div>
                <h1 className="mb-4 text-4xl font-extrabold tracking-tight text-gray-900">템플릿 갤러리</h1>
                <p className="mx-auto mb-8 max-w-2xl text-xl text-gray-600">
                    미리 만들어진 구조로 빠르게 시작할 수 있습니다.
                    <br />
                    템플릿을 선택한 뒤에도 빌더에서 자유롭게 수정할 수 있습니다.
                </p>
                {existingCampaign && (
                    <div className="mx-auto max-w-2xl rounded-2xl border border-blue-200 bg-blue-50 px-5 py-4 text-left text-sm text-blue-800">
                        <p className="font-semibold">베타 제한 안내</p>
                        <p className="mt-2">{ONE_PROJECT_BETA_MESSAGE}</p>
                        <Link href={`/campaign/${existingCampaign.id}/preview`} className="mt-3 inline-flex font-semibold text-blue-700 hover:underline">
                            현재 프로젝트 계속 수정하기 &rarr;
                        </Link>
                    </div>
                )}
            </div>

            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                {templateCards.map((template) => {
                    const Icon = template.icon;

                    return (
                        <div
                            key={template.id}
                            className="group overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl"
                        >
                            <div className={`relative flex h-48 items-center justify-center overflow-hidden border-b border-gray-100 bg-gradient-to-br ${template.backgroundClass}`}>
                                <div className="relative z-10 opacity-50 transition-transform group-hover:scale-110">
                                    <Icon size={48} className={template.iconClass} />
                                </div>

                                <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-all group-hover:bg-black/40">
                                    <button
                                        onClick={() => setSelectedTemplate(template.id)}
                                        className="translate-y-4 rounded-xl bg-white px-6 py-3 font-bold text-gray-900 opacity-0 shadow-lg transition-all hover:bg-gray-50 group-hover:translate-y-0 group-hover:opacity-100"
                                    >
                                        템플릿 사용하기
                                    </button>
                                </div>
                            </div>

                            <div className="p-6">
                                <div className="mb-2 flex items-start justify-between">
                                    <h2 className="text-xl font-bold text-gray-900">{template.title}</h2>
                                    <span className="rounded bg-green-100 px-2 py-1 text-xs font-bold text-green-700">무료</span>
                                </div>
                                <p className="text-sm text-gray-500">{template.description}</p>
                            </div>
                        </div>
                    );
                })}

                <div className="relative overflow-hidden rounded-2xl border border-dashed border-gray-300 bg-gray-50 opacity-70">
                    <div className="flex h-48 items-center justify-center border-b border-dashed border-gray-200">
                        <Building2 size={48} className="text-gray-400" />
                    </div>
                    <div className="p-6">
                        <h2 className="mb-2 text-xl font-bold text-gray-500">모바일 앱 홍보</h2>
                        <p className="text-sm text-gray-400">앱 다운로드 전환용 템플릿도 순차적으로 추가할 예정입니다.</p>
                    </div>
                </div>
            </div>

            <div className="mx-auto mt-16 max-w-3xl rounded-2xl border border-blue-100 bg-blue-50 p-8 text-center">
                <h3 className="flex items-center justify-center gap-2 text-2xl font-bold text-blue-900">
                    AI로 처음부터 만들기
                    <Bot size={28} className="text-blue-500" />
                </h3>
                <p className="mb-6 mt-3 font-medium text-blue-800">
                    우리 서비스에 맞는 문구와 구조를 원한다면 AI 생성 흐름으로 바로 시작할 수 있습니다.
                    <br />
                    ({MVP_BETA_FREE_MODE ? '현재 베타 기간 무료 이용 중' : '최초 1회 무료 생성 가능'})
                </p>
                <Link
                    href={existingCampaign ? `/campaign/${existingCampaign.id}/preview` : '/campaign/new'}
                    className="inline-block rounded-xl bg-blue-600 px-8 py-3 font-bold text-white shadow-lg transition-colors hover:bg-blue-700"
                >
                    {existingCampaign ? '현재 프로젝트 계속 작업하기' : 'AI로 프로젝트 만들기'}
                </Link>
            </div>

            {selectedTemplate && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
                        <button
                            className="absolute right-4 top-4 text-gray-400 transition-colors hover:text-gray-600"
                            onClick={() => setSelectedTemplate(null)}
                        >
                            <X size={20} />
                        </button>

                        <h2 className="mb-2 text-xl font-bold text-gray-900">템플릿 설정</h2>
                        <p className="mb-6 text-sm text-gray-500">프로젝트 이름과 배포에 사용할 주소를 입력해 주세요.</p>

                        <form onSubmit={handleCreateTemplate} className="space-y-4">
                            <div>
                                <label className="mb-1 block text-sm font-bold text-gray-700">프로젝트명</label>
                                <input
                                    type="text"
                                    required
                                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:ring-2 focus:ring-blue-500"
                                    placeholder="예: 봄 세일 이벤트 페이지"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-bold text-gray-700">URL 주소 (영문)</label>
                                <div className="flex items-center gap-2">
                                    <span className="whitespace-nowrap text-sm text-gray-400">github.io/</span>
                                    <input
                                        type="text"
                                        required
                                        pattern="[a-z0-9-]+"
                                        className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:ring-2 focus:ring-blue-500"
                                        placeholder="launching-sale"
                                        value={slug}
                                        onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="mt-4 w-full rounded-lg bg-gray-900 py-3 font-bold text-white transition-colors hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {isSubmitting ? '준비 중...' : '템플릿으로 시작하기'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
