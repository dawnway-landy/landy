import Link from 'next/link';
import { ArrowRight, CheckCircle2, Globe, MessageSquareText, Palette, Rocket, Sparkles, Zap } from 'lucide-react';

import PublicSiteFooter from '@/components/site/PublicSiteFooter';
import PublicSiteHeader from '@/components/site/PublicSiteHeader';

export default function Home() {
    return (
        <div className="min-h-screen bg-white">
            <PublicSiteHeader />

            <main>
                {/* ─── Hero Section ─── */}
                <section className="relative overflow-hidden bg-[#0a0a14] pb-24 pt-36 sm:pb-32 sm:pt-48">
                    {/* Background blobs */}
                    <div className="pointer-events-none absolute inset-0 -z-0 overflow-hidden">
                        <div className="animate-blob absolute left-[10%] top-[20%] h-96 w-96 rounded-full bg-indigo-600 opacity-20 blur-3xl filter" />
                        <div className="animate-blob animation-delay-2000 absolute right-[10%] top-[15%] h-80 w-80 rounded-full bg-purple-600 opacity-20 blur-3xl filter" />
                        <div className="animate-blob animation-delay-4000 absolute bottom-[10%] left-[35%] h-72 w-72 rounded-full bg-pink-600 opacity-15 blur-3xl filter" />
                    </div>

                    {/* Dot grid overlay */}
                    <div
                        className="pointer-events-none absolute inset-0 opacity-[0.04]"
                        style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '32px 32px' }}
                    />

                    <div className="relative z-10 mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
                        {/* Badge */}
                        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-indigo-300 backdrop-blur-sm">
                            <Sparkles size={14} />
                            <span>베타 기간 동안 무료로 이용하세요</span>
                        </div>

                        <h1 className="mb-6 text-5xl font-extrabold leading-tight tracking-tight text-white sm:text-7xl">
                            AI가 만드는
                            <br />
                            <span className="gradient-text">전환형 랜딩페이지</span>
                        </h1>

                        <p className="mx-auto mb-10 max-w-2xl text-lg leading-relaxed text-gray-400 sm:text-xl">
                            비즈니스 정보를 입력하면 AI가 카피, 구조, 디자인 초안을 한 번에 만들어드립니다.
                            <br className="hidden sm:block" />
                            기획부터 배포까지, 전 과정을 Landy 하나로 해결해보세요.
                        </p>

                        <div className="flex flex-wrap justify-center gap-4">
                            <Link
                                href="/login"
                                className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 px-8 py-4 text-base font-bold text-white shadow-lg shadow-indigo-500/25 transition-all hover:scale-105 hover:shadow-indigo-500/40"
                            >
                                <span className="relative z-10">무료로 시작하기</span>
                                <ArrowRight size={18} className="relative z-10 transition-transform group-hover:translate-x-1" />
                            </Link>
                            <Link
                                href="/pricing"
                                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-8 py-4 text-base font-semibold text-gray-300 backdrop-blur-sm transition-all hover:border-white/30 hover:bg-white/10 hover:text-white"
                            >
                                가격 안내 보기
                            </Link>
                        </div>

                        {/* Social proof */}
                        <p className="mt-10 text-sm text-gray-600">
                            신용카드 없이 시작 · 설치 불필요 · 즉시 결과물 생성
                        </p>
                    </div>
                </section>

                {/* ─── How It Works Section ─── */}
                <section className="bg-[#0d0d1a] py-24">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="mb-16 text-center">
                            <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-indigo-400">3단계로 완성</p>
                            <h2 className="text-3xl font-bold text-white sm:text-4xl">입력하고, 다듬고, 배포하세요</h2>
                            <p className="mt-4 text-gray-500">복잡한 과정 없이 랜딩페이지를 만드는 가장 빠른 방법</p>
                        </div>

                        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                            {/* Step 1 */}
                            <div className="group relative overflow-hidden rounded-2xl border border-white/8 bg-white/4 p-8 transition-all hover:border-indigo-500/40 hover:bg-white/6">
                                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30">
                                    <MessageSquareText size={22} />
                                </div>
                                <div className="mb-2 text-xs font-bold uppercase tracking-widest text-indigo-400">Step 1</div>
                                <h3 className="mb-3 text-xl font-bold text-white">정보 입력</h3>
                                <p className="text-sm leading-relaxed text-gray-500">
                                    업종, 타겟 고객, 서비스의 핵심 소구점만 입력하세요. 나머지는 AI가 판단합니다.
                                </p>
                                <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-indigo-500/10 blur-2xl transition-all group-hover:bg-indigo-500/20" />
                            </div>

                            {/* Step 2 */}
                            <div className="group relative overflow-hidden rounded-2xl border border-white/8 bg-white/4 p-8 transition-all hover:border-purple-500/40 hover:bg-white/6">
                                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-purple-500/15 text-purple-400 ring-1 ring-purple-500/30">
                                    <Zap size={22} />
                                </div>
                                <div className="mb-2 text-xs font-bold uppercase tracking-widest text-purple-400">Step 2</div>
                                <h3 className="mb-3 text-xl font-bold text-white">AI 자동 생성</h3>
                                <p className="text-sm leading-relaxed text-gray-500">
                                    전환 중심의 카피, 레이아웃, 테마 컬러를 AI가 한 번에 구성합니다. 수십 초면 충분합니다.
                                </p>
                                <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-purple-500/10 blur-2xl transition-all group-hover:bg-purple-500/20" />
                            </div>

                            {/* Step 3 */}
                            <div className="group relative overflow-hidden rounded-2xl border border-white/8 bg-white/4 p-8 transition-all hover:border-pink-500/40 hover:bg-white/6">
                                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-pink-500/15 text-pink-400 ring-1 ring-pink-500/30">
                                    <Globe size={22} />
                                </div>
                                <div className="mb-2 text-xs font-bold uppercase tracking-widest text-pink-400">Step 3</div>
                                <h3 className="mb-3 text-xl font-bold text-white">편집 후 배포</h3>
                                <p className="text-sm leading-relaxed text-gray-500">
                                    빌더에서 텍스트와 이미지를 다듬고, 바로 배포하세요. 별도 서버나 개발자 없이도 됩니다.
                                </p>
                                <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-pink-500/10 blur-2xl transition-all group-hover:bg-pink-500/20" />
                            </div>
                        </div>
                    </div>
                </section>

                {/* ─── Feature Highlights ─── */}
                <section className="bg-[#09090f] py-24">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="mb-16 text-center">
                            <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-purple-400">왜 Landy인가요?</p>
                            <h2 className="text-3xl font-bold text-white sm:text-4xl">결과물에 바로 도달하는 방법</h2>
                        </div>

                        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
                            <div className="flex flex-col items-start rounded-2xl border border-white/6 bg-gradient-to-b from-white/5 to-transparent p-8">
                                <div className="mb-4 rounded-lg bg-indigo-500/15 p-3 text-indigo-400">
                                    <Rocket size={24} />
                                </div>
                                <h3 className="mb-2 text-lg font-bold text-white">초고속 시작</h3>
                                <p className="text-sm leading-relaxed text-gray-500">
                                    기획, 카피라이팅, 구조 설계를 AI가 동시에 처리합니다. 아이디어에서 페이지까지 수십 초.
                                </p>
                            </div>

                            <div className="flex flex-col items-start rounded-2xl border border-white/6 bg-gradient-to-b from-white/5 to-transparent p-8">
                                <div className="mb-4 rounded-lg bg-purple-500/15 p-3 text-purple-400">
                                    <Palette size={24} />
                                </div>
                                <h3 className="mb-2 text-lg font-bold text-white">즉시 편집 가능한 빌더</h3>
                                <p className="text-sm leading-relaxed text-gray-500">
                                    텍스트, 이미지, 컬러, SEO 메타정보까지 브라우저에서 바로 수정할 수 있습니다.
                                </p>
                            </div>

                            <div className="flex flex-col items-start rounded-2xl border border-white/6 bg-gradient-to-b from-white/5 to-transparent p-8">
                                <div className="mb-4 rounded-lg bg-pink-500/15 p-3 text-pink-400">
                                    <Globe size={24} />
                                </div>
                                <h3 className="mb-2 text-lg font-bold text-white">서버리스 배포</h3>
                                <p className="text-sm leading-relaxed text-gray-500">
                                    별도의 서버 준비 없이 완성된 페이지를 즉시 공개할 수 있습니다. 운영 부담 제로.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ─── Beta Pricing Section ─── */}
                <section className="bg-[#0a0a14] py-24">
                    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
                        <div className="relative overflow-hidden rounded-3xl border border-indigo-500/20 bg-gradient-to-br from-indigo-950/60 via-purple-950/40 to-[#0a0a14] p-10 shadow-2xl shadow-indigo-900/20 sm:p-14">
                            {/* Glow */}
                            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-indigo-600/20 blur-3xl" />
                            <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-purple-600/15 blur-3xl" />

                            <div className="relative z-10 text-center">
                                <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-4 py-1.5 text-sm font-semibold text-indigo-300">
                                    <Zap size={14} />
                                    현재 베타 운영 중
                                </span>

                                <h2 className="mb-3 text-4xl font-extrabold text-white sm:text-5xl">
                                    지금은 무료입니다
                                </h2>
                                <p className="mb-8 text-gray-400">
                                    과금보다 안정적인 배포 경험을 먼저 맞추는 단계입니다.
                                    <br />
                                    정식 출시 전까지 생성과 배포를 모두 무료로 이용하세요.
                                </p>

                                <ul className="mx-auto mb-10 max-w-md space-y-3 text-left">
                                    {[
                                        'AI 랜딩페이지 초안 자동 생성',
                                        '업종·타겟에 맞는 카피 및 레이아웃',
                                        '빌더에서 텍스트·이미지·컬러 자유 편집',
                                        'SEO 메타정보 설정 가이드 제공',
                                        '별도 서버 없이 즉시 배포 가능',
                                    ].map((item) => (
                                        <li key={item} className="flex items-center gap-3 text-sm text-gray-300">
                                            <CheckCircle2 size={18} className="shrink-0 text-indigo-400" />
                                            {item}
                                        </li>
                                    ))}
                                </ul>

                                <Link
                                    href="/login"
                                    className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 px-10 py-4 text-base font-bold text-white shadow-lg shadow-indigo-500/30 transition-all hover:scale-105 hover:shadow-indigo-500/50"
                                >
                                    지금 무료로 시작하기
                                    <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
                                </Link>

                                <p className="mt-4 text-xs text-gray-600">
                                    신용카드 불필요 · 가입 즉시 사용 가능
                                </p>
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            <PublicSiteFooter />
        </div>
    );
}
