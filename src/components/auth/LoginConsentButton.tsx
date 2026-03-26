'use client';

import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';

import { CURRENT_POLICY_VERSION } from '@/lib/policy-version';

type LoginConsentButtonProps = {
    error?: string;
};

type RememberedConsent = {
    version: string;
    marketing: boolean;
};

const REMEMBERED_CONSENT_KEY = 'landy_login_consent_v1';

function getErrorMessage(error?: string) {
    switch (error) {
        case 'consent_required':
            return 'GitHub 로그인을 시작하려면 필수 약관 동의가 필요합니다.';
        case 'invalid_oauth_state':
            return '로그인 확인 정보가 만료되었거나 올바르지 않습니다. 다시 시도해주세요.';
        case 'auth_start_failed':
            return 'GitHub 로그인 준비 중 문제가 발생했습니다. 잠시 후 다시 시도해주세요.';
        case 'auth_failed':
            return 'GitHub 로그인 처리 중 문제가 발생했습니다. 다시 시도해주세요.';
        default:
            return '';
    }
}

function readRememberedConsent(): RememberedConsent | null {
    if (typeof window === 'undefined') return null;

    try {
        const raw = window.localStorage.getItem(REMEMBERED_CONSENT_KEY);
        if (!raw) return null;

        const parsed = JSON.parse(raw) as Partial<RememberedConsent>;
        if (parsed?.version !== CURRENT_POLICY_VERSION) return null;

        return {
            version: parsed.version,
            marketing: parsed.marketing === true,
        };
    } catch {
        return null;
    }
}

function rememberConsent(marketing: boolean) {
    if (typeof window === 'undefined') return;

    window.localStorage.setItem(
        REMEMBERED_CONSENT_KEY,
        JSON.stringify({
            version: CURRENT_POLICY_VERSION,
            marketing,
        } satisfies RememberedConsent),
    );
}

export default function LoginConsentButton({ error }: LoginConsentButtonProps) {
    const formRef = useRef<HTMLFormElement>(null);
    const [rememberedConsent] = useState<RememberedConsent | null>(() => readRememberedConsent());
    const [showConsentModal, setShowConsentModal] = useState(false);
    const [termsConsent, setTermsConsent] = useState(Boolean(rememberedConsent));
    const [privacyConsent, setPrivacyConsent] = useState(Boolean(rememberedConsent));
    const [marketingConsent, setMarketingConsent] = useState(rememberedConsent?.marketing === true);
    const [consentError, setConsentError] = useState('');

    const shouldBypassModal = useMemo(() => {
        return Boolean(rememberedConsent) && error !== 'consent_required';
    }, [rememberedConsent, error]);

    const handleStart = () => {
        if (shouldBypassModal) {
            formRef.current?.requestSubmit();
            return;
        }

        setShowConsentModal(true);
    };

    const handleConsentContinue = () => {
        if (!termsConsent || !privacyConsent) {
            setConsentError('필수 항목에 모두 동의해주세요.');
            return;
        }

        rememberConsent(marketingConsent);
        setConsentError('');
        setShowConsentModal(false);
        formRef.current?.requestSubmit();
    };

    const errorMessage = getErrorMessage(error);

    return (
        <>
            <form ref={formRef} method="POST" action="/api/auth/login" className="space-y-4">
                <input type="hidden" name="terms_consent" value={termsConsent ? 'on' : ''} readOnly />
                <input type="hidden" name="privacy_consent" value={privacyConsent ? 'on' : ''} readOnly />
                <input type="hidden" name="marketing_consent" value={marketingConsent ? 'on' : ''} readOnly />

                <button
                    type="button"
                    onClick={handleStart}
                    className="flex w-full items-center justify-center gap-3 rounded-lg bg-gray-900 px-4 py-3 font-medium text-white shadow-sm transition-colors hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-2"
                >
                    <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                            fillRule="evenodd"
                            d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                            clipRule="evenodd"
                        />
                    </svg>
                    GitHub으로 시작하기
                </button>
            </form>

            <p className="mt-4 text-center text-[11px] leading-5 text-gray-500">
                GitHub 로그인을 시작하기 전에 필수 약관 동의가 필요합니다.
            </p>

            {errorMessage && (
                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {errorMessage}
                </div>
            )}

            {showConsentModal && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/45 px-4">
                    <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
                        <h2 className="text-xl font-bold text-gray-900">GitHub 로그인 전 필수 확인</h2>
                        <p className="mt-2 text-sm leading-6 text-gray-600">
                            최초 가입 시도 전 필수 약관에 동의해주세요. 같은 브라우저에서 현재 정책 버전에 이미 동의한 경우에는 다음 로그인부터 다시 묻지 않습니다.
                        </p>

                        <div className="mt-6 space-y-4">
                            <label className="flex items-start gap-3 rounded-xl border border-gray-200 p-4">
                                <input
                                    type="checkbox"
                                    checked={termsConsent}
                                    onChange={(e) => setTermsConsent(e.target.checked)}
                                    className="mt-1 h-4 w-4 rounded border-gray-300"
                                />
                                <span className="text-sm text-gray-700">
                                    <span className="font-semibold text-gray-900">[필수]</span>{' '}
                                    <Link href="/terms" target="_blank" className="underline underline-offset-2">
                                        서비스 이용약관
                                    </Link>
                                    에 동의합니다.
                                </span>
                            </label>

                            <label className="flex items-start gap-3 rounded-xl border border-gray-200 p-4">
                                <input
                                    type="checkbox"
                                    checked={privacyConsent}
                                    onChange={(e) => setPrivacyConsent(e.target.checked)}
                                    className="mt-1 h-4 w-4 rounded border-gray-300"
                                />
                                <span className="text-sm text-gray-700">
                                    <span className="font-semibold text-gray-900">[필수]</span>{' '}
                                    <Link href="/privacy" target="_blank" className="underline underline-offset-2">
                                        개인정보 수집·이용 및 처리방침
                                    </Link>
                                    을 확인하고 동의합니다.
                                </span>
                            </label>

                            <label className="flex items-start gap-3 rounded-xl border border-gray-200 p-4">
                                <input
                                    type="checkbox"
                                    checked={marketingConsent}
                                    onChange={(e) => setMarketingConsent(e.target.checked)}
                                    className="mt-1 h-4 w-4 rounded border-gray-300"
                                />
                                <span className="text-sm text-gray-700">
                                    <span className="font-semibold text-gray-900">[선택]</span> 서비스 개선을 위한 분석/마케팅 정보 수집에 동의합니다.
                                </span>
                            </label>

                            <p className="rounded-xl bg-gray-50 px-4 py-3 text-xs leading-5 text-gray-500">
                                환불정책은 별도 고지 문서입니다.{` `}
                                <Link href="/refund" target="_blank" className="underline underline-offset-2">
                                    환불정책 보기
                                </Link>
                            </p>

                            {consentError && (
                                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                                    {consentError}
                                </div>
                            )}
                        </div>

                        <div className="mt-6 flex items-center justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => {
                                    setShowConsentModal(false);
                                    setConsentError('');
                                }}
                                className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
                            >
                                닫기
                            </button>
                            <button
                                type="button"
                                onClick={handleConsentContinue}
                                className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800"
                            >
                                동의하고 GitHub으로 계속
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
