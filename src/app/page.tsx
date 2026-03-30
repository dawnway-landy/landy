import Link from 'next/link';
import { ArrowRight, CheckCircle2, Globe, Palette, Rocket, Server, Zap } from 'lucide-react';

import PublicSiteFooter from '@/components/site/PublicSiteFooter';
import PublicSiteHeader from '@/components/site/PublicSiteHeader';

export default function Home() {
    return (
        <div className="min-h-screen bg-white">
            <PublicSiteHeader />

            <main>
                <section className="relative overflow-hidden pb-20 pt-32 sm:pb-24 sm:pt-40">
                    <div className="relative z-10 mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
                        <h1 className="mb-8 text-4xl font-extrabold tracking-tight text-gray-900 sm:text-6xl">
                            AI가 만드는
                            <br />
                            <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                                전환형 랜딩페이지
                            </span>
                        </h1>
                        <p className="mx-auto mb-10 mt-4 max-w-2xl text-xl text-gray-500">
                            기획부터 초안 생성, 수정, 배포까지 한 번에.
                            <br />
                            비즈니스 정보만 입력하면 Landy가 바로 페이지를 만들어줍니다.
                        </p>
                        <div className="flex flex-wrap justify-center gap-4">
                            <Link
                                href="/login"
                                className="rounded-full bg-gray-900 px-8 py-4 text-lg font-bold text-white shadow-lg transition-all hover:scale-105 hover:bg-gray-800"
                            >
                                베타 무료로 시작하기 &rarr;
                            </Link>
                            <Link
                                href="/pricing"
                                className="rounded-full border border-gray-200 bg-white px-8 py-4 text-lg font-semibold text-gray-700 transition-colors hover:border-gray-300 hover:text-gray-900"
                            >
                                가격 안내 보기
                            </Link>
                        </div>
                    </div>

                    <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-full w-full -translate-x-1/2 overflow-hidden">
                        <div className="absolute left-[20%] top-[20%] h-72 w-72 animate-blob rounded-full bg-purple-200 opacity-70 mix-blend-multiply blur-xl filter"></div>
                        <div className="absolute right-[20%] top-[20%] h-72 w-72 animate-blob rounded-full bg-yellow-200 opacity-70 mix-blend-multiply blur-xl filter animation-delay-2000"></div>
                        <div className="absolute -bottom-8 left-[30%] h-72 w-72 animate-blob rounded-full bg-pink-200 opacity-70 mix-blend-multiply blur-xl filter animation-delay-4000"></div>
                    </div>
                </section>

                <section className="bg-gray-50 py-24">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="mb-16 text-center">
                            <h2 className="text-3xl font-bold text-gray-900">왜 Landy인가요?</h2>
                            <p className="mt-4 text-lg text-gray-500">복잡한 제작 과정 없이 결과물에 바로 도달하도록 설계했습니다.</p>
                        </div>

                        <div className="grid grid-cols-1 gap-12 md:grid-cols-3">
                            <div className="rounded-2xl border border-gray-100 bg-white p-8 shadow-sm">
                                <div className="mb-4 flex justify-center">
                                    <Rocket size={40} className="text-blue-500" />
                                </div>
                                <h3 className="mb-2 text-xl font-bold">초고속 시작</h3>
                                <p className="text-gray-600">AI가 기획과 카피, 구조를 한 번에 잡아 MVP 속도를 올려줍니다.</p>
                            </div>

                            <div className="rounded-2xl border border-gray-100 bg-white p-8 shadow-sm">
                                <div className="mb-4 flex justify-center">
                                    <Palette size={40} className="text-pink-500" />
                                </div>
                                <h3 className="mb-2 text-xl font-bold">즉시 편집 가능한 빌더</h3>
                                <p className="text-gray-600">테마 컬러, 텍스트, 이미지, SEO 정보까지 브라우저에서 바로 수정할 수 있습니다.</p>
                            </div>

                            <div className="rounded-2xl border border-gray-100 bg-white p-8 shadow-sm">
                                <div className="mb-4 flex justify-center">
                                    <Globe size={40} className="text-green-500" />
                                </div>
                                <h3 className="mb-2 text-xl font-bold">GitHub Pages 배포</h3>
                                <p className="text-gray-600">서버를 따로 준비하지 않아도 GitHub 기반으로 빠르게 공개할 수 있습니다.</p>
                            </div>
                        </div>
                    </div>
                </section>

                <section id="pricing" className="bg-white py-24">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="mb-16 text-center">
                            <h2 className="text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
                                지금은 MVP 베타 운영 중입니다
                            </h2>
                            <p className="mt-4 text-xl text-gray-500">
                                과금보다는 배포 가능한 안정성을 먼저 맞추는 단계입니다.
                            </p>
                        </div>

                        <div className="mx-auto mb-12 grid max-w-4xl grid-cols-1 gap-8 md:grid-cols-2">
                            <div className="relative overflow-hidden rounded-3xl border border-gray-100 bg-gray-50 p-8 transition-shadow hover:shadow-lg">
                                <div className="mb-8">
                                    <span className="mb-6 inline-flex items-center rounded-full bg-blue-100 px-4 py-1.5 text-sm font-semibold text-blue-800">
                                        옵션 1: 템플릿으로 시작
                                    </span>
                                    <h3 className="mb-2 text-2xl font-bold text-gray-900">기본 템플릿 편집</h3>
                                    <div className="mt-4 flex items-baseline text-4xl font-extrabold text-gray-900">무료</div>
                                    <p className="mt-2 text-sm text-gray-500">빠르게 구조를 잡고 직접 내용을 수정하고 싶은 팀에 적합합니다.</p>
                                </div>
                                <ul className="mb-8 space-y-4">
                                    <li className="flex items-start">
                                        <CheckCircle2 className="h-6 w-6 shrink-0 text-green-500" />
                                        <span className="ml-3 text-gray-600">제공 템플릿을 바로 복제해 사용할 수 있습니다.</span>
                                    </li>
                                    <li className="flex items-start">
                                        <CheckCircle2 className="h-6 w-6 shrink-0 text-green-500" />
                                        <span className="ml-3 text-gray-600">빌더에서 텍스트와 이미지, 색상을 빠르게 수정합니다.</span>
                                    </li>
                                    <li className="flex items-start">
                                        <CheckCircle2 className="h-6 w-6 shrink-0 text-green-500" />
                                        <span className="ml-3 text-gray-600">로고와 브랜드 컬러를 즉시 반영할 수 있습니다.</span>
                                    </li>
                                </ul>
                            </div>

                            <div className="relative overflow-hidden rounded-3xl border-2 border-blue-500 bg-white p-8 shadow-xl ring-4 ring-blue-500/10">
                                <div className="absolute right-0 top-0 -mr-8 -mt-8 h-32 w-32 rounded-full bg-blue-500 opacity-10 blur-2xl"></div>
                                <div className="relative z-10 mb-8">
                                    <span className="mb-6 inline-flex items-center rounded-full bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-1.5 text-sm font-semibold text-white">
                                        <Zap size={16} className="mr-1" />
                                        옵션 2: AI 자동 생성
                                    </span>
                                    <h3 className="mb-2 text-2xl font-bold text-gray-900">AI 랜딩 초안 생성</h3>
                                    <div className="mt-4 flex flex-col justify-start">
                                        <div className="flex items-baseline text-4xl font-extrabold text-gray-900">베타 기간 무료</div>
                                        <span className="mt-1 text-sm font-medium text-gray-500">배포 후 고도화 시 과금 정책을 다시 정리할 예정입니다.</span>
                                    </div>
                                    <p className="mt-2 text-sm text-gray-500">업종과 고객 정보를 입력하면 AI가 문구, 구조, 스타일 초안을 함께 잡아줍니다.</p>
                                </div>
                                <ul className="relative z-10 mb-8 space-y-4">
                                    <li className="flex items-start">
                                        <CheckCircle2 className="h-6 w-6 shrink-0 text-blue-500" />
                                        <span className="ml-3 text-gray-600"><strong>전환 중심 카피 초안 자동 생성</strong></span>
                                    </li>
                                    <li className="flex items-start">
                                        <CheckCircle2 className="h-6 w-6 shrink-0 text-blue-500" />
                                        <span className="ml-3 text-gray-600">업종에 맞는 레이아웃과 테마 컬러 반영</span>
                                    </li>
                                    <li className="flex items-start">
                                        <CheckCircle2 className="h-6 w-6 shrink-0 text-blue-500" />
                                        <span className="ml-3 text-gray-600">생성 후에도 빌더에서 필요한 부분만 다시 다듬을 수 있습니다.</span>
                                    </li>
                                </ul>
                            </div>
                        </div>

                        <div className="mx-auto max-w-4xl">
                            <div className="relative flex flex-col items-center justify-between overflow-hidden rounded-3xl bg-gradient-to-r from-gray-900 to-gray-800 p-8 shadow-2xl md:flex-row sm:p-10">
                                <div
                                    className="absolute inset-0 opacity-10"
                                    style={{ backgroundImage: 'radial-gradient(circle at 10px 10px, white 1px, transparent 0)', backgroundSize: '40px 40px' }}
                                />
                                <div className="relative z-10 mb-6 text-center md:mb-0 md:text-left">
                                    <div className="mb-2 flex items-center justify-center gap-2 text-sm font-semibold tracking-wider text-blue-300 md:justify-start">
                                        <Server size={20} />
                                        <span>마지막 단계: 배포</span>
                                    </div>
                                    <h3 className="mb-2 text-2xl font-bold text-white sm:text-3xl">완성된 페이지를 바로 공개하세요</h3>
                                    <p className="text-gray-300">GitHub 연동만 되어 있으면 별도 서버 없이 페이지를 배포할 수 있습니다.</p>

                                    <ul className="mt-4 space-y-2 text-sm text-gray-400">
                                        <li className="flex items-center justify-center gap-2 md:justify-start">
                                            <CheckCircle2 size={16} className="text-green-400" />
                                            GitHub Pages 기반 정적 배포
                                        </li>
                                        <li className="flex items-center justify-center gap-2 md:justify-start">
                                            <CheckCircle2 size={16} className="text-green-400" />
                                            SEO 설정과 폼 연동 가이드 제공
                                        </li>
                                    </ul>
                                </div>

                                <div className="relative z-10 min-w-[240px] rounded-2xl border border-white/20 bg-white/10 p-6 text-center backdrop-blur-sm">
                                    <p className="mb-1 text-sm font-medium text-gray-300">현재 베타 정책</p>
                                    <div className="flex items-baseline justify-center text-4xl font-extrabold text-white">FREE</div>
                                    <p className="mt-2 text-sm text-gray-300">MVP 출시 전까지 생성과 배포를 무료로 운영합니다.</p>
                                    <Link
                                        href="/pricing"
                                        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 font-bold text-gray-900 transition-colors hover:bg-gray-100"
                                    >
                                        가격 정책 자세히 보기 <ArrowRight size={18} />
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            <PublicSiteFooter />
        </div>
    );
}
