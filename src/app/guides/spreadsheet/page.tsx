'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { BarChart2, Lightbulb, Link2, PartyPopper } from 'lucide-react';

const WEBHOOK_SCRIPT = `function doPost(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    var params = e.parameter;
    var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    var row = [];

    for (var i = 0; i < headers.length; i++) {
      var headerName = headers[i];
      row.push(params[headerName] || params[headerName.toLowerCase()] || "");
    }

    sheet.appendRow(row);
    return ContentService.createTextOutput("Success").setMimeType(ContentService.MimeType.TEXT);
  } catch (error) {
    return ContentService.createTextOutput("Error").setMimeType(ContentService.MimeType.TEXT);
  }
}`;

const spreadsheetSteps = [
    {
        title: '새 스프레드시트 만들기',
        description: 'Google 스프레드시트를 새로 만든 뒤 문의 데이터를 받을 시트를 준비합니다.',
        imageSrc: '/images/1.spreadsheets-start.png',
    },
    {
        title: '시트 생성 화면 확인',
        description: '새 문서가 생성되면 기본 시트가 열립니다.',
        imageSrc: '/images/2.spreadsheets-create.png',
    },
    {
        title: '헤더행 작성',
        description: '첫 번째 줄에 만들어진 입력폼 순서에 맞는 헤더를 입력합니다.',
        imageSrc: '/images/3.spreadsheets-write.png',
    },
    {
        title: 'Apps Script 열기',
        description: '상단 메뉴에서 확장 프로그램 > Apps Script로 이동합니다.',
        imageSrc: '/images/4.spreadsheets-appsscript-open.png',
    },
    {
        title: '새 스크립트 프로젝트 만들기',
        description: '작성되어 있는 모든 코드를 지우고 아래 코드를 복사해 붙여 넣습니다.',
        imageSrc: '/images/5.spreadsheets-appsscript-new.png',
        code: WEBHOOK_SCRIPT,
    },
    {
        title: '웹앱 배포 시작',
        description: '배포 메뉴에서 새 배포를 만들고 웹앱으로 설정합니다.',
        imageSrc: '/images/6.spreadsheets-appsscript-webapp.png',
    },
    {
        title: '접근 권한 설정',
        description: "액세스 권한이 있는 사용자를 '모든 사용자'로 선택해 배포를 합니다.",
        imageSrc: '/images/7.spreadsheets-appsscript-alluser.png',
    },
    {
        title: '접근 허용 확인',
        description: 'Google 권한 요청이 보이면 허용해서 스크립트 실행 권한을 부여합니다.',
        imageSrc: '/images/8.spreadsheets-appsscript-access.png',
    },
    {
        title: '권한 승인',
        description: "경고가 보이면 '고급(Advanced)'을 눌러 '안전하지 않음(Go to 제목 없는 프로젝트(unsafe))'을 선택해 계속 진행합니다.",
        imageSrc: '/images/9.spreadsheets-appsscript-allow.png',
    },
    {
        title: '고급 계속 진행',
        description: "권한 승인 관련 화면에서 하단으로 스크롤을 내려 '계속(Continue)' 버튼을 누릅니다.",
        imageSrc: '/images/10.spreadsheets-appsscript-continue.png',
    },
    {
        title: '웹앱 URL 복사',
        description: '배포가 끝나면 발급된 웹앱 URL을 복사해서 아래 자동 적용 입력창에 붙여넣습니다.',
        imageSrc: '/images/11.spreadsheets-appsscript-copy.png',
    },
];

function SpreadsheetGuideContent() {
    const searchParams = useSearchParams();
    const campaignId = searchParams.get('campaignId');
    const [webAppUrl, setWebAppUrl] = useState('');
    const [isApplying, setIsApplying] = useState(false);
    const [isApplied, setIsApplied] = useState(false);

    const applyWebhook = async () => {
        if (!campaignId) {
            alert('캠페인 정보를 찾을 수 없습니다. 빌더 또는 대시보드에서 다시 진입해 주세요.');
            return;
        }

        if (!webAppUrl.trim()) {
            alert('Google Apps Script 웹앱 URL을 붙여넣어 주세요.');
            return;
        }

        setIsApplying(true);
        try {
            const response = await fetch(`/api/campaign/${campaignId}/form-action`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    webAppUrl: webAppUrl.trim(),
                }),
            });

            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(data.error || '폼 액션 자동 적용에 실패했습니다.');
            }

            setIsApplied(true);
            alert('웹앱 URL을 연결했습니다. 실제 페이지 반영까지는 보통 1분, 최대 5분 정도 걸릴 수 있습니다.');
        } catch (error) {
            console.error(error);
            alert(error instanceof Error ? error.message : '폼 액션 자동 적용 중 오류가 발생했습니다.');
        } finally {
            setIsApplying(false);
        }
    };

    return (
        <div className="max-w-5xl mx-auto px-4 py-12">
            <div className="text-center mb-10">
                <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                    <BarChart2 size={48} className="text-green-500" />
                </div>
                <h1 className="text-3xl font-extrabold text-gray-900 mb-3">구글 스프레드시트 연동</h1>
                <p className="text-gray-600 font-medium">
                    Google Apps Script 웹앱 URL을 연결해 문의 폼을 자동으로 스프레드시트에 저장합니다.
                </p>
            </div>

            <div className="bg-gray-50 border border-gray-100 rounded-2xl p-5 mb-8 shadow-sm">
                <div className="flex items-start gap-3">
                    <Lightbulb size={24} className="mt-0.5 text-yellow-500 flex-shrink-0" />
                    <div>
                        <h2 className="text-sm font-bold text-gray-800 mb-1">먼저 이 순서대로 진행해 주세요</h2>
                        <p className="text-sm text-gray-600 leading-relaxed">
                            아래 1번부터 11번까지 따라가며 Apps Script 웹앱을 만든 뒤, 마지막에 발급된 URL을 최하단 자동 적용 영역에 붙여넣으면 됩니다.
                        </p>
                    </div>
                </div>
            </div>

            <section className="rounded-3xl border border-gray-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
                <h2 className="text-xl font-bold text-gray-900">상세 가이드</h2>
                {spreadsheetSteps.map((step, index) => (
                    <article key={step.imageSrc} className="rounded-2xl border border-gray-100 bg-gray-50 p-5 sm:p-6">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-600 text-sm font-bold text-white">
                                {index + 1}
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-gray-900">{step.title}</h3>
                                <p className="text-sm text-gray-600">{step.description}</p>
                            </div>
                        </div>

                        {'code' in step && step.code && (
                            <div className="mb-4 overflow-x-auto rounded-2xl bg-gray-900 p-4 text-xs text-gray-100 shadow-inner">
                                <pre className="whitespace-pre-wrap font-mono">{step.code}</pre>
                            </div>
                        )}

                        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                            <Image
                                src={step.imageSrc}
                                alt={step.title}
                                width={1600}
                                height={900}
                                className="h-auto w-full"
                            />
                        </div>
                    </article>
                ))}
            </section>

            <section className="rounded-3xl border border-gray-200 bg-white p-6 sm:p-8 shadow-sm mt-8">
                <div className="flex items-center gap-2 mb-3">
                    <Link2 size={18} className="text-green-600" />
                    <h2 className="text-xl font-bold text-gray-900">웹앱 URL 자동 적용</h2>
                </div>
                <p className="text-sm text-gray-600 mb-4">
                    위 과정을 마친 뒤 발급받은 `https://script.google.com/macros/...` 주소를 붙여넣으면 현재 캠페인의 form action에 자동으로 연결됩니다.
                </p>

                <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 sm:p-5">
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-widest mb-2">
                        Google Apps Script Web App URL
                    </label>
                    <div className="flex flex-col sm:flex-row gap-3">
                        <div className="flex-1">
                            <input
                                type="url"
                                value={webAppUrl}
                                onChange={(e) => setWebAppUrl(e.target.value)}
                                placeholder="https://script.google.com/macros/s/..."
                                className="w-full text-sm border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all text-gray-700 font-mono"
                            />
                            <p className="text-[11px] text-gray-500 mt-2">
                                현재 캠페인 ID: {campaignId || '없음'}
                            </p>
                            <p className="text-[11px] text-gray-500 mt-1">
                                자동 적용 후 실제 페이지 반영까지는 보통 1분, 최대 5분 정도 걸릴 수 있습니다.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={applyWebhook}
                            disabled={isApplying}
                            className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-gray-900 text-white font-bold rounded-xl hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <Link2 size={18} />
                            {isApplying ? '자동 적용 중...' : '자동 적용'}
                        </button>
                    </div>

                    {isApplied && (
                        <div className="mt-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
                            <PartyPopper size={18} className="inline-block mr-2 text-green-600" />
                            웹앱 URL을 현재 캠페인 폼에 연결했습니다. 반영까지는 보통 1분, 최대 5분 정도 걸릴 수 있습니다.
                        </div>
                    )}
                </div>
            </section>

            <div className="mt-12 flex justify-center pb-12">
                <Link href="/dashboard" className="px-8 py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors shadow-sm">
                    대시보드로 돌아가기
                </Link>
            </div>
        </div>
    );
}

export default function SpreadsheetGuidePage() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center">로딩 중...</div>}>
            <SpreadsheetGuideContent />
        </Suspense>
    );
}
