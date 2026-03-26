'use client';

import { Lightbulb, Camera, PenTool, Search, BarChart2 } from 'lucide-react';

export default function GuidesIndexPage() {
    return (
        <div className="max-w-4xl mx-auto px-4 py-12">
            <div className="text-center mb-12">
                <div className="flex justify-center mb-4"><Lightbulb size={48} className="text-yellow-500" /></div>
                <h1 className="text-3xl font-extrabold text-gray-900 mb-4">가이드 및 꿀팁</h1>
                <p className="text-lg text-gray-600">
                    성공적인 랜딩페이지 제작과 배포를 위해 필요한 모든 팁을 모아두었습니다.
                </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
                {/* 일반 가이드 예시 (추후 콘텐츠 추가 필요) */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
                    <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mb-4">
                        <Camera size={24} />
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 mb-2">무료 고화질 이미지 구하기</h2>
                    <p className="text-gray-600 text-sm mb-4">
                        랜딩페이지의 퀄리티를 한 단계 높여주는 상업용 무료 이미지 제공 사이트들을 소개합니다.
                    </p>
                    <button disabled className="text-blue-600 text-sm font-bold opacity-50 cursor-not-allowed">
                        준비 중입니다
                    </button>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
                    <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center mb-4">
                        <PenTool size={24} />
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 mb-2">전환율을 높이는 카피라이팅 팁</h2>
                    <p className="text-gray-600 text-sm mb-4">
                        고객의 마음을 움직여 결제/문의로 이어지게 하는 문구 작성법의 비밀을 알려드립니다.
                    </p>
                    <button disabled className="text-purple-600 text-sm font-bold opacity-50 cursor-not-allowed">
                        준비 중입니다
                    </button>
                </div>

                {/* 실무 연동 가이드 안내 */}
                <div className="md:col-span-2 bg-gray-50 p-8 rounded-2xl border border-gray-200 mt-6 relative overflow-hidden">
                    <div className="relative z-10">
                        <span className="inline-block px-3 py-1 bg-gray-200 text-gray-800 text-xs font-bold rounded-full mb-4">
                            고급 설정 안내
                        </span>
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">실무 연동 가이드는 어디 있나요?</h2>
                        <p className="text-gray-600 mb-6 max-w-2xl">
                            <strong>[<Search size={18} className="inline-block mx-1" /> SEO(구글/네이버) 연동]</strong>과 <strong>[<BarChart2 size={18} className="inline-block mx-1" /> 구글 폼 연동]</strong> 가이드는
                            프로젝트별 고유 데이터를 사용하기 때문에, <strong>&quot;개별 프로젝트 빌더 화면(배포 완료 후)&quot;</strong> 내에서 직접 제공됩니다.
                        </p>
                        <div className="flex gap-4 flex-wrap">
                            <span className="flex items-center gap-2 bg-white px-4 py-2 border border-gray-200 rounded-lg text-sm font-semibold text-gray-700">
                                <Search size={16} className="text-blue-500" /> 검색엔진 최적화 (SEO)
                            </span>
                            <span className="flex items-center gap-2 bg-white px-4 py-2 border border-gray-200 rounded-lg text-sm font-semibold text-gray-700">
                                <BarChart2 size={16} className="text-green-500" /> 구글 시트 폼 연동
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
