export interface BusinessInfo {
    siteName: string;
    description: string;
    industry: string;
    targetCustomer: string;
    coreMessage: string;
    ctaType: string;
    ctaButtonText: string;
    ctaMode: 'form' | 'url';
    formFields?: FormField[];
    targetUrl?: string;
    features: Feature[];
    reviews: Review[];
    certifications: Certification[];
    portfolioImages: UploadedImage[];
    contacts: ContactInfo[];
    location?: string;
    hours?: string;
    logo?: UploadedImage;
    brandColorMode: 'hex' | 'mood';
    brandColors?: BrandColors;
    brandColorMood?: string;
    fontStyle: string;
    additionalNotes?: string;
}

export interface Feature {
    title: string;
    description?: string;
}

export interface FormField {
    id: string;
    type: 'text' | 'email' | 'tel' | 'number' | 'textarea';
    label: string;
    placeholder?: string;
    required: boolean;
}

export interface Review {
    content: string;
    author: string;
}

export interface Certification {
    title: string;
    year?: string;
}

export interface ContactInfo {
    type: string;
    value: string;
}

export interface UploadedImage {
    data: string;
    filename: string;
}

export interface BrandColors {
    main: string;
    sub1: string;
    sub2: string;
}

export const INDUSTRIES = [
    { value: 'cafe', label: '카페/베이커리' },
    { value: 'restaurant', label: '외식업' },
    { value: 'beauty', label: '미용/뷰티' },
    { value: 'health', label: '건강/헬스' },
    { value: 'education', label: '교육/학원' },
    { value: 'retail', label: '소매/판매' },
    { value: 'service', label: '서비스업' },
    { value: 'consulting', label: '컨설팅/전문직' },
    { value: 'it', label: 'IT/기술' },
    { value: 'portfolio', label: '포트폴리오/개인 브랜딩' },
    { value: 'other', label: '기타' },
] as const;

export const CTA_TYPES = [
    { value: 'free-trial', label: '무료 체험 신청' },
    { value: 'consultation', label: '상담 예약' },
    { value: 'newsletter', label: '뉴스레터 구독' },
    { value: 'purchase', label: '구매하기' },
    { value: 'inquiry', label: '문의하기' },
    { value: 'reservation', label: '예약하기' },
    { value: 'download', label: '자료 다운로드' },
    { value: 'signup', label: '회원가입' },
    { value: 'quote', label: '견적 요청' },
    { value: 'other', label: '직접 입력' },
] as const;

export const COLOR_MOODS = [
    { value: 'trust', label: '신뢰감 있는 블루', emoji: '🔵', colors: '#1E3A5F, #2563EB' },
    { value: 'warm', label: '따뜻한 오렌지', emoji: '🟠', colors: '#92400E, #F59E0B' },
    { value: 'bright', label: '밝고 경쾌한 옐로', emoji: '🟡', colors: '#CA8A04, #FDE047' },
    { value: 'clean', label: '심플한 모노톤', emoji: '⚪', colors: '#18181B, #F4F4F5' },
    { value: 'premium', label: '고급스러운 골드', emoji: '🟤', colors: '#78350F, #D4A574' },
    { value: 'natural', label: '자연스러운 그린', emoji: '🟢', colors: '#14532D, #22C55E' },
    { value: 'creative', label: '감각적인 퍼플', emoji: '🟣', colors: '#581C87, #A855F7' },
] as const;

export const FONT_STYLES = [
    { value: 'modern', label: '모던', description: '깔끔하고 선명한 느낌' },
    { value: 'classic', label: '클래식', description: '안정적이고 정돈된 느낌' },
    { value: 'friendly', label: '친근함', description: '가볍고 접근하기 쉬운 느낌' },
    { value: 'professional', label: '전문적', description: '신뢰감 있고 비즈니스적인 느낌' },
    { value: 'bold', label: '강렬함', description: '임팩트 있고 힘 있는 느낌' },
    { value: 'minimal', label: '미니멀', description: '최소한의 요소로 정리된 느낌' },
] as const;

export const CONTACT_TYPES = [
    { value: 'phone', label: '전화 문의' },
    { value: 'kakao', label: '카카오톡 문의' },
    { value: 'naver', label: '네이버 예약' },
    { value: 'visit', label: '방문 예약' },
    { value: 'email', label: '이메일 문의' },
    { value: 'instagram', label: '인스타그램 DM' },
    { value: 'website', label: '홈페이지 링크' },
] as const;
