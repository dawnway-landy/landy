'use client';

import { useEffect, useState } from 'react';
import { Building, Check, Github, RefreshCw, User } from 'lucide-react';

type ProfileData = {
    company_name: string;
    representative: string;
    contact: string;
    company_email: string;
    address: string;
};

const emptyProfile: ProfileData = {
    company_name: '',
    representative: '',
    contact: '',
    company_email: '',
    address: '',
};

export default function MyPage() {
    const [isSaving, setIsSaving] = useState(false);
    const [isProfileLoading, setIsProfileLoading] = useState(true);
    const [githubConnected, setGithubConnected] = useState(false);
    const [githubStatusMessage, setGithubStatusMessage] = useState('연동 상태를 확인하고 있습니다.');
    const [profileData, setProfileData] = useState<ProfileData>(emptyProfile);

    const fetchProfile = async () => {
        setIsProfileLoading(true);
        setGithubStatusMessage('연동 상태를 확인하고 있습니다.');

        try {
            const res = await fetch('/api/user/profile', { cache: 'no-store' });
            const data = await res.json().catch(() => ({}));

            if (!res.ok) {
                throw new Error(data.error || '프로필 정보를 불러오지 못했습니다.');
            }

            if (data.profile) {
                setProfileData({
                    company_name: data.profile.company_name || '',
                    representative: data.profile.representative || '',
                    contact: data.profile.contact || '',
                    company_email: data.profile.company_email || '',
                    address: data.profile.address || '',
                });
            }

            const connected = Boolean(data.github_connected);
            setGithubConnected(connected);
            setGithubStatusMessage(
                connected
                    ? '배포에 필요한 GitHub 권한이 연결되어 있습니다.'
                    : 'GitHub 연동 정보를 찾지 못했습니다. 다시 로그인하거나 계정 상태를 확인해 주세요.',
            );
        } catch (error) {
            console.error('Failed to load profile', error);
            setGithubConnected(false);
            setGithubStatusMessage('연동 상태를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.');
        } finally {
            setIsProfileLoading(false);
        }
    };

    useEffect(() => {
        fetchProfile();
    }, []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setProfileData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);

        try {
            const res = await fetch('/api/user/profile', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(profileData),
            });

            if (res.ok) {
                alert('기본 정보가 저장되었습니다. 새 캠페인 생성 시 자동으로 채워집니다.');
            } else {
                alert('기본 정보 저장에 실패했습니다.');
            }
        } catch (error) {
            console.error('Failed to save profile', error);
            alert('기본 정보 저장 중 오류가 발생했습니다.');
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="mx-auto max-w-3xl px-4 py-12">
            <h1 className="mb-8 flex items-center text-3xl font-extrabold tracking-tight text-gray-900">
                <User size={28} className="mr-2 text-gray-700" />
                마이페이지
            </h1>

            <div className="mb-8 rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
                <div className="mb-4 flex items-center gap-4 border-b border-gray-100 pb-4">
                    <Github size={32} className="text-gray-900" />
                    <div>
                        <h2 className="text-xl font-bold text-gray-900">GitHub 계정 연결</h2>
                        <p className="text-sm text-gray-500">배포에 사용하는 GitHub 계정 연결 상태입니다.</p>
                    </div>
                </div>

                <div className="flex items-center justify-between gap-4 rounded-xl border border-gray-100 bg-gray-50 p-4">
                    <div className="flex items-center gap-3">
                        {isProfileLoading ? (
                            <>
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-200 text-gray-500">
                                    <RefreshCw size={18} className="animate-spin" />
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-gray-900">연동 상태 확인 중...</p>
                                    <p className="text-xs text-gray-500">{githubStatusMessage}</p>
                                </div>
                            </>
                        ) : githubConnected ? (
                            <>
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 text-green-600">
                                    <Check size={20} />
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-gray-900">정상적으로 연결됨</p>
                                    <p className="text-xs text-gray-500">{githubStatusMessage}</p>
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 text-red-600">
                                    <span className="text-lg font-bold">!</span>
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-gray-900">연결되지 않음</p>
                                    <p className="text-xs text-gray-500">{githubStatusMessage}</p>
                                </div>
                            </>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={fetchProfile}
                        className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-100"
                    >
                        <RefreshCw size={16} />
                        다시 확인
                    </button>
                </div>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
                <div className="mb-6 border-b border-gray-100 pb-4">
                    <h2 className="mb-1 flex items-center gap-2 text-xl font-bold text-gray-900">
                        <Building size={20} className="text-blue-500" />
                        기본 프로젝트 정보
                    </h2>
                    <p className="text-sm text-gray-500">
                        자주 쓰는 회사 정보를 미리 저장해 두면 새 캠페인을 만들 때 자동으로 채워집니다.
                    </p>
                </div>

                <form onSubmit={handleSave} className="space-y-5">
                    <div className="grid gap-5 md:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-sm font-bold text-gray-700">상호명 또는 브랜드명</label>
                            <input
                                type="text"
                                name="company_name"
                                value={profileData.company_name}
                                onChange={handleChange}
                                placeholder="예: 주식회사 새벽길"
                                className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-sm font-bold text-gray-700">대표자명</label>
                            <input
                                type="text"
                                name="representative"
                                value={profileData.representative}
                                onChange={handleChange}
                                placeholder="예: 홍길동"
                                className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                    </div>

                    <div className="grid gap-5 md:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-sm font-bold text-gray-700">공식 연락처</label>
                            <input
                                type="text"
                                name="contact"
                                value={profileData.contact}
                                onChange={handleChange}
                                placeholder="예: 02-1234-5678"
                                className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-sm font-bold text-gray-700">공식 이메일</label>
                            <input
                                type="email"
                                name="company_email"
                                value={profileData.company_email}
                                onChange={handleChange}
                                placeholder="예: contact@domain.com"
                                className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-bold text-gray-700">주소</label>
                        <input
                            type="text"
                            name="address"
                            value={profileData.address}
                            onChange={handleChange}
                            placeholder="예: 서울시 강남구 테헤란로 123"
                            className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                        />
                    </div>

                    <div className="flex justify-end border-t border-gray-100 pt-4">
                        <button
                            type="submit"
                            disabled={isSaving}
                            className="rounded-lg bg-gray-900 px-6 py-2.5 font-bold text-white shadow-sm transition-colors hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-400"
                        >
                            {isSaving ? '저장 중...' : '기본 정보 저장하기'}
                        </button>
                    </div>
                </form>
            </div>

            <div className="mt-12 rounded-2xl border border-red-100 bg-red-50 p-8 shadow-sm">
                <div className="mb-4 border-b border-red-200 pb-4">
                    <h2 className="text-xl font-bold text-red-700">Danger Zone (계정 관리)</h2>
                </div>
                <div className="flex items-center justify-between gap-6">
                    <div>
                        <p className="text-sm font-bold text-red-900">회원 탈퇴 및 GitHub 연동 해제</p>
                        <p className="mt-1 text-xs text-red-700">
                            계정을 삭제하면 등록된 모든 캠페인과 데이터가 함께 삭제되며, GitHub 연동 권한도 즉시 해제됩니다.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={async () => {
                            if (
                                confirm(
                                    '정말로 탈퇴하시겠습니까?\n삭제된 데이터는 복구할 수 없으며, 모든 캠페인도 함께 삭제됩니다.',
                                )
                            ) {
                                try {
                                    const res = await fetch('/api/user', {
                                        method: 'DELETE',
                                    });
                                    if (res.ok) {
                                        alert('회원 탈퇴가 완료되었습니다.');
                                        window.location.href = '/';
                                    } else {
                                        alert('탈퇴 처리 중 오류가 발생했습니다.');
                                    }
                                } catch (error) {
                                    console.error(error);
                                    alert('처리 중 예기치 않은 오류가 발생했습니다.');
                                }
                            }
                        }}
                        className="rounded-lg bg-red-600 px-6 py-2 font-bold text-white transition-colors hover:bg-red-700 shadow-sm"
                    >
                        탈퇴하기
                    </button>
                </div>
            </div>
        </div>
    );
}
