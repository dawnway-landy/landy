'use client';

import Image from 'next/image';
import { useState, useEffect, useCallback, useRef, type ChangeEvent, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
    INDUSTRIES,
    CTA_TYPES,
    COLOR_MOODS,
    FONT_STYLES,
    CONTACT_TYPES,
} from '@/types/campaign';
import GeneratingOverlay from './GeneratingOverlay';
import {
    Save,
    ClipboardList,
    Target,
    Star,
    MessageSquare,
    Image as ImageIcon,
    Palette,
    Paperclip,
    Phone,
    Wand2,
} from 'lucide-react';

const STORAGE_KEY = 'landy_campaign_draft';

interface FormData {
    name: string;
    slug: string;
    siteName: string;
    description: string;
    industry: string;
    targetCustomer: string;
    coreMessage: string;
    ctaType: string;
    ctaButtonText: string;
    ctaMode: 'form' | 'url';
    formFields: Array<{
        id: string;
        type: 'text' | 'email' | 'tel' | 'number' | 'textarea';
        label: string;
        placeholder: string;
        required: boolean;
    }>;
    targetUrl: string;
    features: Array<{ title: string; description: string }>;
    reviews: Array<{ content: string; author: string }>;
    certifications: Array<{ title: string; year: string }>;
    portfolioImages: Array<{ data: string; filename: string }>;
    contacts: Array<{ type: string; value: string }>;
    location: string;
    hours: string;
    logo: { data: string; filename: string } | null;
    brandColorMode: 'hex' | 'mood';
    brandColors: { main: string; sub1: string; sub2: string };
    brandColorMood: string;
    fontStyle: string;
    additionalNotes: string;
}

const defaultFormData: FormData = {
    name: '',
    slug: '',
    siteName: '',
    description: '',
    industry: '',
    targetCustomer: '',
    coreMessage: '',
    ctaType: '',
    ctaButtonText: '',
    ctaMode: 'url',
    formFields: [
        { id: '1', type: 'text', label: '이름', placeholder: '홍길동', required: true },
        { id: '2', type: 'tel', label: '연락처', placeholder: '010-0000-0000', required: true },
    ],
    targetUrl: '',
    features: [{ title: '', description: '' }],
    reviews: [{ content: '', author: '' }],
    certifications: [{ title: '', year: '' }],
    portfolioImages: [],
    contacts: [{ type: '', value: '' }],
    location: '',
    hours: '',
    logo: null,
    brandColorMode: 'mood',
    brandColors: { main: '#3B82F6', sub1: '#1E40AF', sub2: '#DBEAFE' },
    brandColorMood: '',
    fontStyle: '',
    additionalNotes: '',
};

export default function CampaignForm() {
    const router = useRouter();
    const slugInputRef = useRef<HTMLInputElement>(null);

    const [loading, setLoading] = useState(false);
    const [activeSection, setActiveSection] = useState(0);
    const [formData, setFormData] = useState<FormData>(defaultFormData);
    const [showRestorePrompt, setShowRestorePrompt] = useState(false);
    const [initialized, setInitialized] = useState(false);
    const [isFreeGenerationUsed, setIsFreeGenerationUsed] = useState(false);
    const [showPaymentModal, setShowPaymentModal] = useState(false);

    useEffect(() => {
        let hasDraft = false;

        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                setShowRestorePrompt(true);
                hasDraft = true;
            }
        } catch {
            // noop
        }

        const fetchProfileData = async () => {
            try {
                const res = await fetch('/api/user/profile');
                if (res.ok) {
                    const data = await res.json();
                    if (data.profile) {
                        const { company_name, contact, company_email, address, free_generation_used } = data.profile;

                        setIsFreeGenerationUsed(free_generation_used === true);
                        setFormData((prev) => {
                            if (prev.siteName !== '' && hasDraft) return prev;
                            return {
                                ...prev,
                                name: company_name ? `${company_name} 랜딩페이지` : prev.name,
                                siteName: company_name || prev.siteName,
                                location: address || prev.location,
                                contacts: (contact || company_email)
                                    ? [{ type: contact ? 'tel' : 'email', value: contact || company_email }]
                                    : prev.contacts,
                            };
                        });
                    }
                }
            } catch (e) {
                console.error('Failed to fetch profile', e);
            } finally {
                setInitialized(true);
            }
        };

        void fetchProfileData();
    }, []);

    const restoreDraft = () => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                setFormData({ ...defaultFormData, ...parsed });
            }
        } catch {
            // noop
        }
        setShowRestorePrompt(false);
    };

    const discardDraft = () => {
        localStorage.removeItem(STORAGE_KEY);
        setShowRestorePrompt(false);
    };

    const saveDraft = useCallback(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(formData));
        } catch {
            // noop
        }
    }, [formData]);

    const sections = ['기본 정보', '타깃 & 메시지', '주요 기능/강점', '폼 요소', '포트폴리오', '브랜드', '연락처'];
    const inputClass = 'w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all text-sm';
    const labelClass = 'block text-sm font-medium text-gray-700 mb-1';
    const sectionTitleClass = 'text-lg font-bold text-gray-900 border-b pb-2 mb-6';

    const changeSection = (index: number) => {
        saveDraft();
        setActiveSection(index);
    };

    const goNext = () => changeSection(Math.min(sections.length - 1, activeSection + 1));
    const goPrev = () => changeSection(Math.max(0, activeSection - 1));

    const fetchPreviousCampaign = async () => {
        if (!confirm('가장 최근에 생성한 프로젝트의 정보를 불러올까요?\n현재 입력하고 있던 텍스트들은 덮어쓰기 됩니다.')) return;

        setLoading(true);
        try {
            const res = await fetch('/api/campaign');
            if (!res.ok) throw new Error('이전 데이터 목록 조회 실패');
            const data = await res.json();
            const prevCampaign = data.campaigns && data.campaigns.length > 0 ? data.campaigns[0] : null;
            if (prevCampaign && prevCampaign.business_info) {
                setFormData((prev) => ({
                    ...prev,
                    ...prevCampaign.business_info,
                    name: `${prevCampaign.name} (복사본)`,
                    slug: '',
                }));
                alert('최근 작성했던 캠페인 정보가 성공적으로 복원되었습니다.');
            } else {
                alert('최근에 작성한 프로젝트가 존재하지 않습니다.');
            }
        } catch (error: unknown) {
            console.error('Fetch previous campaign error:', error);
            alert('정보를 불러오는 중 오류가 발생했습니다.');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: FormEvent | React.MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();

        if (activeSection < sections.length - 1) {
            goNext();
            return;
        }

        if (loading) return;
        setShowPaymentModal(true);
    };

    const confirmSubmit = async () => {
        setShowPaymentModal(false);
        setLoading(true);

        try {
            const response = await fetch('/api/campaign', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: formData.name,
                    slug: formData.slug,
                    businessInfo: {
                        siteName: formData.siteName,
                        description: formData.description,
                        industry: formData.industry,
                        targetCustomer: formData.targetCustomer,
                        coreMessage: formData.coreMessage,
                        ctaType: formData.ctaType,
                        ctaButtonText: formData.ctaButtonText,
                        ctaMode: formData.ctaMode,
                        formFields: formData.ctaMode === 'form' ? formData.formFields : [],
                        targetUrl: formData.ctaMode === 'url' ? formData.targetUrl : '',
                        features: formData.features.filter((f) => f.title),
                        reviews: formData.reviews.filter((r) => r.content),
                        certifications: formData.certifications.filter((c) => c.title),
                        portfolioImages: formData.portfolioImages,
                        contacts: formData.contacts.filter((c) => c.type && c.value),
                        location: formData.location,
                        hours: formData.hours,
                        logo: formData.logo,
                        brandColorMode: formData.brandColorMode,
                        brandColors: formData.brandColors,
                        brandColorMood: formData.brandColorMood,
                        fontStyle: formData.fontStyle,
                        additionalNotes: formData.additionalNotes,
                    },
                }),
            });

            const data = await response.json();
            if (!response.ok) {
                alert(data.error || '저장에 실패했습니다.');
                setLoading(false);

                if (response.status === 409) {
                    changeSection(0);
                    setTimeout(() => {
                        slugInputRef.current?.focus();
                    }, 100);
                }
                return;
            }

            const genRes = await fetch('/api/campaign/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ campaignId: data.campaign.id }),
            });

            if (!genRes.ok) {
                const genData = await genRes.json().catch(() => ({}));
                alert(genData.error || '생성에 실패했습니다.');
                setLoading(false);
                return;
            }

            localStorage.removeItem(STORAGE_KEY);
            router.push(`/campaign/${data.campaign.id}/preview`);
        } catch (error) {
            console.error('Submit error:', error);
            alert(error instanceof Error ? error.message : '오류가 발생했습니다. 다시 시도해주세요.');
        } finally {
            setLoading(false);
        }
    };

    const addItem = <K extends 'features' | 'reviews' | 'certifications' | 'contacts' | 'formFields'>(
        key: K,
        empty: FormData[K][number],
    ) => {
        setFormData({ ...formData, [key]: [...(formData[key] as unknown[]), empty] });
    };

    const removeItem = <K extends 'features' | 'reviews' | 'certifications' | 'contacts' | 'formFields'>(
        key: K,
        idx: number,
    ) => {
        const arr = [...(formData[key] as unknown[])];
        if (arr.length <= 1) return;
        arr.splice(idx, 1);
        setFormData({ ...formData, [key]: arr });
    };

    const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>, target: 'portfolio' | 'logo') => {
        const files = e.target.files;
        if (!files) return;

        const MAX_SIZE = 5 * 1024 * 1024;
        const hasLargeFile = Array.from(files).some((file) => file.size > MAX_SIZE);
        if (hasLargeFile) {
            alert('이미지 용량은 장당 5MB를 초과할 수 없습니다. 더 작은 용량의 이미지를 올려주세요.');
            e.target.value = '';
            return;
        }

        setLoading(true);
        try {
            if (target === 'logo') {
                const file = files[0];
                const uploadData = new FormData();
                uploadData.append('file', file);
                const res = await fetch('/api/upload', { method: 'POST', body: uploadData });
                const data = await res.json();
                if (!res.ok) throw new Error(data.error);
                setFormData((p) => ({ ...p, logo: { data: data.url, filename: file.name } }));
            } else {
                const remaining = 6 - formData.portfolioImages.length;
                const uploadPromises = Array.from(files).slice(0, remaining).map(async (file) => {
                    const uploadData = new FormData();
                    uploadData.append('file', file);
                    const res = await fetch('/api/upload', { method: 'POST', body: uploadData });
                    const data = await res.json();
                    if (!res.ok) throw new Error(data.error);
                    return { data: data.url, filename: file.name };
                });
                const uploadedImages = await Promise.all(uploadPromises);
                setFormData((p) => ({
                    ...p,
                    portfolioImages: [...p.portfolioImages, ...uploadedImages],
                }));
            }
        } catch (err) {
            console.error('Image upload failed:', err);
            alert(`이미지 업로드에 실패했습니다: ${err instanceof Error ? err.message : '알 수 없는 오류'}`);
        } finally {
            setLoading(false);
            e.target.value = '';
        }
    };

    const removePortfolioImage = (i: number) => {
        const arr = [...formData.portfolioImages];
        arr.splice(i, 1);
        setFormData({ ...formData, portfolioImages: arr });
    };

    if (!initialized) return null;

    return (
        <>
            <GeneratingOverlay isOpen={loading} />

            {showPaymentModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
                    <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-6 relative animate-fadeIn">
                        <button
                            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
                            onClick={() => setShowPaymentModal(false)}
                        >
                            닫기
                        </button>
                        {!isFreeGenerationUsed ? (
                            <div className="text-center">
                                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4 text-blue-600">
                                    <Wand2 size={32} />
                                </div>
                                <h3 className="text-xl font-bold text-gray-900 mb-2">축하드립니다! 🎉</h3>
                                <p className="text-sm text-gray-500 mb-6">
                                    고객님의 첫 번째 AI 기획안 문서는 <strong>무료</strong>입니다.
                                    <br />
                                    (원가 9,900원 면제)
                                </p>
                                <button
                                    onClick={confirmSubmit}
                                    className="w-full py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition"
                                >
                                    무료로 생성 시작하기
                                </button>
                            </div>
                        ) : (
                            <div className="text-center">
                                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-600">
                                    <Wand2 size={32} />
                                </div>
                                <h3 className="text-xl font-bold text-gray-900 mb-2">추가 AI 문서 생성</h3>
                                <p className="text-sm text-gray-500 mb-6">
                                    추가 AI 랜딩페이지 초안 생성은 정식 오픈 후 유료 정책이 적용될 예정입니다.
                                    <br />
                                    <span className="mt-1 block text-xs text-blue-500">현재는 베타 기간이라 무료로 계속 이용할 수 있습니다.</span>
                                </p>
                                <button
                                    onClick={confirmSubmit}
                                    className="w-full py-3 bg-gray-900 text-white font-bold rounded-lg hover:bg-gray-800 transition"
                                >
                                    계속 생성하기
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {showRestorePrompt && (
                <div className="mb-4 bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-sm text-blue-800">
                        <Save size={18} />
                        <span>작성 중인 내용이 있습니다. 이어서 작성하시겠습니까?</span>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                        <button
                            onClick={restoreDraft}
                            className="px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700 transition-colors"
                        >
                            불러오기
                        </button>
                        <button
                            onClick={discardDraft}
                            className="px-3 py-1.5 bg-white text-gray-600 text-xs font-medium rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors"
                        >
                            새로 작성
                        </button>
                    </div>
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-0">
                <div className="sticky top-0 z-10 bg-white border-b border-gray-200 mb-6 -mx-4 px-4 overflow-x-auto">
                    <div className="flex gap-1 py-2 min-w-max">
                        {sections.map((s, i) => (
                            <button
                                key={s}
                                type="button"
                                onClick={() => changeSection(i)}
                                className={`px-3 py-1.5 text-xs font-medium rounded-full whitespace-nowrap transition-all ${
                                    activeSection === i
                                        ? 'bg-gray-900 text-white'
                                        : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                                }`}
                            >
                                {i + 1}. {s}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="bg-white p-6 sm:p-8 rounded-xl shadow-sm border border-gray-100 space-y-8">
                    {activeSection === 0 && (
                        <section className="space-y-5">
                            <div className="flex justify-between items-center border-b pb-2 mb-6">
                                <h3 className="text-lg font-bold text-gray-900">
                                    <ClipboardList size={20} className="inline-block mr-2 text-gray-700" /> 기본 정보
                                </h3>
                                <button
                                    type="button"
                                    onClick={fetchPreviousCampaign}
                                    className="text-xs font-medium text-blue-600 hover:text-blue-800 bg-blue-50 px-3 py-1.5 rounded-full transition-colors flex items-center gap-1.5"
                                >
                                    <Save size={14} /> 이전 프로젝트 정보 불러오기
                                </button>
                            </div>

                            <div>
                                <label className={labelClass}>캠페인 이름 *</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="예: 봄 프로모션 랜딩페이지"
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label className={labelClass}>주소명(영어입력) *</label>
                                <div className="flex items-center gap-2">
                                    <span className="text-gray-400 text-sm">https://username.github.io/</span>
                                    <input
                                        type="text"
                                        ref={slugInputRef}
                                        required
                                        pattern="[a-z0-9-]+"
                                        value={formData.slug}
                                        onChange={(e) => setFormData({
                                            ...formData,
                                            slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                                        })}
                                        placeholder="my-landing-page"
                                        className={inputClass}
                                    />
                                </div>
                                <p className="text-xs text-gray-400 mt-1">
                                    배포 때 사용할 주소입니다. 영문 소문자, 숫자, 하이픈(-)만 가능합니다.
                                </p>
                            </div>

                            <div>
                                <label className={labelClass}>사이트 / 브랜드명 *</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.siteName}
                                    onChange={(e) => setFormData({ ...formData, siteName: e.target.value })}
                                    placeholder="예: 사과베이커리"
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label className={labelClass}>한 줄 설명 / 소개 *</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    placeholder="예: 100% 수제 케이크 전문점"
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label className={labelClass}>업종 *</label>
                                <select
                                    required
                                    value={formData.industry}
                                    onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                                    className={inputClass}
                                >
                                    <option value="">선택해주세요</option>
                                    {INDUSTRIES.map((ind) => (
                                        <option key={ind.value} value={ind.value}>{ind.label}</option>
                                    ))}
                                </select>
                            </div>
                        </section>
                    )}

                    {activeSection === 1 && (
                        <section className="space-y-5">
                            <h3 className={sectionTitleClass}>
                                <Target size={20} className="inline-block mr-2 text-blue-500" /> 타깃 & 메시지
                            </h3>
                            <div>
                                <label className={labelClass}>타깃 고객 *</label>
                                <p className="text-xs text-gray-400 mb-1">구체적일수록 좋은 랜딩페이지가 만들어집니다.</p>
                                <textarea
                                    required
                                    value={formData.targetCustomer}
                                    onChange={(e) => setFormData({ ...formData, targetCustomer: e.target.value })}
                                    placeholder="예: 강남/서초 지역 30~40대 부모"
                                    rows={2}
                                    className={`${inputClass} resize-none`}
                                />
                            </div>
                            <div>
                                <label className={labelClass}>전달 메시지 한 문장 *</label>
                                <p className="text-xs text-gray-400 mb-1">방문자가 처음 보게 될 가장 중요한 문구입니다.</p>
                                <input
                                    type="text"
                                    required
                                    value={formData.coreMessage}
                                    onChange={(e) => setFormData({ ...formData, coreMessage: e.target.value })}
                                    placeholder="예: 첫 인상부터 달라지는 케이크"
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <label className={labelClass}>전달 유도 행동 *</label>
                                <select
                                    required
                                    value={formData.ctaType}
                                    onChange={(e) => setFormData({ ...formData, ctaType: e.target.value })}
                                    className={inputClass}
                                >
                                    <option value="">선택해주세요</option>
                                    {CTA_TYPES.map((cta) => (
                                        <option key={cta.value} value={cta.value}>{cta.label}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className={labelClass}>CTA 버튼 문구 *</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.ctaButtonText}
                                    onChange={(e) => setFormData({ ...formData, ctaButtonText: e.target.value })}
                                    placeholder="예: 무료 상담 받기"
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <label className={labelClass}>CTA 연결 방식 *</label>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setFormData({ ...formData, ctaMode: 'form' })}
                                        className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all border ${
                                            formData.ctaMode === 'form'
                                                ? 'bg-gray-900 text-white border-gray-900'
                                                : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                                        }`}
                                    >
                                        폼 입력받기 (DB 수집)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setFormData({ ...formData, ctaMode: 'url' })}
                                        className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all border ${
                                            formData.ctaMode === 'url'
                                                ? 'bg-gray-900 text-white border-gray-900'
                                                : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                                        }`}
                                    >
                                        URL 이동 (외부 링크)
                                    </button>
                                </div>
                            </div>
                            {formData.ctaMode === 'url' ? (
                                <div>
                                    <label className={labelClass}>이동할 URL *</label>
                                    <input
                                        type="text"
                                        placeholder="예: https://open.kakao.com/..."
                                        value={formData.targetUrl}
                                        onChange={(e) => setFormData({ ...formData, targetUrl: e.target.value })}
                                        className={inputClass}
                                    />
                                    <p className="text-xs text-gray-400 mt-1">비워두면 스크롤 이동이나 임시 링크로 설정됩니다.</p>
                                </div>
                            ) : (
                                <div>
                                    <label className={labelClass}>입력받을 항목 설정 (폼 필드)</label>
                                    <p className="text-xs text-gray-400 mb-2">방문자에게 입력받을 정보를 설정하세요. (예: 이름, 연락처)</p>
                                    <div className="space-y-3">
                                        {formData.formFields.map((field, i) => (
                                            <div key={field.id} className="bg-gray-50 p-3 rounded-lg flex gap-2 items-start text-sm">
                                                <div className="flex-1 space-y-2">
                                                    <div className="grid grid-cols-2 gap-2">
                                                        <select
                                                            value={field.type}
                                                            onChange={(e) => {
                                                                const arr = [...formData.formFields];
                                                                arr[i].type = e.target.value as FormData['formFields'][number]['type'];
                                                                setFormData({ ...formData, formFields: arr });
                                                            }}
                                                            className="px-3 py-2 border border-gray-300 rounded-md"
                                                        >
                                                            <option value="text">일반 텍스트</option>
                                                            <option value="tel">연락처 / 전화번호</option>
                                                            <option value="email">이메일</option>
                                                            <option value="textarea">긴 글 (메모 / 요청사항)</option>
                                                            <option value="number">숫자</option>
                                                        </select>
                                                        <input
                                                            type="text"
                                                            value={field.label}
                                                            onChange={(e) => {
                                                                const arr = [...formData.formFields];
                                                                arr[i].label = e.target.value;
                                                                setFormData({ ...formData, formFields: arr });
                                                            }}
                                                            placeholder="필드명 (예: 이름)"
                                                            className="px-3 py-2 border border-gray-300 rounded-md"
                                                        />
                                                    </div>
                                                    <div className="grid grid-cols-7 gap-2 items-center">
                                                        <input
                                                            type="text"
                                                            value={field.placeholder || ''}
                                                            onChange={(e) => {
                                                                const arr = [...formData.formFields];
                                                                arr[i].placeholder = e.target.value;
                                                                setFormData({ ...formData, formFields: arr });
                                                            }}
                                                            placeholder="입력 예시문구 (선택)"
                                                            className="col-span-4 px-3 py-2 border border-gray-300 rounded-md"
                                                        />
                                                        <label className="col-span-3 flex items-center gap-1 cursor-pointer">
                                                            <input
                                                                type="checkbox"
                                                                checked={field.required}
                                                                onChange={(e) => {
                                                                    const arr = [...formData.formFields];
                                                                    arr[i].required = e.target.checked;
                                                                    setFormData({ ...formData, formFields: arr });
                                                                }}
                                                                className="rounded border-gray-300 text-gray-900 focus:ring-gray-900"
                                                            />
                                                            <span>필수 입력</span>
                                                        </label>
                                                    </div>
                                                </div>
                                                {formData.formFields.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => removeItem('formFields', i)}
                                                        className="text-red-500 hover:text-red-700 p-2 text-sm"
                                                    >
                                                        삭제
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => addItem('formFields', { id: String(Date.now()), type: 'text', label: '', placeholder: '', required: false })}
                                        className="mt-2 text-sm text-blue-600 hover:text-blue-800 font-medium"
                                    >
                                        + 입력 항목 추가
                                    </button>
                                </div>
                            )}
                        </section>
                    )}

                    {activeSection === 2 && (
                        <section className="space-y-5">
                            <h3 className={sectionTitleClass}>
                                <Star size={20} className="inline-block mr-2 text-yellow-500" /> 주요 기능 / 강점
                            </h3>
                            <p className="text-xs text-gray-400 -mt-4">차별점이나 핵심 기능을 추가해 주세요.</p>
                            <div className="space-y-3">
                                {formData.features.map((feat, i) => (
                                    <div key={i} className="bg-gray-50 p-3 rounded-lg flex gap-2 items-start">
                                        <div className="flex-1 space-y-2">
                                            <input
                                                type="text"
                                                value={feat.title}
                                                onChange={(e) => {
                                                    const arr = [...formData.features];
                                                    arr[i].title = e.target.value;
                                                    setFormData({ ...formData, features: arr });
                                                }}
                                                placeholder="기능/강점 이름"
                                                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                                            />
                                            <input
                                                type="text"
                                                value={feat.description}
                                                onChange={(e) => {
                                                    const arr = [...formData.features];
                                                    arr[i].description = e.target.value;
                                                    setFormData({ ...formData, features: arr });
                                                }}
                                                placeholder="간단한 설명 (선택)"
                                                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                                            />
                                        </div>
                                        {formData.features.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() => removeItem('features', i)}
                                                className="text-red-500 hover:text-red-700 p-2 text-sm"
                                            >
                                                삭제
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                            <button
                                type="button"
                                onClick={() => addItem('features', { title: '', description: '' })}
                                className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                            >
                                + 기능/강점 추가
                            </button>
                        </section>
                    )}

                    {activeSection === 3 && (
                        <section className="space-y-6">
                            <h3 className={sectionTitleClass}>
                                <MessageSquare size={20} className="inline-block mr-2 text-green-500" /> 신뢰 요소
                            </h3>
                            <div>
                                <label className={labelClass}>고객 리뷰 / 추천사</label>
                                <div className="space-y-3">
                                    {formData.reviews.map((rev, i) => (
                                        <div key={i} className="bg-gray-50 p-3 rounded-lg flex gap-2 items-start">
                                            <div className="flex-1 space-y-2">
                                                <textarea
                                                    value={rev.content}
                                                    onChange={(e) => {
                                                        const arr = [...formData.reviews];
                                                        arr[i].content = e.target.value;
                                                        setFormData({ ...formData, reviews: arr });
                                                    }}
                                                    placeholder="리뷰 내용"
                                                    rows={2}
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm resize-none"
                                                />
                                                <input
                                                    type="text"
                                                    value={rev.author}
                                                    onChange={(e) => {
                                                        const arr = [...formData.reviews];
                                                        arr[i].author = e.target.value;
                                                        setFormData({ ...formData, reviews: arr });
                                                    }}
                                                    placeholder="작성자 (예: 김OO)"
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                                                />
                                            </div>
                                            {formData.reviews.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeItem('reviews', i)}
                                                    className="text-red-500 hover:text-red-700 p-2 text-sm"
                                                >
                                                    삭제
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => addItem('reviews', { content: '', author: '' })}
                                    className="mt-2 text-sm font-medium text-blue-600 hover:text-blue-800"
                                >
                                    + 리뷰 추가
                                </button>
                            </div>

                            <div>
                                <label className={labelClass}>인증 / 수상 이력</label>
                                <div className="space-y-3">
                                    {formData.certifications.map((cert, i) => (
                                        <div key={i} className="bg-gray-50 p-3 rounded-lg flex gap-2 items-start">
                                            <div className="flex-1 grid grid-cols-3 gap-2">
                                                <input
                                                    type="text"
                                                    value={cert.title}
                                                    onChange={(e) => {
                                                        const arr = [...formData.certifications];
                                                        arr[i].title = e.target.value;
                                                        setFormData({ ...formData, certifications: arr });
                                                    }}
                                                    placeholder="인증/수상명"
                                                    className="col-span-2 px-3 py-2 border border-gray-300 rounded-md text-sm"
                                                />
                                                <input
                                                    type="text"
                                                    value={cert.year}
                                                    onChange={(e) => {
                                                        const arr = [...formData.certifications];
                                                        arr[i].year = e.target.value;
                                                        setFormData({ ...formData, certifications: arr });
                                                    }}
                                                    placeholder="연도"
                                                    className="px-3 py-2 border border-gray-300 rounded-md text-sm"
                                                />
                                            </div>
                                            {formData.certifications.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeItem('certifications', i)}
                                                    className="text-red-500 hover:text-red-700 p-2 text-sm"
                                                >
                                                    삭제
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => addItem('certifications', { title: '', year: '' })}
                                    className="mt-2 text-sm font-medium text-blue-600 hover:text-blue-800"
                                >
                                    + 인증/수상 추가
                                </button>
                            </div>
                        </section>
                    )}

                    {activeSection === 4 && (
                        <section className="space-y-5">
                            <h3 className={sectionTitleClass}>
                                <ImageIcon size={20} className="inline-block mr-2 text-purple-500" /> 포트폴리오 / 결과물
                            </h3>
                            <p className="text-xs text-gray-400 -mt-4">실제 작업물이나 제품 사진을 올려주세요. (최대 6장, 5MB 이하)</p>
                            <div className="grid grid-cols-3 gap-3">
                                {formData.portfolioImages.map((img, i) => (
                                    <div key={i} className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 group">
                                        <Image
                                            src={img.data}
                                            alt={`Portfolio ${i + 1}`}
                                            fill
                                            unoptimized
                                            sizes="(max-width: 768px) 33vw, 160px"
                                            className="object-cover"
                                        />
                                        <span className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-[10px] px-1 py-0.5 truncate">{img.filename}</span>
                                        <button
                                            type="button"
                                            onClick={() => removePortfolioImage(i)}
                                            className="absolute top-1 right-1 w-6 h-6 bg-red-500 text-white rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                            ×
                                        </button>
                                    </div>
                                ))}
                                {formData.portfolioImages.length < 6 && (
                                    <label className="aspect-square rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center cursor-pointer hover:border-gray-400 hover:bg-gray-50 transition-colors">
                                        <span className="text-2xl text-gray-400">+</span>
                                        <span className="text-xs text-gray-400 mt-1">이미지 추가</span>
                                        <input type="file" accept="image/*" multiple onChange={(e) => void handleImageUpload(e, 'portfolio')} className="hidden" />
                                    </label>
                                )}
                            </div>
                        </section>
                    )}

                    {activeSection === 5 && (
                        <section className="space-y-6">
                            <h3 className={sectionTitleClass}>
                                <Palette size={20} className="inline-block mr-2 text-pink-500" /> 브랜드
                            </h3>

                            <div>
                                <div className="flex items-end gap-2 mb-1">
                                    <label className={`${labelClass} !mb-0`}>로고 (선택)</label>
                                    <span className="text-xs text-gray-400">파일당 5MB 이하</span>
                                </div>
                                {formData.logo ? (
                                    <div className="flex items-center gap-4">
                                        <div className="relative w-16 h-16">
                                            <Image
                                                src={formData.logo.data}
                                                alt="Logo"
                                                fill
                                                unoptimized
                                                sizes="64px"
                                                className="rounded-lg border border-gray-200 object-contain"
                                            />
                                        </div>
                                        <span className="text-xs text-gray-500">{formData.logo.filename}</span>
                                        <button
                                            type="button"
                                            onClick={() => setFormData({ ...formData, logo: null })}
                                            className="text-sm text-red-500 hover:text-red-700"
                                        >
                                            삭제
                                        </button>
                                    </div>
                                ) : (
                                    <label className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors text-sm text-gray-600">
                                        <Paperclip size={16} className="inline-block" /> 로고 파일 업로드
                                        <input type="file" accept="image/*" onChange={(e) => void handleImageUpload(e, 'logo')} className="hidden" />
                                    </label>
                                )}
                            </div>

                            <div>
                                <label className={labelClass}>브랜드 컬러</label>
                                <div className="flex gap-2 mb-3">
                                    <button
                                        type="button"
                                        onClick={() => setFormData({ ...formData, brandColorMode: 'mood' })}
                                        className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all border ${
                                            formData.brandColorMode === 'mood'
                                                ? 'bg-gray-900 text-white border-gray-900'
                                                : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                                        }`}
                                    >
                                        분위기로 선택
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setFormData({ ...formData, brandColorMode: 'hex' })}
                                        className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all border ${
                                            formData.brandColorMode === 'hex'
                                                ? 'bg-gray-900 text-white border-gray-900'
                                                : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                                        }`}
                                    >
                                        HEX 직접 입력
                                    </button>
                                </div>
                                {formData.brandColorMode === 'mood' ? (
                                    <div className="grid grid-cols-2 gap-2">
                                        {COLOR_MOODS.map((mood) => (
                                            <label
                                                key={mood.value}
                                                className={`flex items-center gap-2 p-3 border rounded-lg cursor-pointer transition-all text-sm ${
                                                    formData.brandColorMood === mood.value
                                                        ? 'border-gray-900 bg-gray-50 ring-1 ring-gray-900'
                                                        : 'border-gray-200 hover:border-gray-300'
                                                }`}
                                            >
                                                <input
                                                    type="radio"
                                                    name="brandColorMood"
                                                    value={mood.value}
                                                    checked={formData.brandColorMood === mood.value}
                                                    onChange={(e) => setFormData({ ...formData, brandColorMood: e.target.value })}
                                                    className="sr-only"
                                                />
                                                <span>{mood.emoji}</span>
                                                <span className="font-medium">{mood.label}</span>
                                            </label>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        <div>
                                            <span className="text-xs font-medium text-gray-500 mb-1 block">메인 컬러</span>
                                            <div className="flex items-center gap-3">
                                                <input
                                                    type="color"
                                                    value={formData.brandColors.main}
                                                    onChange={(e) => setFormData({ ...formData, brandColors: { ...formData.brandColors, main: e.target.value } })}
                                                    className="w-10 h-10 rounded cursor-pointer border border-gray-300"
                                                />
                                                <input
                                                    type="text"
                                                    value={formData.brandColors.main}
                                                    onChange={(e) => setFormData({ ...formData, brandColors: { ...formData.brandColors, main: e.target.value } })}
                                                    placeholder="#3B82F6"
                                                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <span className="text-xs font-medium text-gray-500 mb-1 block">서브 컬러 1</span>
                                            <div className="flex items-center gap-3">
                                                <input
                                                    type="color"
                                                    value={formData.brandColors.sub1}
                                                    onChange={(e) => setFormData({ ...formData, brandColors: { ...formData.brandColors, sub1: e.target.value } })}
                                                    className="w-10 h-10 rounded cursor-pointer border border-gray-300"
                                                />
                                                <input
                                                    type="text"
                                                    value={formData.brandColors.sub1}
                                                    onChange={(e) => setFormData({ ...formData, brandColors: { ...formData.brandColors, sub1: e.target.value } })}
                                                    placeholder="#1E40AF"
                                                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <span className="text-xs font-medium text-gray-500 mb-1 block">서브 컬러 2</span>
                                            <div className="flex items-center gap-3">
                                                <input
                                                    type="color"
                                                    value={formData.brandColors.sub2}
                                                    onChange={(e) => setFormData({ ...formData, brandColors: { ...formData.brandColors, sub2: e.target.value } })}
                                                    className="w-10 h-10 rounded cursor-pointer border border-gray-300"
                                                />
                                                <input
                                                    type="text"
                                                    value={formData.brandColors.sub2}
                                                    onChange={(e) => setFormData({ ...formData, brandColors: { ...formData.brandColors, sub2: e.target.value } })}
                                                    placeholder="#DBEAFE"
                                                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono"
                                                />
                                            </div>
                                        </div>
                                        <div className="flex gap-2 mt-2">
                                            <div className="flex-1 h-8 rounded" style={{ backgroundColor: formData.brandColors.main }} />
                                            <div className="flex-1 h-8 rounded" style={{ backgroundColor: formData.brandColors.sub1 }} />
                                            <div className="flex-1 h-8 rounded" style={{ backgroundColor: formData.brandColors.sub2 }} />
                                        </div>
                                        <p className="text-xs text-gray-400">이 색상 조합은 랜딩페이지에 적용됩니다.</p>
                                    </div>
                                )}
                            </div>

                            <div>
                                <label className={labelClass}>폰트 스타일 *</label>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                    {FONT_STYLES.map((font) => (
                                        <label
                                            key={font.value}
                                            className={`flex flex-col p-3 border rounded-lg cursor-pointer transition-all ${
                                                formData.fontStyle === font.value
                                                    ? 'border-gray-900 bg-gray-50 ring-1 ring-gray-900'
                                                    : 'border-gray-200 hover:border-gray-300'
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="fontStyle"
                                                value={font.value}
                                                checked={formData.fontStyle === font.value}
                                                onChange={(e) => setFormData({ ...formData, fontStyle: e.target.value })}
                                                className="sr-only"
                                            />
                                            <span className="font-bold text-sm">{font.label}</span>
                                            <span className="text-xs text-gray-400">{font.description}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <label className={labelClass}>추가 요청사항 (선택)</label>
                                <textarea
                                    value={formData.additionalNotes}
                                    onChange={(e) => setFormData({ ...formData, additionalNotes: e.target.value })}
                                    placeholder="예: 영문 폰트를 써도 좋아요"
                                    rows={3}
                                    className={`${inputClass} resize-none`}
                                />
                            </div>
                        </section>
                    )}

                    {activeSection === 6 && (
                        <section className="space-y-5">
                            <h3 className={sectionTitleClass}>
                                <Phone size={20} className="inline-block mr-2 text-indigo-500" /> 연락처 및 위치
                            </h3>
                            <div>
                                <label className={labelClass}>연락 수단 (여러 개 가능) *</label>
                                <div className="space-y-3">
                                    {formData.contacts.map((ct, i) => (
                                        <div key={i} className="bg-gray-50 p-3 rounded-lg flex gap-2 items-start">
                                            <div className="flex-1 grid grid-cols-2 gap-2">
                                                <select
                                                    value={ct.type}
                                                    onChange={(e) => {
                                                        const arr = [...formData.contacts];
                                                        arr[i].type = e.target.value;
                                                        setFormData({ ...formData, contacts: arr });
                                                    }}
                                                    className="px-3 py-2 border border-gray-300 rounded-md text-sm"
                                                >
                                                    <option value="">유형 선택</option>
                                                    {CONTACT_TYPES.map((t) => (
                                                        <option key={t.value} value={t.value}>{t.label}</option>
                                                    ))}
                                                </select>
                                                <input
                                                    type="text"
                                                    value={ct.value}
                                                    onChange={(e) => {
                                                        const arr = [...formData.contacts];
                                                        arr[i].value = e.target.value;
                                                        setFormData({ ...formData, contacts: arr });
                                                    }}
                                                    placeholder="010-1234-5678 또는 URL"
                                                    className="px-3 py-2 border border-gray-300 rounded-md text-sm"
                                                />
                                            </div>
                                            {formData.contacts.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeItem('contacts', i)}
                                                    className="text-red-500 hover:text-red-700 p-2 text-sm"
                                                >
                                                    삭제
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => addItem('contacts', { type: '', value: '' })}
                                    className="mt-2 text-sm text-blue-600 hover:text-blue-800 font-medium"
                                >
                                    + 연락처 추가
                                </button>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className={labelClass}>위치 (선택)</label>
                                    <input
                                        type="text"
                                        value={formData.location}
                                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                                        placeholder="예: 서울시 강남구 테헤란로"
                                        className={inputClass}
                                    />
                                </div>
                                <div>
                                    <label className={labelClass}>운영 시간 (선택)</label>
                                    <input
                                        type="text"
                                        value={formData.hours}
                                        onChange={(e) => setFormData({ ...formData, hours: e.target.value })}
                                        placeholder="예: 10:00 - 22:00 (연중무휴)"
                                        className={inputClass}
                                    />
                                </div>
                            </div>
                        </section>
                    )}

                    <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                        <button
                            type="button"
                            onClick={goPrev}
                            disabled={activeSection === 0}
                            className="px-4 py-2 text-sm text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                        >
                            ← 이전
                        </button>
                        {activeSection < sections.length - 1 ? (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.preventDefault();
                                    goNext();
                                }}
                                className="px-4 py-2 text-sm text-white bg-gray-900 rounded-lg hover:bg-gray-800 transition-all"
                            >
                                다음 →
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={handleSubmit}
                                disabled={loading}
                                className="px-6 py-3 bg-gray-900 text-white rounded-xl shadow-lg hover:bg-gray-800 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all transform hover:scale-[1.01] active:scale-[0.99] font-bold"
                            >
                                {loading ? (
                                    <span className="flex items-center gap-2">
                                        <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                        </svg>
                                        AI가 생성 중...
                                    </span>
                                ) : (
                                    <span className="flex items-center gap-2 justify-center">
                                        <Wand2 size={18} /> AI로 랜딩페이지 생성하기
                                    </span>
                                )}
                            </button>
                        )}
                    </div>
                </div>
            </form>
        </>
    );
}
