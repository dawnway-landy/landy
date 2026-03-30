export interface User {
    id: string;
    github_id: number;
    github_username: string;
    github_email: string | null;
    github_avatar_url: string | null;
    github_access_token: string | null;
    installation_id: number | null;
    free_generation_used: boolean;
    beta_project_created: boolean;
    is_banned: boolean;
    is_beta_approved: boolean;
    beta_approved_at: string | null;
    terms_agreed_at: string | null;
    privacy_agreed_at: string | null;
    policy_version: string | null;
    marketing_consent: boolean;
    marketing_consent_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface Campaign {
    id: string;
    user_id: string;
    name: string;
    slug: string;
    status: 'draft' | 'preview' | 'paid' | 'published';
    business_info: BusinessInfo | null;
    html_content: string | null;
    css_content: string | null;
    js_content: string | null;
    preview_html: string | null;
    repo_name: string | null;
    published_url: string | null;
    regeneration_count: number;
    created_at: string;
    updated_at: string;
}

export interface Payment {
    id: string;
    user_id: string;
    campaign_id: string;
    type: 'generation' | 'deploy';
    amount: number;
    status: 'pending' | 'completed' | 'failed' | 'cancelled';
    order_id: string | null;
    payment_key: string | null;
    created_at: string;
    updated_at: string;
}

export interface BusinessInfo {
    siteName: string;
    description: string;
    industry: string;
    contactType: 'phone' | 'kakao' | 'email' | 'naver' | 'visit';
    contactValue: string;
    products: Product[];
    reviews: Review[];
    location?: string;
    hours?: string;
    colorTheme: 'trust' | 'cute' | 'premium' | 'clean' | 'warm';
    additionalNotes?: string;
}

export interface Product {
    name: string;
    price: string;
    description?: string;
}

export interface Review {
    content: string;
    author: string;
}
