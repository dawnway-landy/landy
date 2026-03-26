import Link from 'next/link';
import { Lock } from 'lucide-react';
import ImageModal from '@/components/ui/ImageModal';
import { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'GitHub 가입 가이드 - Landy',
};

export default function GitHubGuidePage() {
    return (
        <div className="max-w-xl mx-auto px-4 py-8">
            <div className="text-center mb-8">
                <div className="w-16 h-16 bg-gray-900 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                    </svg>
                </div>
                <h1 className="text-2xl font-bold text-gray-900">GitHub 가입하고 시작하기</h1>
                <p className="mt-2 text-gray-600">
                    GitHub 계정만 있으면 3분 만에 내 사이트를 만들 수 있습니다.
                </p>
            </div>

            {/* GitHub 안심 설명 */}
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
                <div className="flex items-start gap-3">
                    <Lock size={24} className="mt-0.5 text-blue-500 flex-shrink-0" />
                    <div>
                        <h3 className="text-sm font-bold text-blue-900 mb-1">GitHub이 뭔가요?</h3>
                        <p className="text-xs text-blue-700 leading-relaxed">
                            GitHub은 <strong>마이크로소프트</strong>가 운영하는 세계 최대의 소프트웨어 개발 플랫폼입니다.
                            전 세계 1억 명 이상의 개발자가 사용하고 있으며,
                            Landy는 GitHub을 통해 여러분의 랜딩페이지를 <strong>안전하게 호스팅</strong>해드립니다.
                            별도 비용 없이 <strong>무료로 사이트를 운영</strong>할 수 있어요.
                        </p>
                    </div>
                </div>
            </div>

            <div className="space-y-8 bg-white p-6 rounded-xl shadow-sm border border-gray-200">

                {/* Step 1 */}
                <div className="relative pl-8 border-l-2 border-gray-200 pb-8 last:pb-0 last:border-0">
                    <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-gray-900 ring-4 ring-white" />
                    <h3 className="text-lg font-bold text-gray-900 mb-2">1. 이메일 입력</h3>
                    <p className="text-sm text-gray-600 mb-3">
                        아래 버튼을 눌러 GitHub 가입 페이지를 열고, <strong>이메일 주소</strong>를 입력하세요.
                    </p>
                    <a
                        href="https://github.com/signup"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-gray-100 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-200 transition-colors border border-gray-300"
                    >
                        GitHub 가입 페이지 열기 ↗
                    </a>
                </div>

                {/* Step 2 */}
                <div className="relative pl-8 border-l-2 border-gray-200 pb-8 last:pb-0 last:border-0">
                    <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-gray-900 ring-4 ring-white" />
                    <h3 className="text-lg font-bold text-gray-900 mb-2">2. 비밀번호 및 닉네임 설정</h3>
                    <p className="text-sm text-gray-600 mb-3">
                        사용하실 <strong>비밀번호</strong>와 <strong>닉네임(Username)</strong>을 입력하세요.<br />
                        <span className="text-xs text-gray-400">* Username은 나중에 내 사이트 주소의 일부가 됩니다. (예: username.github.io)</span>
                    </p>
                    <ImageModal src="/images/signUpScreen.png" alt="GitHub 가입 화면 예시" />
                </div>

                {/* Step 3 */}
                <div className="relative pl-8 border-l-2 border-gray-200 pb-8 last:pb-0 last:border-0">
                    <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-gray-900 ring-4 ring-white" />
                    <h3 className="text-lg font-bold text-gray-900 mb-2">3. Landy로 돌아와 로그인</h3>
                    <p className="text-sm text-gray-600 mb-3">
                        가입을 완료하셨다면, 아래 버튼을 눌러 로그인하세요.<br />
                        GitHub 로그인 화면이 나타나면 방금 만든 <strong>아이디와 비밀번호</strong>를 입력하고 <strong className="text-green-700">Sign in</strong>을 클릭하세요.
                    </p>
                    <ImageModal src="/images/loginScreen.png" alt="GitHub 로그인 화면" />
                </div>

                {/* Step 4 */}
                <div className="relative pl-8 border-l-2 border-green-500 pb-0 last:pb-0 last:border-0">
                    <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-green-500 ring-4 ring-white animate-pulse" />
                    <h3 className="text-lg font-bold text-gray-900 mb-2">4. 앱 권한 승인</h3>
                    <p className="text-sm text-gray-600 mb-3">
                        아래와 같은 권한 요청 화면이 나타납니다.<br />
                        초록색 <strong className="text-green-700">Authorize</strong> 버튼을 클릭하면 모든 준비가 완료됩니다!
                    </p>
                    <ImageModal src="/images/loginAccept.png" alt="GitHub 앱 권한 승인 화면" />

                    <div className="mt-4 bg-green-50 border border-green-200 rounded-lg p-3">
                        <p className="text-xs text-green-700 leading-relaxed">
                            <Lock size={16} className="inline-block mr-1 text-blue-500" /> <strong>안심하세요!</strong> Landy는 여러분의 비밀번호를 저장하지 않습니다.
                            GitHub의 공식 인증(OAuth)을 통해 안전하게 연결되며, 언제든 연결을 해제할 수 있습니다.
                        </p>
                    </div>

                    <Link
                        href="/login"
                        className="mt-4 inline-flex w-full items-center justify-center px-4 py-3 bg-gray-900 text-white font-bold rounded-lg hover:bg-gray-800 transition-colors shadow-lg transform hover:scale-[1.02]"
                    >
                        GitHub로 로그인하고 시작하기 &rarr;
                    </Link>
                </div>
            </div>

            <div className="mt-8 text-center">
                <Link href="/login" className="text-sm text-gray-500 hover:text-gray-900 hover:underline">
                    &larr; 이전 화면으로 돌아가기
                </Link>
            </div>

        </div>
    );
}
