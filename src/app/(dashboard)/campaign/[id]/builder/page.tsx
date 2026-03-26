'use client';

import { useState, useEffect, use, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Undo, Redo, Hand, CornerRightUp, Palette, ArrowUp, ArrowDown, Copy, Trash2, Monitor, Smartphone, Search, BarChart2, Rocket, PartyPopper } from 'lucide-react';

import { INJECTED_SCRIPT } from '@/lib/builder-script';
import type { ThemePalette } from '@/lib/theme';

interface SelectedElementStyles {
    color: string;
    backgroundColor: string;
    backgroundImage: string;
    fontSize: string;
    fontWeight: string;
    lineHeight: string;
    padding: string;
    margin: string;
    width: string;
    height: string;
    display: string;
    textAlign: string;
    borderRadius: string;
    borderColor?: string;
    backgroundClip?: string;
    webkitTextFillColor?: string;
}

interface SelectedElementState {
    id: string;
    tagName: string;
    innerText: string;
    src?: string;
    alt?: string;
    href?: string;
    target?: string;
    placeholder?: string;
    inputType?: string;
    action?: string;
    method?: string;
    autoplay?: boolean;
    muted?: boolean;
    loop?: boolean;
    controls?: boolean;
    hasParent?: boolean;
    onclick?: string;
    styles: SelectedElementStyles;
}

interface PageMetaState {
    title: string;
    description: string;
    keywords: string;
}

const STRIP_IDS = [
    'landy-editor-script',
    'landy-editor-style',
    'landy-theme-vars',
    'landy-contrast-guard',
    'landy-contrast-runtime-guard',
    'landy-nav-guard',
];

function isHexColor(value: string | undefined): value is string {
    return typeof value === 'string' && /^#[0-9A-F]{6}$/i.test(value.trim());
}

function readPxValue(value: string | undefined, fallback: number): number {
    if (!value) return fallback;
    const match = value.match(/-?\d+(\.\d+)?/);
    return match ? Math.round(Number(match[0])) : fallback;
}

function parsePageMetaFromHtml(html: string): PageMetaState {
    try {
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');

        return {
            title: doc.querySelector('title')?.textContent?.trim() || '',
            description: doc.querySelector('meta[name="description"]')?.getAttribute('content') || '',
            keywords: doc.querySelector('meta[name="keywords"]')?.getAttribute('content') || '',
        };
    } catch {
        return { title: '', description: '', keywords: '' };
    }
}

function applyPageMetaToHtml(html: string, pageMeta: PageMetaState): string {
    try {
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');

        if (!doc.head) {
            const head = doc.createElement('head');
            doc.documentElement.insertBefore(head, doc.body || null);
        }

        if (pageMeta.title.trim()) {
            let titleEl = doc.querySelector('title');
            if (!titleEl) {
                titleEl = doc.createElement('title');
                doc.head.appendChild(titleEl);
            }
            titleEl.textContent = pageMeta.title.trim();
        }

        const upsertMeta = (name: string, content: string) => {
            let meta = doc.querySelector(`meta[name="${name}"]`);
            const trimmed = content.trim();

            if (!trimmed) {
                meta?.remove();
                return;
            }

            if (!meta) {
                meta = doc.createElement('meta');
                meta.setAttribute('name', name);
                doc.head.appendChild(meta);
            }

            meta.setAttribute('content', trimmed);
        };

        upsertMeta('description', pageMeta.description);
        upsertMeta('keywords', pageMeta.keywords);

        return doc.documentElement.outerHTML;
    } catch {
        return html;
    }
}

function stripBuilderArtifacts(html: string): string {
    try {
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');

        STRIP_IDS.forEach((id) => {
            doc.getElementById(id)?.remove();
        });
        doc.getElementById('landy-nav-spacer')?.remove();

        doc.querySelectorAll('.landy-highlight, .landy-selected').forEach((el) => {
            el.classList.remove('landy-highlight', 'landy-selected');
        });
        doc.querySelectorAll('[data-edit-id]').forEach((el) => {
            el.removeAttribute('data-edit-id');
        });

        return '<!DOCTYPE html>\n' + doc.documentElement.outerHTML;
    } catch {
        return html
            .replace(/<script id="landy-editor-script">[\s\S]*?<\/script>/gi, '')
            .replace(/<style id="landy-editor-style">[\s\S]*?<\/style>/gi, '')
            .replace(/<style id="landy-theme-vars">[\s\S]*?<\/style>/gi, '')
            .replace(/<style id="landy-contrast-guard">[\s\S]*?<\/style>/gi, '')
            .replace(/<script id="landy-contrast-runtime-guard">[\s\S]*?<\/script>/gi, '')
            .replace(/<script id="landy-nav-guard">[\s\S]*?<\/script>/gi, '')
            .replace(/<div id="landy-nav-spacer"[\s\S]*?<\/div>/gi, '');
    }
}


export default function BuilderPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = use(params);
    const router = useRouter();
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const [loading, setLoading] = useState(true);
    const [htmlContent, setHtmlContent] = useState('');

    // 배포 관련 상태
    const [isDeployed, setIsDeployed] = useState(false);
    const [hasForm, setHasForm] = useState(false);
    const [deployModal, setDeployModal] = useState<{ show: boolean; url: string; warning?: string }>({ show: false, url: '' });
    const [deployingText, setDeployingText] = useState('');

    // 선택된 요소 상태
    const [selectedElement, setSelectedElement] = useState<SelectedElementState | null>(null);

    const [themeColors, setThemeColors] = useState<ThemePalette>({
        primary: '#2563EB',
        secondary: '#1D4ED8',
        tertiary: '#DBEAFE',
    });
    const themeColorsRef = useRef<ThemePalette>({
        primary: '#2563EB',
        secondary: '#1D4ED8',
        tertiary: '#DBEAFE',
    });
    const [pageMeta, setPageMeta] = useState<PageMetaState>({
        title: '',
        description: '',
        keywords: '',
    });

    // 히스토리 상태
    const [historyState, setHistoryState] = useState({ canUndo: false, canRedo: false });

    // 디바이스 미리보기 모드 상태
    const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');

    // 저장 상태 관리
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

    // 새로고침/이탈 방지
    useEffect(() => {
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            if (hasUnsavedChanges) {
                e.preventDefault();
                e.returnValue = '';
            }
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [hasUnsavedChanges]);

    // 데이터 로드
    useEffect(() => {
        const loadData = async () => {
            try {
                const res = await fetch(`/api/campaign/${id}`);
                const data = await res.json();
                if (data.html_content) {
                    let rawHtml = stripBuilderArtifacts(data.html_content);
                    setPageMeta(parsePageMetaFromHtml(rawHtml));
                    setHasForm(rawHtml.toLowerCase().includes('<form'));
                    // Inject script safely inside body to guarantee execution
                    if (rawHtml.toLowerCase().includes('</body>')) {
                        rawHtml = rawHtml.replace(/<\/body>/i, INJECTED_SCRIPT + '\n</body>');
                    } else {
                        rawHtml += INJECTED_SCRIPT;
                    }
                    setHtmlContent(rawHtml);
                }
                setIsDeployed(data.status === 'published');
            } catch (error) {
                console.error('Failed to load campaign:', error);
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, [id]);

    // 테마 변경 처리
    const updateTheme = (key: 'primary' | 'secondary' | 'tertiary', value: string) => {
        const newTheme = { ...themeColors, [key]: value };
        setThemeColors(newTheme);
        themeColorsRef.current = newTheme;
        if (iframeRef.current?.contentWindow) {
            iframeRef.current.contentWindow.postMessage({
                type: 'UPDATE_THEME',
                payload: {
                    ...newTheme,
                    previousTheme: themeColors,
                }
            }, '*');
        }
    };

    const duplicateElement = () => {
        if (!selectedElement || !iframeRef.current?.contentWindow) return;
        iframeRef.current.contentWindow.postMessage({
            type: 'DUPLICATE_ELEMENT',
            payload: { id: selectedElement.id }
        }, '*');
    };

    const deleteElement = () => {
        if (!selectedElement || !iframeRef.current?.contentWindow) return;
        iframeRef.current.contentWindow.postMessage({
            type: 'DELETE_ELEMENT',
            payload: { id: selectedElement.id }
        }, '*');
    };

    const moveElement = (direction: 'up' | 'down') => {
        if (!selectedElement || !iframeRef.current?.contentWindow) return;
        iframeRef.current.contentWindow.postMessage({
            type: 'MOVE_ELEMENT',
            payload: { id: selectedElement.id, direction }
        }, '*');
    };

    const handleUndo = () => {
        if (iframeRef.current?.contentWindow) {
            iframeRef.current.contentWindow.postMessage({ type: 'UNDO' }, '*');
        }
    };

    const handleRedo = () => {
        if (iframeRef.current?.contentWindow) {
            iframeRef.current.contentWindow.postMessage({ type: 'REDO' }, '*');
        }
    };

    const selectParent = () => {
        if (!selectedElement || !iframeRef.current?.contentWindow) return;
        iframeRef.current.contentWindow.postMessage({
            type: 'SELECT_PARENT',
            payload: { id: selectedElement.id }
        }, '*');
    };

    // HTML 속성(Attribute) 업데이트 핸들러
    const updateAttribute = (attr: string, value: string | boolean) => {
        if (!selectedElement || !iframeRef.current?.contentWindow) return;

        setSelectedElement(prev => prev ? { ...prev, [attr]: value } : null);

        iframeRef.current.contentWindow.postMessage({
            type: 'UPDATE_ATTRIBUTE',
            payload: { id: selectedElement.id, attr, value }
        }, '*');
    };

    // 스타일 업데이트 핸들러
    const updateStyle = (styleName: string, value: string) => {
        if (!selectedElement || !iframeRef.current?.contentWindow) return;

        // 로컬 상태를 먼저 갱신해 UI를 즉시 반영
        setSelectedElement(prev => prev ? ({
            ...prev,
            styles: { ...prev.styles, [styleName]: value }
        }) : null);

        // 실제 iframe에도 반영
        iframeRef.current.contentWindow.postMessage({
            type: 'UPDATE_STYLE',
            payload: { id: selectedElement.id, styleName, value }
        }, '*');
    };

    // 텍스트 업데이트 핸들러
    const updateText = (text: string) => {
        if (!selectedElement || !iframeRef.current?.contentWindow) return;

        setSelectedElement(prev => prev ? ({ ...prev, innerText: text }) : null);

        iframeRef.current.contentWindow.postMessage({
            type: 'UPDATE_TEXT',
            payload: { id: selectedElement.id, text }
        }, '*');
    };

    // 저장 요청: iframe에서 HTML을 받아 저장까지 이어지는 흐름
    // Promise 기반으로 만들어 배포 전에 저장 완료를 기다릴 수 있게 함
    const saveResolveRef = useRef<((value: boolean) => void) | null>(null);
    const isSilentSaveRef = useRef(false);

    const handleRequestSave = useCallback((silent: boolean = false): Promise<boolean> => {
        isSilentSaveRef.current = silent;
        return new Promise((resolve) => {
            if (iframeRef.current?.contentWindow) {
                saveResolveRef.current = resolve;
                iframeRef.current.contentWindow.postMessage({ type: 'REQUEST_HTML' }, '*');
            } else {
                resolve(false);
            }
        });
    }, []);

    // 전역 단축키 연결
    useEffect(() => {
        const handleGlobalKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                e.preventDefault();
                handleRequestSave();
            } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
                e.preventDefault();
                if (e.shiftKey) {
                    handleRedo();
                } else {
                    handleUndo();
                }
            }
        };

        window.addEventListener('keydown', handleGlobalKeyDown);
        return () => window.removeEventListener('keydown', handleGlobalKeyDown);
    }, [handleRequestSave]);

    // 주입한 에디터 스크립트를 안전하게 제거하는 함수
    const removeInjectedScript = useCallback((html: string): string => {
        // DOMParser로 안전하게 에디터 스크립트 제거
        try {
            const parser = new DOMParser();
            const doc = parser.parseFromString(html, 'text/html');

            // 빌더가 주입한 스크립트와 스타일만 제거
            STRIP_IDS.forEach((artifactId) => {
                doc.getElementById(artifactId)?.remove();
            });
            doc.getElementById('landy-nav-spacer')?.remove();

            // Landy 에디터 관련 클래스와 속성 정리
            doc.querySelectorAll('.landy-highlight, .landy-selected').forEach(el => {
                el.classList.remove('landy-highlight', 'landy-selected');
            });
            doc.querySelectorAll('[data-edit-id]').forEach(el => {
                el.removeAttribute('data-edit-id');
            });
            return '<!DOCTYPE html>\n' + doc.documentElement.outerHTML;
        } catch {
            // fallback: 문자열 치환으로 제거
            return html.replace(INJECTED_SCRIPT, '');
        }
    }, []);

    // 실제 DB 저장
    const saveCampaign = useCallback(async (finalHtml: string) => {
        try {
            // 저장 전 HTML에서 빌더 스크립트와 속성 제거
            const cleanHtml = removeInjectedScript(finalHtml);

            const res = await fetch(`/api/campaign/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    html_content: cleanHtml,     // 최종 저장용 HTML
                    preview_html: cleanHtml,     // 미리보기용 HTML도 동일하게 유지
                    // status는 현재 값을 유지해 published -> draft 회귀를 방지
                }),
            });
            if (!res.ok) throw new Error('Save failed');
            setHasUnsavedChanges(false);
            // 대기 중인 Promise resolve
            if (saveResolveRef.current) {
                saveResolveRef.current(true);
                saveResolveRef.current = null;
            }

            // silent 모드가 아닐 때만 알림 노출
            if (!isSilentSaveRef.current) {
                if (isDeployed) {
                    alert('저장되었습니다.\n\n배포된 사이트에 반영하려면 [배포하기] 버튼을 다시 눌러주세요.');
                } else {
                    alert('저장되었습니다.');
                }
            }
        } catch (error) {
            console.error(error);
            if (saveResolveRef.current) {
                saveResolveRef.current(false);
                saveResolveRef.current = null;
            }
            if (!isSilentSaveRef.current) {
                alert('저장에 실패했습니다.');
            }
        }
    }, [id, removeInjectedScript, isDeployed]);

    // iframe 메시지 수신
    useEffect(() => {
        const handleMessage = (e: MessageEvent) => {
            if (!e.data || typeof e.data !== 'object' || !e.data.type) return;

            if (e.data.type === 'SELECTED') {
                setSelectedElement(e.data.payload);
            }
            if (e.data.type === 'HTML_RESPONSE') {
                saveCampaign(e.data.payload);
            }
            if (e.data.type === 'THEME_RESPONSE') {
                const payload = e.data.payload as Partial<ThemePalette>;
                if (isHexColor(payload?.primary) && isHexColor(payload?.secondary) && isHexColor(payload?.tertiary)) {
                    const nextTheme = payload as ThemePalette;
                    setThemeColors(nextTheme);
                    themeColorsRef.current = nextTheme;
                }
            }
            if (e.data.type === 'BUILDER_READY') {
                if (iframeRef.current?.contentWindow) {
                    iframeRef.current.contentWindow.postMessage({ type: 'GET_THEME' }, '*');
                }
            }
            if (e.data.type === 'HISTORY_CHANGED') {
                setHistoryState(e.data.payload);
            }
            if (e.data.type === 'UNSAVED_CHANGES') {
                setHasUnsavedChanges(true);
            }
            if (e.data.type === 'REQUEST_SAVE') {
                handleRequestSave();
            }
        };
        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, [id, saveCampaign, handleRequestSave]);

    // 배포 핸들러
    const handleDeploy = async () => {
        if (!confirm('현재 상태로 배포할까요? GitHub 연동이 필요합니다.')) return;

        try {
            // 먼저 저장 수행
            setDeployingText('변경사항을 저장하는 중입니다...');
            setLoading(true);
            const saved = await handleRequestSave(true); // silent 저장으로 중복 알림 방지
            if (!saved) {
                alert('저장에 실패해서 배포를 진행할 수 없습니다.');
                setLoading(false);
                setDeployingText('');
                return;
            }

            setDeployingText('배포 파일을 만들고 GitHub에 업로드하는 중입니다...\n보통 30초 안팎이 걸립니다.');

            // 배포 API 호출
            const res = await fetch(`/api/campaign/${id}/deploy`, {
                method: 'POST',
            });

            const data = await res.json();

            if (!res.ok) {
                if (res.status === 401 || data.error === 'TOKEN_EXPIRED') {
                    throw new Error('TOKEN_EXPIRED');
                }
                throw new Error(data.error || 'Deploy failed');
            }

            setDeployingText('배포가 거의 끝났습니다.\n실제 반영까지는 보통 1분, 길면 최대 5분 정도 걸릴 수 있습니다.');
            await new Promise(r => setTimeout(r, 2000));

            setIsDeployed(true);
            setDeployModal({ show: true, url: data.url, warning: data.warning });

        } catch (error: unknown) {
            console.error('Deploy error:', error);
            const message = error instanceof Error ? error.message : 'Unknown error';
            if (message === 'TOKEN_EXPIRED') {
                if (confirm('GitHub 연결이 만료되었거나 권한이 부족합니다.\n마이페이지로 이동해서 다시 연동할까요?')) {
                    router.push('/mypage');
                }
            } else {
                alert('배포 중 오류가 발생했습니다: ' + message);
            }
        } finally {
            setLoading(false);
            setDeployingText('');
        }
    };

    const renderPixelControl = (
        label: string,
        styleName: keyof SelectedElementStyles,
        fallback: number,
        min: number,
        max: number,
        step: number = 1,
        placeholder?: string
    ) => {
        const currentValue = selectedElement?.styles?.[styleName] || '';
        const sliderValue = readPxValue(currentValue, fallback);

        return (
            <div>
                <p className="text-xs text-gray-500 mb-1">{label}</p>
                <div className="flex items-center gap-2 mb-2">
                    <input
                        type="text"
                        value={currentValue}
                        onChange={(e) => updateStyle(styleName, e.target.value)}
                        className="w-24 text-xs border border-gray-200 rounded p-2 text-right font-mono"
                        placeholder={placeholder}
                    />
                    <span className="text-[11px] text-gray-400">{currentValue || `${fallback}px`}</span>
                </div>
                <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={sliderValue}
                    onChange={(e) => updateStyle(styleName, `${e.target.value}px`)}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                />
            </div>
        );
    };

    const renderColorControl = (
        label: string,
        value: string,
        onChange: (next: string) => void,
        fallbackHex: string = '#000000',
    ) => {
        const normalizedValue = !value || value === 'transparent' ? fallbackHex : value;

        return (
            <div>
                <p className="text-xs text-gray-500 mb-1">{label}</p>
                <div className="flex items-center gap-2">
                    <input
                        type="color"
                        value={normalizedValue}
                        onChange={(e) => onChange(e.target.value)}
                        className="w-10 h-10 rounded cursor-pointer border border-gray-200 p-0"
                    />
                    <input
                        type="text"
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        className="flex-1 text-xs border border-gray-200 rounded p-2 font-mono"
                        placeholder={fallbackHex}
                    />
                </div>
            </div>
        );
    };

    const applyPageMeta = () => {
        setHtmlContent((prev) => applyPageMetaToHtml(prev, pageMeta));
        setHasUnsavedChanges(true);
    };

    return (
        <div className="flex h-[calc(100vh-64px)] overflow-hidden bg-gray-100">
            {/* 왼쪽: 빌더 편집 패널 */}
            <div className="w-80 bg-white border-r border-gray-200 flex flex-col shadow-lg z-20">
                <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                    <h2 className="text-sm font-bold text-gray-800 flex items-center gap-2">
                        <Palette size={16} /> <span>스타일 에디터</span>
                    </h2>
                    <div className="flex gap-2">
                        <button
                            onClick={handleUndo}
                            disabled={!historyState.canUndo}
                            className={`p-1.5 rounded transition ${historyState.canUndo ? 'text-gray-700 hover:bg-gray-200 cursor-pointer' : 'text-gray-300 cursor-not-allowed'}`}
                            title="실행 취소"
                        >
                            <Undo size={16} />
                        </button>
                        <button
                            onClick={handleRedo}
                            disabled={!historyState.canRedo}
                            className={`p-1.5 rounded transition ${historyState.canRedo ? 'text-gray-700 hover:bg-gray-200 cursor-pointer' : 'text-gray-300 cursor-not-allowed'}`}
                            title="다시 실행"
                        >
                            <Redo size={16} />
                        </button>
                        <button onClick={() => handleRequestSave(false)} className={`ml-2 text-xs text-white px-3 py-1 rounded transition-colors ${hasUnsavedChanges ? 'bg-red-500 hover:bg-red-600 animate-pulse' : 'bg-blue-600 hover:bg-blue-700'}`}>
                            {hasUnsavedChanges ? '저장 필요' : '저장'}
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-5">
                    {/* 전체 테마 설정 */}
                    <div className="mb-6 pb-4 border-b border-gray-100 space-y-3">
                        <label className="text-xs font-bold text-gray-700 uppercase tracking-widest flex items-center gap-2"><Palette size={14} /> Theme Colors</label>
                        <div className="space-y-3">
                            {renderColorControl('Primary', themeColors.primary, (next) => updateTheme('primary', next), '#2563EB')}
                            {renderColorControl('Secondary', themeColors.secondary, (next) => updateTheme('secondary', next), '#1D4ED8')}
                            {renderColorControl('Tertiary', themeColors.tertiary, (next) => updateTheme('tertiary', next), '#DBEAFE')}
                        </div>
                    </div>

                    <div className="mb-6 pb-4 border-b border-gray-100 space-y-3">
                        <label className="text-xs font-bold text-gray-700 uppercase tracking-widest flex items-center gap-2"><Search size={14} /> SEO Meta</label>
                        <div className="space-y-3">
                            <div>
                                <p className="text-[11px] text-gray-500 mb-1">Homepage Title</p>
                                <input
                                    type="text"
                                    value={pageMeta.title}
                                    onChange={(e) => setPageMeta((prev) => ({ ...prev, title: e.target.value }))}
                                    className="w-full text-xs border border-gray-200 rounded p-2"
                                    placeholder="브라우저 탭 제목"
                                />
                            </div>
                            <div>
                                <p className="text-[11px] text-gray-500 mb-1">Description</p>
                                <textarea
                                    value={pageMeta.description}
                                    onChange={(e) => setPageMeta((prev) => ({ ...prev, description: e.target.value }))}
                                    className="w-full text-xs border border-gray-200 rounded p-2 resize-none"
                                    rows={3}
                                    placeholder="검색 결과에 노출될 설명"
                                />
                            </div>
                            <div>
                                <p className="text-[11px] text-gray-500 mb-1">Search Keywords</p>
                                <input
                                    type="text"
                                    value={pageMeta.keywords}
                                    onChange={(e) => setPageMeta((prev) => ({ ...prev, keywords: e.target.value }))}
                                    className="w-full text-xs border border-gray-200 rounded p-2"
                                    placeholder="예: 랜딩페이지 제작, AI 랜딩페이지, 홈페이지 제작"
                                />
                                <p className="text-[11px] text-gray-400 mt-1">쉼표로 구분해서 입력해 주세요.</p>
                            </div>
                            <button
                                type="button"
                                onClick={applyPageMeta}
                                className="w-full rounded-lg bg-gray-900 px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-gray-800"
                            >
                                SEO 메타 적용
                            </button>
                        </div>
                    </div>

                    {!selectedElement ? (
                        <div className="flex flex-col items-center justify-center py-10 text-gray-400 space-y-4">
                            <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center"><Hand size={24} /></div>
                            <p className="text-sm text-center">
                                오른쪽 화면에서<br />수정할 요소를 클릭해 주세요
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-8 animate-fadeIn">
                            {/* 선택된 요소 정보 */}
                            <div className="pb-4 border-b border-gray-100">
                                <span className="text-xs font-mono text-blue-600 bg-blue-50 px-2 py-1 rounded">
                                    {selectedElement.tagName.toLowerCase()}
                                </span>
                                <div className="flex justify-between items-center mt-2">
                                    <p className="text-xs text-gray-400 truncate flex-1">ID: {selectedElement.id}</p>
                                    {selectedElement.hasParent && (
                                        <button
                                            onClick={selectParent}
                                            className="text-[10px] bg-gray-100 hover:bg-gray-200 text-gray-600 px-2 py-1 rounded flex items-center gap-1 transition-colors"
                                            title="현재 요소를 감싸고 있는 상위 컨테이너를 선택합니다."
                                        >
                                            <CornerRightUp size={12} /><span>상위 요소 선택</span>
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* 이미지 편집 (img 태그) */}
                            {selectedElement.tagName.toLowerCase() === 'img' && (
                                <div className="space-y-3">
                                    <label className="text-xs font-bold text-gray-700 uppercase tracking-widest flex items-center justify-between">
                                        Image Source (URL)
                                        <label className="text-[10px] bg-gray-100 px-2 py-1 rounded cursor-pointer hover:bg-gray-200 text-gray-600 font-medium transition flex justify-between gap-1">
                                            <span>업로드</span>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                className="hidden"
                                                onChange={async (e) => {
                                                    const file = e.target.files?.[0];
                                                    if (!file) return;

                                                    // 5MB 제한
                                                    if (file.size > 5 * 1024 * 1024) {
                                                        alert('이미지 용량은 5MB를 초과할 수 없습니다. 더 작은 이미지를 선택해 주세요.');
                                                        e.target.value = '';
                                                        return;
                                                    }

                                                    try {
                                                        const formData = new FormData();
                                                        formData.append('file', file);

                                                        const res = await fetch('/api/upload', {
                                                            method: 'POST',
                                                            body: formData
                                                        });

                                                        const data = await res.json();
                                                        if (!res.ok) throw new Error(data.error);

                                                        updateAttribute('src', data.url);
                                                    } catch (err: unknown) {
                                                        console.error(err);
                                                        alert(`이미지 업로드에 실패했습니다: ${err instanceof Error ? err.message : '알 수 없는 오류'}`);
                                                    } finally {
                                                        e.target.value = '';
                                                    }
                                                }}
                                            />
                                        </label>
                                    </label>
                                    <input
                                        type="text"
                                        value={selectedElement.src || ''}
                                        onChange={(e) => updateAttribute('src', e.target.value)}
                                        className="w-full text-sm border border-gray-200 rounded p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-700 font-mono mt-1"
                                        placeholder="https://... 또는 업로드한 이미지 주소"
                                    />
                                    <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mt-2 block">Alt Text</label>
                                    <input
                                        type="text"
                                        value={selectedElement.alt || ''}
                                        onChange={(e) => updateAttribute('alt', e.target.value)}
                                        className="w-full text-sm border border-gray-200 rounded p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-700"
                                        placeholder="이미지 설명"
                                    />
                                </div>
                            )}

                            {/* 일반 요소 클릭 링크 연결 */}
                            {selectedElement.tagName.toLowerCase() !== 'a' && !['img', 'input', 'textarea', 'form', 'iframe', 'video', 'audio'].includes(selectedElement.tagName.toLowerCase()) && (
                                <div className="space-y-3">
                                    <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mt-2 block">Link (Click Action)</label>
                                    <input
                                        type="text"
                                        value={selectedElement.onclick?.replace("location.href='", "").replace("'", "") || selectedElement.href || ''}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            if (val) {
                                                updateAttribute('onclick', `location.href='${val}'`);
                                                // 클릭 가능한 요소처럼 커서도 변경
                                                updateStyle('cursor', 'pointer');
                                            } else {
                                                updateAttribute('onclick', false);
                                                updateStyle('cursor', 'default');
                                            }
                                        }}
                                        className="w-full text-sm border border-gray-200 rounded p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-700 font-mono"
                                        placeholder="https://..."
                                    />
                                    <p className="text-[10px] text-gray-400 mt-1">버튼이나 텍스트 클릭 시 이동할 주소를 입력합니다.</p>
                                </div>
                            )}

                            {/* 링크 편집 (a 태그) */}
                            {selectedElement.tagName.toLowerCase() === 'a' && (
                                <div className="space-y-3">
                                    <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mt-2 block">Link Target (URL)</label>
                                    <input
                                        type="text"
                                        value={selectedElement.href || ''}
                                        onChange={(e) => updateAttribute('href', e.target.value)}
                                        className="w-full text-sm border border-gray-200 rounded p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-700 font-mono"
                                        placeholder="https://..."
                                    />
                                    <p className="text-[10px] text-gray-400 mt-1">버튼이나 링크가 이동할 웹사이트 주소를 입력해 주세요.</p>

                                    <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mt-3 block">Open in New Tab</label>
                                    <select
                                        value={selectedElement.target || '_self'}
                                        onChange={(e) => updateAttribute('target', e.target.value)}
                                        className="w-full text-sm border border-gray-200 rounded p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-700"
                                    >
                                        <option value="_self">No (Same Window)</option>
                                        <option value="_blank">Yes (New Tab)</option>
                                    </select>
                                    <p className="text-[10px] text-gray-400 mt-1">Yes를 선택하면 새 탭에서 열립니다.</p>
                                </div>
                            )}

                            {/* 입력 요소 편집 (input/textarea) */}
                            {['input', 'textarea'].includes(selectedElement.tagName.toLowerCase()) && (
                                <div className="space-y-3">
                                    <label className="text-xs font-bold text-gray-700 uppercase tracking-widest block">Placeholder</label>
                                    <input
                                        type="text"
                                        value={selectedElement.placeholder || ''}
                                        onChange={(e) => updateAttribute('placeholder', e.target.value)}
                                        className="w-full text-sm border border-gray-200 rounded p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-700"
                                    />
                                    <p className="text-[10px] text-gray-400 mt-1">입력창이 비어 있을 때 미리 보여줄 안내 문구입니다.</p>

                                    {selectedElement.tagName.toLowerCase() === 'input' && (
                                        <>
                                            <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mt-2 block">Input Type</label>
                                            <select
                                                value={selectedElement.inputType || 'text'}
                                                onChange={(e) => updateAttribute('type', e.target.value)}
                                                className="w-full text-sm border border-gray-200 rounded p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-700"
                                            >
                                                <option value="text">Text</option>
                                                <option value="email">Email</option>
                                                <option value="tel">Phone</option>
                                                <option value="number">Number</option>
                                                <option value="password">Password</option>
                                            </select>
                                        </>
                                    )}
                                </div>
                            )}

                            {/* 폼 편집 (form) */}
                            {selectedElement.tagName.toLowerCase() === 'form' && (
                                <div className="space-y-3">
                                    <label className="text-xs font-bold text-gray-700 uppercase tracking-widest block">Form Action (Webhook API)</label>
                                    <input
                                        type="text"
                                        value={selectedElement.action || ''}
                                        onChange={(e) => updateAttribute('action', e.target.value)}
                                        className="w-full text-sm border border-gray-200 rounded p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-700 font-mono"
                                        placeholder="https://..."
                                    />
                                    <p className="text-[10px] text-gray-400 mt-1">폼 제출 데이터를 보낼 웹앱 URL 또는 API 주소입니다.</p>

                                    <label className="text-xs font-bold text-gray-700 uppercase tracking-widest mt-3 block">Method</label>
                                    <select
                                        value={selectedElement.method?.toLowerCase() || 'post'}
                                        onChange={(e) => updateAttribute('method', e.target.value)}
                                        className="w-full text-sm border border-gray-200 rounded p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-700"
                                    >
                                        <option value="post">POST</option>
                                        <option value="get">GET</option>
                                    </select>
                                </div>
                            )}

                            {/* 미디어 소스 편집 (iframe, video, audio) */}
                            {['iframe', 'video', 'audio'].includes(selectedElement.tagName.toLowerCase()) && (
                                <div className="space-y-3">
                                    <label className="text-xs font-bold text-gray-700 uppercase tracking-widest block">Media Source (URL)</label>
                                    <input
                                        type="text"
                                        value={selectedElement.src || ''}
                                        onChange={(e) => updateAttribute('src', e.target.value)}
                                        className="w-full text-sm border border-gray-200 rounded p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-700 font-mono"
                                        placeholder="https://..."
                                    />
                                    <p className="text-[10px] text-gray-400 mt-1">유튜브 공유의 퍼가기 주소나 실제 미디어 주소를 입력해 주세요.</p>

                                    {['video', 'audio'].includes(selectedElement.tagName.toLowerCase()) && (
                                        <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-gray-100">
                                            <label className="flex items-center space-x-2 text-sm text-gray-600 font-medium cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedElement.autoplay || false}
                                                    onChange={e => updateAttribute('autoplay', e.target.checked)}
                                                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                                                />
                                                <span>자동 재생 (Autoplay)</span>
                                            </label>
                                            <label className="flex items-center space-x-2 text-sm text-gray-600 font-medium cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedElement.controls || false}
                                                    onChange={e => updateAttribute('controls', e.target.checked)}
                                                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                                                />
                                                <span>컨트롤 표시 (Controls)</span>
                                            </label>
                                            <label className="flex items-center space-x-2 text-sm text-gray-600 font-medium cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedElement.muted || false}
                                                    onChange={e => updateAttribute('muted', e.target.checked)}
                                                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                                                />
                                                <span>음소거 (Muted)</span>
                                            </label>
                                            <label className="flex items-center space-x-2 text-sm text-gray-600 font-medium cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedElement.loop || false}
                                                    onChange={e => updateAttribute('loop', e.target.checked)}
                                                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                                                />
                                                <span>반복 재생 (Loop)</span>
                                            </label>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* 텍스트 편집 */}
                            {!['img', 'iframe', 'video', 'audio', 'input'].includes(selectedElement.tagName.toLowerCase()) && (
                                <div className="space-y-3">
                                    <label className="text-xs font-bold text-gray-700 uppercase tracking-widest">Text Content</label>
                                    <textarea
                                        className="w-full text-sm border border-gray-200 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all font-medium text-gray-700 h-24 resize-none"
                                        value={selectedElement.innerText}
                                        onChange={(e) => updateText(e.target.value)}
                                    />
                                </div>
                            )}

                            {/* 색상 편집 */}
                            <div className="space-y-3">
                                <label className="text-xs font-bold text-gray-700 uppercase tracking-widest">Colors</label>
                                <div className="grid grid-cols-1 gap-4">
                                    {renderColorControl('Text Color', selectedElement.styles.color, (next) => updateStyle('color', next), '#111827')}
                                    {renderColorControl('Background Color', selectedElement.styles.backgroundColor, (next) => updateStyle('backgroundColor', next), '#FFFFFF')}
                                </div>

                                {/* 배경 이미지 */}
                                {['div', 'section', 'header', 'footer', 'main', 'span'].includes(selectedElement.tagName.toLowerCase()) && (
                                    <div className="mt-4 pt-3 border-t border-gray-50">
                                        <label className="text-xs text-gray-500 mb-2 flex items-center justify-between">
                                            Background Image
                                            <div className="flex items-center gap-2">
                                                <label className="text-[10px] bg-gray-100 px-2 py-1 rounded cursor-pointer hover:bg-gray-200 text-gray-600 font-medium transition flex justify-between gap-1">
                                                    <span>배경 변경</span>
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        className="hidden"
                                                        onChange={async (e) => {
                                                            const file = e.target.files?.[0];
                                                            if (!file) return;

                                                            if (file.size > 5 * 1024 * 1024) {
                                                                alert('이미지 용량은 5MB를 초과할 수 없습니다. 더 작은 이미지를 선택해 주세요.');
                                                                e.target.value = '';
                                                                return;
                                                            }

                                                            try {
                                                                const formData = new FormData();
                                                                formData.append('file', file);

                                                                const res = await fetch('/api/upload', {
                                                                    method: 'POST',
                                                                    body: formData,
                                                                });

                                                                const data = await res.json();
                                                                if (!res.ok) throw new Error(data.error || 'Upload failed');

                                                                updateStyle('backgroundImage', data.url);
                                                            } catch (err) {
                                                                console.error(err);
                                                                alert('배경 이미지 업로드에 실패했습니다.');
                                                            } finally {
                                                                e.target.value = '';
                                                            }
                                                        }}
                                                    />
                                                </label>
                                                {selectedElement.styles.backgroundImage && (
                                                    <button
                                                        type="button"
                                                        onClick={() => updateStyle('backgroundImage', '')}
                                                        className="text-[10px] bg-red-50 px-2 py-1 rounded hover:bg-red-100 text-red-600 font-medium transition"
                                                    >
                                                        배경 제거
                                                    </button>
                                                )}
                                            </div>
                                        </label>
                                        <input
                                            type="text"
                                            value={selectedElement.styles.backgroundImage || ''}
                                            onChange={(e) => updateStyle('backgroundImage', e.target.value)}
                                            className="w-full text-xs border border-gray-200 rounded p-2 focus:ring-2 focus:ring-blue-500 transition-all text-gray-700 font-mono"
                                            placeholder="URL 또는 업로드 이미지 경로"
                                        />
                                    </div>
                                )}
                            </div>

                            {/* 크기 편집 */}
                            <div className="space-y-3">
                                <label className="text-xs font-bold text-gray-700 uppercase tracking-widest">Size & Layout</label>
                                <div className="grid grid-cols-2 gap-4">
                                    {renderPixelControl('Width', 'width', 320, 0, 1440, 4, 'auto / 320px')}
                                    {renderPixelControl('Height', 'height', 240, 0, 1200, 4, 'auto / 240px')}
                                </div>
                            </div>

                            {/* 간격 편집 */}
                            <div className="space-y-3">
                                <label className="text-xs font-bold text-gray-700 uppercase tracking-widest">Spacing</label>
                                <div className="grid grid-cols-2 gap-4">
                                    {renderPixelControl('Padding', 'padding', 16, 0, 160, 1, '16px')}
                                    {renderPixelControl('Margin', 'margin', 0, 0, 160, 1, '0px')}
                                </div>
                            </div>

                            {/* 타이포그래피 */}
                            <div className="space-y-3">
                                <label className="text-xs font-bold text-gray-700 uppercase tracking-widest">Typography</label>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-gray-500 w-16">Font Size</span>
                                    <div className="flex-1 space-y-2">
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="text"
                                                value={selectedElement.styles.fontSize}
                                                onChange={(e) => updateStyle('fontSize', e.target.value)}
                                                className="w-24 text-xs border border-gray-200 rounded p-2 font-mono"
                                            />
                                            <span className="text-[11px] text-gray-400">{selectedElement.styles.fontSize}</span>
                                        </div>
                                        <input
                                            type="range"
                                            min="8"
                                            max="120"
                                            step="1"
                                            value={readPxValue(selectedElement.styles.fontSize, 16)}
                                            onChange={(e) => updateStyle('fontSize', `${e.target.value}px`)}
                                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                                        />
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-gray-500 w-16">Weight</span>
                                    <select
                                        className="flex-1 text-xs border border-gray-200 rounded p-2"
                                        value={selectedElement.styles.fontWeight || 'normal'}
                                        onChange={(e) => updateStyle('fontWeight', e.target.value)}
                                    >
                                        <option value="100">Thin (100)</option>
                                        <option value="300">Light (300)</option>
                                        <option value="400">Regular (400, normal)</option>
                                        <option value="500">Medium (500)</option>
                                        <option value="600">Semi Bold (600)</option>
                                        <option value="700">Bold (700, bold)</option>
                                        <option value="900">Black (900)</option>
                                    </select>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-gray-500 w-16">Line Height</span>
                                    <input
                                        type="text"
                                        value={selectedElement.styles.lineHeight}
                                        onChange={(e) => updateStyle('lineHeight', e.target.value)}
                                        className="flex-1 text-xs border border-gray-200 rounded p-2 font-mono"
                                        placeholder="normal, 1.5, 24px..."
                                    />
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-gray-500 w-16">Align</span>
                                    <select
                                        className="flex-1 text-xs border border-gray-200 rounded p-2"
                                        value={selectedElement.styles.textAlign}
                                        onChange={(e) => updateStyle('textAlign', e.target.value)}
                                    >
                                        <option value="left">Left</option>
                                        <option value="center">Center</option>
                                        <option value="right">Right</option>
                                        <option value="justify">Justify</option>
                                    </select>
                                </div>
                            </div>

                            {/* 요소 모서리 반경 */}
                            <div className="space-y-3">
                                <label className="text-xs font-bold text-gray-700 uppercase tracking-widest block">Border Radius</label>
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="text"
                                            value={selectedElement.styles.borderRadius}
                                            onChange={(e) => updateStyle('borderRadius', e.target.value)}
                                            className="w-24 text-xs border border-gray-200 rounded p-2 font-mono"
                                            placeholder="0px"
                                        />
                                        <span className="text-xs text-gray-500 font-mono">{selectedElement.styles.borderRadius || '0px'}</span>
                                    </div>
                                    <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        value={readPxValue(selectedElement.styles.borderRadius, 0)}
                                        onChange={(e) => updateStyle('borderRadius', `${e.target.value}px`)}
                                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                                    />
                                </div>
                            </div>

                            {/* 레이아웃 순서 및 요소 조작 */}
                            <div className="pt-4 border-t border-gray-100 grid grid-cols-2 gap-2">
                                <button
                                    onClick={() => moveElement('up')}
                                    className="col-span-1 py-2 bg-gray-50 text-gray-600 border border-gray-200 text-xs font-bold rounded hover:bg-gray-100 transition flex items-center justify-center gap-1"
                                >
                                    <ArrowUp size={14} /><span>위로</span>
                                </button>
                                <button
                                    onClick={() => moveElement('down')}
                                    className="col-span-1 py-2 bg-gray-50 text-gray-600 border border-gray-200 text-xs font-bold rounded hover:bg-gray-100 transition flex items-center justify-center gap-1"
                                >
                                    <ArrowDown size={14} /><span>아래로</span>
                                </button>
                                <button
                                    onClick={duplicateElement}
                                    className="col-span-1 py-2 bg-blue-50 text-blue-600 border border-blue-100 text-xs font-bold rounded hover:bg-blue-100 transition"
                                >
                                    <Copy size={14} className="inline-block mr-1" /> 복제
                                </button>
                                <button
                                    onClick={deleteElement}
                                    className="col-span-1 py-2 bg-red-50 text-red-600 border border-red-100 text-xs font-bold rounded hover:bg-red-100 transition"
                                >
                                    <Trash2 size={14} className="inline-block mr-1" /> 완전 삭제
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* 오른쪽: iframe 미리보기 */}
            <div className="flex-1 flex flex-col h-full overflow-hidden">
                <div className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-6 shadow-sm z-10 flex-shrink-0">
                    <div className="flex items-center gap-4">
                        <span className="text-xs text-gray-400 font-bold mr-2 tracking-wider">PREVIEW </span>

                        <div className="flex bg-gray-100 p-1 rounded-lg">
                            <button
                                onClick={() => setPreviewMode('desktop')}
                                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors flex items-center gap-1 ${previewMode === 'desktop' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                <Monitor size={14} /> PC
                            </button>
                            <button
                                onClick={() => setPreviewMode('mobile')}
                                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors flex items-center gap-1 ${previewMode === 'mobile' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                <Smartphone size={14} /> 모바일
                            </button>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        {isDeployed && (
                            <>
                                <button
                                    onClick={() => window.open(`/guides/seo?campaignId=${id}`, '_blank')}
                                    className="px-3 py-1.5 border border-gray-200 text-gray-600 text-xs font-semibold rounded hover:bg-gray-50 transition-colors"
                                >
                                    <Search size={14} className="inline-block mr-1" /> SEO 가이드
                                </button>
                                {hasForm && (
                                    <button
                                        onClick={() => window.open(`/guides/spreadsheet?campaignId=${id}`, '_blank')}
                                        className="px-3 py-1.5 border border-gray-200 text-gray-600 text-xs font-semibold rounded hover:bg-gray-50 transition-colors"
                                    >
                                        <BarChart2 size={14} className="inline-block mr-1" /> 폼 연동 가이드
                                    </button>
                                )}
                            </>
                        )}
                        <button
                            onClick={handleDeploy}
                            className="px-5 py-2 w-32 justify-center bg-gray-900 text-white text-sm font-bold rounded hover:bg-gray-800 transition-colors flex items-center gap-2"
                        >
                            <Rocket size={18} /> 배포하기
                        </button>
                    </div>
                </div>

                <div className="flex-1 bg-gray-100 p-4 md:p-8 flex justify-center overflow-auto items-start">
                    <div
                        className="relative bg-white shadow-2xl overflow-hidden border border-gray-300 transition-all duration-500 ease-in-out origin-top"
                        style={{
                            width: '100%',
                            maxWidth: previewMode === 'mobile' ? '400px' : '1280px',
                            height: previewMode === 'mobile' ? '850px' : '100%',
                            borderRadius: previewMode === 'mobile' ? '40px' : '8px',
                            borderWidth: previewMode === 'mobile' ? '12px' : '1px',
                            borderColor: previewMode === 'mobile' ? '#1f2937' : '#d1d5db',
                        }}
                    >
                        {(loading || !htmlContent) && (
                            <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center bg-white/50 backdrop-blur-sm z-50">
                                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
                                {deployingText && (
                                    <p className="text-gray-600 font-medium text-center whitespace-pre-line leading-relaxed">
                                        {deployingText}
                                    </p>
                                )}
                            </div>
                        )}
                        {htmlContent && (
                            <iframe
                                ref={iframeRef}
                                title="Visual Editor"
                                srcDoc={`<!DOCTYPE html>\n${htmlContent}`}
                                className="w-full h-full border-0 relative z-10"
                                sandbox="allow-scripts allow-modals"
                                onLoad={() => {
                                    if (iframeRef.current?.contentWindow) {
                                        setTimeout(() => {
                                            iframeRef.current?.contentWindow?.postMessage({ type: 'GET_THEME' }, '*');
                                        }, 150);
                                    }
                                }}
                            />
                        )}
                    </div>
                </div>
            </div>

            {/* 배포 완료 모달 */}
            {deployModal.show && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-[9999] flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 animate-fadeIn">
                        <div className="text-center">
                            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 text-green-600"><PartyPopper size={32} /></div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">배포가 완료되었습니다!</h3>
                            <p className="text-sm text-gray-500 mb-4">입력하신 내용이 성공적으로 배포되었습니다.<br />실제 반영까지는 보통 1분, 길면 최대 5분 정도 걸릴 수 있습니다.</p>

                            {deployModal.warning && (
                                <div className="mb-4 bg-yellow-50 text-yellow-800 text-xs p-3 rounded-lg border border-yellow-200 text-left">
                                    참고: {deployModal.warning}
                                </div>
                            )}

                            <div className="bg-gray-50 rounded p-3 mb-6 flex items-center justify-between border border-gray-100">
                                <span className="text-xs font-mono text-gray-600 truncate mr-2 text-left">{deployModal.url}</span>
                                <button onClick={() => window.open(deployModal.url, '_blank')} className="text-xs bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold py-1.5 px-3 rounded transition-colors whitespace-nowrap">열기</button>
                            </div>

                            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-6">
                                GitHub Pages 반영 속도에 따라 내용이 보이기까지 1분에서 최대 5분 정도 소요될 수 있습니다.
                            </p>

                            <div className="space-y-3">
                                <button onClick={() => window.open(`/guides/seo?campaignId=${id}`, '_blank')} className="w-full flex items-center justify-center gap-2 py-3 bg-indigo-50 text-indigo-700 font-bold rounded-lg hover:bg-indigo-100 transition-colors outline-none focus:ring-2 focus:ring-indigo-300">
                                    <Search size={20} /> SEO(구글) 연동하기
                                </button>

                                {hasForm && (
                                    <button onClick={() => window.open(`/guides/spreadsheet?campaignId=${id}`, '_blank')} className="w-full flex items-center justify-center gap-2 py-3 bg-green-50 text-green-700 font-bold rounded-lg hover:bg-green-100 transition-colors outline-none focus:ring-2 focus:ring-green-300">
                                        <BarChart2 size={20} /> 구글 시트 폼 연동하기
                                    </button>
                                )}

                                <button
                                    onClick={() => window.open(`/campaign/${id}/feedback`, '_blank')}
                                    className="w-full flex items-center justify-center gap-2 py-3 bg-amber-50 text-amber-700 font-bold rounded-lg hover:bg-amber-100 transition-colors outline-none focus:ring-2 focus:ring-amber-300"
                                >
                                    설문조사 참여하기
                                </button>
                            </div>

                            <button onClick={() => setDeployModal({ show: false, url: '' })} className="mt-6 text-sm text-gray-400 hover:text-gray-600 underline font-medium cursor-pointer">
                                닫기
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

