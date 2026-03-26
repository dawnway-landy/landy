'use client';

import { useState } from 'react';

import ImageModal from '@/components/ui/ImageModal';

export default function LoginGuide() {
    const [open, setOpen] = useState(false);

    return (
        <div className="mt-8">
            <button
                onClick={() => setOpen((prev) => !prev)}
                className="flex w-full items-center justify-center gap-2 text-sm text-gray-500 transition-colors hover:text-gray-700"
            >
                <span>{open ? '−' : '+'}</span>
                <span className="font-medium">처음 로그인 가이드</span>
            </button>

            {open && (
                <div className="mt-4 space-y-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                    <p className="text-center text-sm text-gray-600">
                        처음 로그인하시면 아래와 같은 화면이 보일 수 있습니다.
                        <br />
                        모두 GitHub 공식 로그인 및 권한 확인 화면입니다.
                    </p>

                    <div className="space-y-2">
                        <div className="flex items-center gap-2">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-900 text-xs font-bold text-white">
                                1
                            </span>
                            <h4 className="text-sm font-bold text-gray-900">GitHub 로그인</h4>
                        </div>
                        <p className="ml-8 mb-2 text-xs text-gray-500">
                            GitHub 계정의 아이디와 비밀번호를 입력하고 <strong className="text-gray-900">Sign in</strong> 버튼을 눌러주세요.
                        </p>
                        <div className="ml-8">
                            <ImageModal src="/images/loginScreen.png" alt="GitHub 로그인 화면" />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center gap-2">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-900 text-xs font-bold text-white">
                                2
                            </span>
                            <h4 className="text-sm font-bold text-gray-900">권한 확인</h4>
                        </div>
                        <p className="ml-8 mb-2 text-xs text-gray-500">
                            Landy가 GitHub Pages 배포를 진행할 수 있도록 <strong className="text-gray-900">Authorize</strong> 버튼을 눌러주세요.
                        </p>
                        <div className="ml-8">
                            <ImageModal src="/images/loginAccept.png" alt="GitHub 권한 확인 화면" />
                        </div>
                    </div>

                    <div className="rounded-lg border border-green-200 bg-green-50 p-3">
                        <p className="text-xs leading-relaxed text-green-700">
                            안내: Landy는 GitHub 공식 OAuth를 통해 로그인하며, GitHub 계정 비밀번호를 직접 저장하지 않습니다.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
