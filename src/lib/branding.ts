export function normalizeLegacyBranding(input: string | null | undefined): string | null | undefined {
    if (!input) return input;

    return input
        // Replace only standalone legacy brand labels, not emails, handles, or URLs.
        .replace(/(?<![@._\w-])Dawnway(?![@._\w-])/g, 'Landy')
        .replace(/(?<![@._\w-])dawnway(?![@._\w-])/g, 'Landy')
        .replace(/(?<![@._\w-])던웨이(?![@._\w-])/g, 'Landy');
}

function toPublishedAssetUrl(assetPath: string, publishedUrl: string): string {
    const cleanPublishedUrl = publishedUrl.endsWith('/') ? publishedUrl : `${publishedUrl}/`;
    const normalizedPath = assetPath.replace(/^\/+/, '');
    return new URL(normalizedPath, cleanPublishedUrl).toString();
}

function shouldRewriteAssetPath(assetPath: string): boolean {
    if (!assetPath) return false;
    if (assetPath.startsWith('data:') || assetPath.startsWith('blob:') || assetPath.startsWith('mailto:') || assetPath.startsWith('tel:')) {
        return false;
    }
    if (/^https?:\/\//i.test(assetPath)) {
        return false;
    }

    return (
        assetPath.startsWith('./') ||
        assetPath.startsWith('../') ||
        assetPath.startsWith('/img/') ||
        assetPath.startsWith('/uploads/') ||
        assetPath.startsWith('img/') ||
        assetPath.startsWith('uploads/')
    );
}

function rewriteSrcSetValue(srcSet: string, publishedUrl: string): string {
    return srcSet
        .split(',')
        .map((entry) => {
            const trimmed = entry.trim();
            if (!trimmed) return trimmed;

            const parts = trimmed.split(/\s+/);
            const candidate = parts[0];
            if (!shouldRewriteAssetPath(candidate)) return trimmed;

            parts[0] = toPublishedAssetUrl(candidate, publishedUrl);
            return parts.join(' ');
        })
        .join(', ');
}

export function rewritePublishedAssetUrls(input: string | null | undefined, publishedUrl: string | null | undefined): string | null | undefined {
    if (!input || !publishedUrl) return input;

    let html = input;

    html = html.replace(
        /\b(src|poster)\s*=\s*(['"])([^'"]+)\2/gi,
        (match, attr, quote, value) => shouldRewriteAssetPath(value) ? `${attr}=${quote}${toPublishedAssetUrl(value, publishedUrl)}${quote}` : match,
    );

    html = html.replace(
        /\bsrcset\s*=\s*(['"])([^'"]+)\1/gi,
        (_match, quote, value) => `srcset=${quote}${rewriteSrcSetValue(value, publishedUrl)}${quote}`,
    );

    html = html.replace(
        /url\((['"]?)([^'")]+)\1\)/gi,
        (match, quote, value) => shouldRewriteAssetPath(value) ? `url(${quote}${toPublishedAssetUrl(value, publishedUrl)}${quote})` : match,
    );

    return html;
}

export function prepareCampaignHtmlForDisplay(
    input: string | null | undefined,
    publishedUrl?: string | null,
): string | null | undefined {
    const normalized = normalizeLegacyBranding(input);
    return rewritePublishedAssetUrls(normalized, publishedUrl);
}
