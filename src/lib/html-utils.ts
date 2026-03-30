
/**
 * HTML 정제 및 이미지 추출 유틸리티
 */

export interface ProcessedHtmlResult {
    html: string;
    images: string[]; // 추출된 이미지 경로 리스트 (로컬 파일 시스템 경로)
}

export function processHtmlForDeploy(html: string): ProcessedHtmlResult {
    let processedHtml = html;
    const images: string[] = [];

    // 1. 에디터용 스크립트/스타일 제거
    processedHtml = processedHtml.replace(/<script id="landy-editor-script"[\s\S]*?<\/script>/gi, '');
    processedHtml = processedHtml.replace(/<style id="landy-editor-style"[\s\S]*?<\/style>/gi, '');

    // 2. 워터마크 제거
    // <div id="landy-watermark" ...>...</div>
    processedHtml = processedHtml.replace(/<div id="landy-watermark"[\s\S]*?<\/div>/gi, '');

    // 3. 에디터 관련 속성 제거
    // contenteditable="true"
    processedHtml = processedHtml.replace(/\s*contenteditable="true"/gi, '');

    // class="... landy-selected ..." 등 제거
    // 단순하게 landy-selected, landy-highlight 클래스명만 제거 (문자열 치환)
    processedHtml = processedHtml.replace(/landy-selected/g, '');
    processedHtml = processedHtml.replace(/landy-highlight/g, '');
    processedHtml = processedHtml.replace(/landy-hover/g, '');
    processedHtml = processedHtml.replace(/<([a-z0-9]+)([^>]*)>\s*Preview Mode\s*<\/\1>/gi, '');
    processedHtml = processedHtml.replace(/<([a-z0-9]+)([^>]*)>\s*PREVIEW MODE\s*<\/\1>/gi, '');
    processedHtml = processedHtml.replace(/<([a-z0-9]+)([^>]*)>\s*프리뷰 모드\s*<\/\1>/gi, '');

    // 4. 이미지 경로 처리 및 추출
    // <img src="/img/..." ...>
    // 로컬 이미지 경로 (/img/...)를 찾아서 리스트에 추가하고, 
    // HTML 내 경로는 상대 경로(./img/...)로 변경

    // 정규식으로 src 속성 찾기
    const imgRegex = /<img[^>]+src="([^">]+)"/g;

    processedHtml = processedHtml.replace(imgRegex, (match, src) => {
        // 로컬 경로 또는 외부(Supabase 등) 이미지
        if (src.startsWith('/img/') || src.startsWith('/uploads/') || src.startsWith('http')) {
            images.push(src);

            // 외부 URL (supabase 등)은 뒷부분 파일명만 추출해서 상대경로로 할당
            if (src.startsWith('http')) {
                try {
                    const url = new URL(src);
                    const filename = url.pathname.split('/').filter(Boolean).slice(-2).join('/');
                    return match.replace(src, `./${filename}`);
                } catch {
                    return match;
                }
            } else {
                // 예: /img/logo.png -> ./img/logo.png
                return match.replace(src, `.${src}`);
            }
        }
        return match;
    });

    // background-image: url('/img/...') 또는 url('http...') 처리
    const bgRegex = /url\(['"]?([^'"]+)['"]?\)/gi; // 모든 url() 추출
    processedHtml = processedHtml.replace(bgRegex, (match, src) => {
        if (src.startsWith('/img/') || src.startsWith('/uploads/') || src.startsWith('http')) {
            images.push(src);
            if (src.startsWith('http')) {
                try {
                    const url = new URL(src);
                    const filename = url.pathname.split('/').filter(Boolean).slice(-2).join('/');
                    return `url('./${filename}')`;
                } catch {
                    return match;
                }
            }
            return `url('.${src}')`;
        }
        return match;
    });

    return { html: processedHtml, images };
}
