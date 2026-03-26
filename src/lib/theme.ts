import { COLOR_MOODS } from '@/types/campaign';

export interface ThemePalette {
    primary: string;
    secondary: string;
    tertiary: string;
}

const DEFAULT_THEME: ThemePalette = {
    primary: '#2563EB',
    secondary: '#1D4ED8',
    tertiary: '#DBEAFE',
};

function normalizeHex(value: string | undefined | null): string | null {
    if (!value || typeof value !== 'string') return null;

    const trimmed = value.trim();
    if (!trimmed) return null;

    if (/^#[0-9a-f]{6}$/i.test(trimmed)) {
        return trimmed.toUpperCase();
    }

    if (/^#[0-9a-f]{3}$/i.test(trimmed)) {
        const [, r, g, b] = trimmed;
        return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
    }

    return null;
}

function lightenHex(hex: string, ratio: number): string {
    const safeRatio = Math.max(0, Math.min(1, ratio));
    const normalized = normalizeHex(hex) || DEFAULT_THEME.primary;
    const red = parseInt(normalized.slice(1, 3), 16);
    const green = parseInt(normalized.slice(3, 5), 16);
    const blue = parseInt(normalized.slice(5, 7), 16);

    const mix = (channel: number) =>
        Math.round(channel + (255 - channel) * safeRatio)
            .toString(16)
            .padStart(2, '0');

    return `#${mix(red)}${mix(green)}${mix(blue)}`.toUpperCase();
}

function sanitizeRootThemeDeclarations(input: string, palette: ThemePalette): string {
    if (!input) return input;

    return input.replace(/:root\s*\{[\s\S]*?\}/gi, (rootBlock) => {
        let nextBlock = rootBlock;
        nextBlock = nextBlock.replace(/--primary-color\s*:\s*[^;}{]+;/gi, `--primary-color: ${palette.primary};`);
        nextBlock = nextBlock.replace(/--secondary-color\s*:\s*[^;}{]+;/gi, `--secondary-color: ${palette.secondary};`);
        nextBlock = nextBlock.replace(/--tertiary-color\s*:\s*[^;}{]+;/gi, `--tertiary-color: ${palette.tertiary};`);
        return nextBlock;
    });
}

export function resolveThemePalette(businessInfo: Record<string, unknown> | null | undefined): ThemePalette {
    if (!businessInfo || typeof businessInfo !== 'object') {
        return DEFAULT_THEME;
    }

    const brandColorMode = businessInfo.brandColorMode;
    const brandColors = businessInfo.brandColors as { main?: string; sub1?: string; sub2?: string } | undefined;

    if (brandColorMode === 'hex' && brandColors) {
        const primary = normalizeHex(brandColors.main) || DEFAULT_THEME.primary;
        const secondary = normalizeHex(brandColors.sub1) || DEFAULT_THEME.secondary;
        const tertiary = normalizeHex(brandColors.sub2) || lightenHex(primary, 0.82);

        return { primary, secondary, tertiary };
    }

    const moodValue = typeof businessInfo.brandColorMood === 'string' ? businessInfo.brandColorMood : '';
    const mood = COLOR_MOODS.find((item) => item.value === moodValue);
    if (mood) {
        const [primaryColor, secondaryColor] = mood.colors.split(',').map((value) => value.trim());
        const primary = normalizeHex(primaryColor) || DEFAULT_THEME.primary;
        const secondary = normalizeHex(secondaryColor) || DEFAULT_THEME.secondary;

        return {
            primary,
            secondary,
            tertiary: lightenHex(secondary, 0.84),
        };
    }

    return DEFAULT_THEME;
}

export function injectThemeVariables(html: string, palette: ThemePalette): string {
    const forceThemeVarDeclarations = (input: string): string => {
        let output = input;
        const declarations: Array<[string, string]> = [
            ['--primary-color', palette.primary],
            ['--secondary-color', palette.secondary],
            ['--tertiary-color', palette.tertiary],
        ];

        for (const [name, value] of declarations) {
            const regex = new RegExp(`${name}\\s*:\\s*[^;}{]+;`, 'gi');
            output = output.replace(regex, `${name}: ${value};`);
        }

        return output;
    };

    const styleTag = `
<style id="landy-theme-vars">
  :root {
    --primary-color: ${palette.primary} !important;
    --secondary-color: ${palette.secondary} !important;
    --tertiary-color: ${palette.tertiary} !important;
  }
</style>`;

    if (!html) return html;
    const sanitizedHtml = sanitizeRootThemeDeclarations(forceThemeVarDeclarations(html), palette);

    if (sanitizedHtml.includes('id="landy-theme-vars"')) {
        return sanitizeRootThemeDeclarations(
            sanitizedHtml.replace(/<style id="landy-theme-vars">[\s\S]*?<\/style>/i, styleTag.trim()),
            palette,
        );
    }

    if (/<\/head>/i.test(sanitizedHtml)) {
        return sanitizeRootThemeDeclarations(
            sanitizedHtml.replace(/<\/head>/i, `${styleTag}\n</head>`),
            palette,
        );
    }

    if (/<head[^>]*>/i.test(sanitizedHtml)) {
        return sanitizeRootThemeDeclarations(
            sanitizedHtml.replace(/<head[^>]*>/i, (match) => `${match}\n${styleTag}`),
            palette,
        );
    }

    return sanitizeRootThemeDeclarations(`${styleTag}\n${sanitizedHtml}`, palette);
}

function upsertHeadStyle(html: string, styleId: string, css: string): string {
    const styleTag = `<style id="${styleId}">\n${css}\n</style>`;

    if (!html) return html;

    const existingRegex = new RegExp(`<style id="${styleId}">[\\s\\S]*?<\\/style>`, 'i');
    if (existingRegex.test(html)) {
        return html.replace(existingRegex, styleTag);
    }

    if (/<head[^>]*>/i.test(html)) {
        return html.replace(/<head[^>]*>/i, (match) => `${match}\n${styleTag}`);
    }

    return `${styleTag}\n${html}`;
}

function upsertHeadScript(html: string, scriptId: string, script: string): string {
    const scriptTag = `<script id="${scriptId}">\n${script}\n</script>`;

    if (!html) return html;

    const existingRegex = new RegExp(`<script id="${scriptId}">[\\s\\S]*?<\\/script>`, 'i');
    if (existingRegex.test(html)) {
        return html.replace(existingRegex, scriptTag);
    }

    if (/<head[^>]*>/i.test(html)) {
        return html.replace(/<head[^>]*>/i, (match) => `${match}\n${scriptTag}`);
    }

    return `${scriptTag}\n${html}`;
}

export function enforceAccessibleThemeUsage(
    html: string,
    _palette: ThemePalette,
    _ctaText?: string,
): string {
    if (!html) return html;

    void _palette;
    void _ctaText;

    let output = html;

    const css = `
header[class*="fixed"],
nav[class*="fixed"],
header.fixed,
nav.fixed,
header[class*="sticky"],
nav[class*="sticky"],
header.sticky,
nav.sticky {
  z-index: 80 !important;
}

svg [stroke="currentColor"] {
  stroke: currentColor !important;
}

svg [fill="currentColor"] {
  fill: currentColor !important;
}
`;

    output = upsertHeadStyle(output, 'landy-contrast-guard', css.trim());

    const navGuardScript = `
(function() {
  const spacerId = 'landy-nav-spacer';

  function findTopFixedNav() {
    const candidates = Array.from(document.querySelectorAll('header, nav'));
    return candidates.find((element) => {
      const style = window.getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return style.position === 'fixed' && rect.top <= 4 && rect.height > 0;
    }) || null;
  }

  function applyNavSpacing() {
    const nav = findTopFixedNav();
    const existingSpacer = document.getElementById(spacerId);

    if (!nav) {
      if (existingSpacer) existingSpacer.remove();
      return;
    }

    const navHeight = Math.ceil(nav.getBoundingClientRect().height || nav.offsetHeight || 0);
    if (navHeight <= 0) return;

    const spacer = existingSpacer || document.createElement('div');
    spacer.id = spacerId;
    spacer.setAttribute('aria-hidden', 'true');
    spacer.style.width = '100%';
    spacer.style.height = (navHeight) + 'px';
    spacer.style.pointerEvents = 'none';
    spacer.style.flex = 'none';

    if (!existingSpacer) {
      nav.insertAdjacentElement('afterend', spacer);
    }
  }

  window.addEventListener('load', applyNavSpacing);
  window.addEventListener('resize', applyNavSpacing);
  document.addEventListener('DOMContentLoaded', applyNavSpacing);
  applyNavSpacing();
})();
`;

    output = upsertHeadScript(output, 'landy-nav-guard', navGuardScript.trim());

    return output;
}

export function replaceThemePaletteLiterals(html: string, palette: ThemePalette): string {
    if (!html) return html;

    const protectedDeclarations = new Map<string, string>();
    let protectedHtml = html;
    let declarationIndex = 0;

    const protectDeclaration = (name: string, value: string) => {
        const token = `__LANDY_THEME_DECL_${declarationIndex++}__`;
        protectedDeclarations.set(token, `${name}: ${value};`);
        const regex = new RegExp(`(${name}\\s*:\\s*)[^;}{]+;`, 'gi');
        protectedHtml = protectedHtml.replace(regex, token);
    };

    protectDeclaration('--primary-color', palette.primary);
    protectDeclaration('--secondary-color', palette.secondary);
    protectDeclaration('--tertiary-color', palette.tertiary);

    const replacements: Array<[string, string]> = [
        [palette.primary, 'var(--primary-color)'],
        [palette.secondary, 'var(--secondary-color)'],
        [palette.tertiary, 'var(--tertiary-color)'],
    ];

    let output = protectedHtml;

    for (const [source, token] of replacements) {
        const normalized = normalizeHex(source);
        if (!normalized) continue;

        const regex = new RegExp(normalized.replace('#', '\\#'), 'gi');
        output = output.replace(regex, token);
    }

    for (const [token, declaration] of protectedDeclarations.entries()) {
        output = output.replace(new RegExp(token, 'g'), declaration);
    }

    return sanitizeRootThemeDeclarations(output, palette);
}
