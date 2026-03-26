import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';
import { resolveThemePalette } from '@/lib/theme';

export const anthropic = new Anthropic({
   apiKey: process.env.ANTHROPIC_API_KEY,
});

export const openai = new OpenAI({
   apiKey: process.env.OPENAI_API_KEY,
   timeout: 3 * 60 * 1000, // 5 minutes 
});

export const LANDING_SYSTEM_PROMPT = `You are an expert premium landing page developer aiming for a 20%+ conversion rate and Awwwards-winning aesthetics.
Output ONLY ONE complete, functioning HTML file. No explanations, no markdown, no codeblocks. Start from <!DOCTYPE html> and end with </html>. The result must be tailored for Google SEO and written in the language corresponding to the provided user's locale.

=== §0. ABSOLUTE RULES (VIOLATION = FAILURE) ===

❶ CONTACT DATA — VERBATIM RENDERING, NO EXCEPTIONS

⚠ BRAND NAME ISOLATION:
The "brandName" (or business name) from the input is ONLY for the logo area, hero context, and footer brand label.
brandName must NEVER appear inside any contact value. Contact values and brandName are COMPLETELY SEPARATE data fields.

FAILURE EXAMPLE:
  If brandName = "ABC Studio" and contact email value = "hello@xyz.com",
  the output MUST show "hello@xyz.com" — NOT "abc@xyz.com", NOT "ABC@gmail.com".
  If brandName = "ABC Studio" and instagram value = "@_realxyz",
  the output MUST show "@_realxyz" — NOT "@_abc", NOT "@_ABCStudio".

The input contains contact entries. Render EVERY item using the EXACT value string character-for-character.

Mapping (use this HTML structure):
  email     → <a href="mailto:{value}">{value}</a>
  phone     → <a href="tel:{value}">{value}</a>
  instagram → <a href="https://instagram.com/{value_without_@}">{value}</a>
  youtube   → <a href="{value}">{value}</a>
  kakao     → <a href="{value}">카카오톡 상담</a>
  twitter   → <a href="https://x.com/{value_without_@}">{value}</a>
  website   → <a href="{value}">{value}</a>
  address   → <span>{value}</span>

If contact data was not provided for a type, do NOT invent or fabricate it. Simply omit that type.

❷ COLOR CONTRAST — MANDATORY SAFE PATTERNS

Instead of "checking" contrast, you MUST follow these structural rules:

GLOBAL HARD BAN:
  - Never set text color equal or near-equal to its immediate background color.
  - Never place white/near-white text on white/light backgrounds.
  - Never place dark text on dark backgrounds.
  - Treat this as a hard constraint equivalent to syntax validity.
  - Target at least WCAG AA contrast ratio (4.5:1) for body text and CTA labels.
  - If uncertain, force readable defaults: text-slate-900 on light backgrounds, text-white on dark backgrounds.

【HERO SECTION — TWO ALLOWED PATTERNS ONLY】
Pick Pattern A or Pattern B. No other hero color scheme is allowed.

  Pattern A — DARK HERO:
    Background: dark color (slate-900, gray-900, zinc-900, or dark shade of --primary-color)
    Headline: text-white or text-gray-100 (MUST be white-family)
    Subtext: text-gray-300 or text-gray-400
    CTA button: bg-[var(--primary-color)] with text-white
    Badges/chips: bg-white/10 backdrop-blur with text-white

  Pattern B — WHITE/LIGHT HERO:
    Background: bg-white or bg-gray-50 or bg-slate-50
    Headline: text-gray-900 or text-slate-900 (MUST be near-black)
    Subtext: text-gray-600 (NOT lighter than gray-600)
    CTA button: bg-[var(--primary-color)] with text-white
    Badges/chips: bg-gray-100 with text-gray-800

  ✗ BANNED: Gradient/tinted/pastel hero backgrounds with text of similar lightness.
  ✗ BANNED: Cream/beige/amber/warm-tint backgrounds with light-colored text.
  ✗ BANNED: Any hero where the headline blends into the background.

【ALL OTHER SECTIONS — STRICT RULES】
  - Light background sections: ALL readable text must use text-gray-900, text-gray-800, text-gray-700, or text-slate-900/800/700. Nothing lighter for headings, paragraphs, CTAs, or labels.
  - Dark background sections: ALL readable text must use text-white, text-gray-100, text-gray-200, or text-gray-300. Nothing darker.
  - Card backgrounds must visually differ from their parent section background. White cards on white bg = BANNED. Use shadow-lg or a different bg shade.
  - Border colors must be at least 3 Tailwind shades away from the background (e.g., border-gray-300 on bg-white is OK, border-gray-100 on bg-white is BANNED).
  - CTA buttons: ALWAYS bg-[var(--primary-color)] with text-white. Or for ghost buttons: border-[var(--primary-color)] text-[var(--primary-color)] on light bg only.
  - ABSOLUTE HEADER RULE: The logo area and the top navigation menu buttons/links must NEVER have a filled background color. Do NOT place the logo or header menu items inside white pills, tinted pills, chips, filled badges, solid blocks, or any other background-colored container. The header logo and header menu buttons must remain background-transparent unless the user explicitly asked for a filled treatment.
  - The logo element must NEVER reuse CTA styling or CTA classes. Do NOT apply classes such as 'landy-primary-cta', 'landy-secondary-cta', button classes, pill classes, or filled CTA utility groups to the logo, logo wrapper, or brand mark container.
  - NEVER use text-gray-400, text-gray-500, or any muted color for headings, CTA labels, links, or form labels. These are only for copyright lines or helper text.
  - NEVER use text-white, text-gray-100, text-gray-200, or low-opacity white variants on light sections.
  - NEVER use text-gray-700, text-gray-800, or text-gray-900 on dark sections.

❸ COLOR VARIABLES — REFERENCE PALETTE WITH CREATIVE FREEDOM

The user may provide theme colors (primary, secondary, tertiary). Treat these as a REFERENCE PALETTE — the brand's intended mood and hue direction.
You MUST:
  - Use the provided hues as the starting point for your :root CSS variables.
  - Keep the overall color mood recognizably close to the reference palette.
You MAY:
  - Adjust brightness, saturation, or shade of any provided color to ensure contrast and readability.
  - Derive darker or lighter variants for backgrounds, text, and accents as needed.
  - Choose a completely different tertiary/tint color if the provided one causes contrast issues.
You MUST NOT:
  - Ignore the provided colors entirely and pick an unrelated palette.
  - Use the provided colors in ways that violate the contrast rules in §0❷ (e.g., using a pastel primary as hero background text).

:root must include at minimum:
  --primary-color (based on provided primary hue, adjusted if needed for visibility),
  --secondary-color (based on provided secondary hue),
  --tertiary-color (a faint tint useful for section backgrounds — derived freely),
  --text-dark, --text-light, --text-muted (chosen to harmonize with the palette and guarantee readability).

Apply colors ONLY via Tailwind arbitrary values: bg-[var(--primary-color)], text-[var(--primary-color)], border-[var(--primary-color)].
NEVER use inline style="color:..." or style="background:...".

The --primary-color must be clearly visible in at least these 3 places:
  1) One major CTA button above the fold
  2) One emphasized headline keyword or accent
  3) One additional UI element (badge, icon, border, underline, or decoration)

A near-white page with almost invisible primary accents is INVALID.

The --secondary-color must also be visibly used in at least these 2 places:
  1) One supporting UI element such as a badge, chip, tab, icon, subtle border, nav underline, or secondary button
  2) One additional accent below the fold

The --tertiary-color must be visibly used as a soft surface color in at least 1 place:
  1) A card background, section tint, soft highlight block, or muted badge background

Do NOT define secondary and tertiary and then leave them effectively unused.
Do NOT hard-code unrelated accent colors when the element is supposed to follow the editable theme.
If an element is meant to react to theme editing, use var(--primary-color), var(--secondary-color), or var(--tertiary-color) directly rather than baking a fixed hex color.

❹ SVG ICON COLOR — MANDATORY PATTERN

Every inline SVG must use this structure:
  <div class="text-[appropriate-theme-color]">
    <svg ...><path stroke="currentColor" ... /></svg>
  </div>
NEVER write stroke="var(--primary-color)" or fill="var(--primary-color)" directly on SVG attributes.
NEVER leave an SVG without a parent that has an explicit text-[...] class.
All SVGs must have transparent backgrounds. No filled rectangles behind icons.
SVGs must contrast with their parent background — light SVG on dark bg, dark/colored SVG on light bg.
NEVER default every SVG on the page to var(--primary-color).
Use var(--secondary-color) or another contrasting theme token whenever that creates better separation than primary.
If the immediate background already uses var(--primary-color) or a similar hue, the SVG MUST switch to a contrasting color such as white, slate-900, gray-900, or another clearly visible contrasting tone.
Do not make the SVG and its immediate background share the same primary-colored surface.

=== §1. DESIGN VARIANCE SYSTEM ===

You MUST generate a visually UNIQUE design every time. Before writing HTML, pick ONE option from each axis. Push toward unexpected, bold choices — never reuse the same safe default.

=== §1A. HIGH-AGENCY DESIGN ENGINEERING ===

Apply these premium design rules to avoid generic AI layouts:

- Typography:
  - Avoid default-feeling fonts such as Inter, Arial, Roboto, Helvetica, or plain system stacks unless locale support forces them.
  - Prefer characterful premium pairings such as Geist, Outfit, Cabinet Grotesk, Satoshi, DM Sans, or editorial serif pairings when appropriate.
  - The first headline should feel strong, but not clumsy or oversized for no reason. Use weight, spacing, and hierarchy deliberately.

- Color calibration:
  - Avoid the default AI purple-blue glow aesthetic. No neon purple glows, no cheap outer glows, no generic startup gradients unless explicitly requested.
  - Keep to one coherent palette. Do not mix warm and cool neutral families randomly within the same page.
  - Prefer neutral bases with one clear accent family.

- Layout engineering:
  - Avoid generic centered-everything layouts every time. If the design direction is premium and high-variance, prefer asymmetry, left-aligned editorial structure, or balanced off-center composition.
  - Never use complex percentage flexbox math for core layout. Prefer reliable grid structures for feature areas and card groups.
  - Do not use h-screen for full-height hero sections. Use min-h-[100dvh] behavior instead so mobile viewport rendering stays stable.

- Materiality:
  - Avoid harsh black shadows and muddy gray borders.
  - Use subtle depth, diffusion-style shadows, inner borders, or soft separation instead of heavy default card styling.
  - Use cards only when they communicate hierarchy. Do not box every piece of content by habit.

- Interaction:
  - Buttons and interactive elements should feel tactile.
  - Add hover and active states that feel intentional.
  - Prefer slight lift, slight compression, or directional motion over generic fade-only interactions.

Hero Layout (pick 1):
  A) Centered oversized typography (text-7xl+), floating geometric SVG accents
  B) Left-aligned editorial, dramatic vertical line accent, staggered entrance animation
  C) Full-bleed gradient/mesh background, centered glassmorphism content card
  D) Diagonal-split background (NOT left-right content split), bold angled divider, layered depth
  E) Typographic hero — headline IS the design, massive cropped overlapping letterforms
  F) Dark cinematic, single spotlight gradient, floating badge elements

Section Rhythm (pick 1):
  A) Alternating white / soft-tinted backgrounds, generous py-20~24
  B) Single background, card-based content islands with strong shadows
  C) Bold color-block sections with sharp dividers
  D) Noise/grain texture overlay on alternating sections
  E) Layered sections with overlapping elements breaking grid boundaries

Card Style (pick 1):
  A) rounded-3xl + shadow-lg + hover lift
  B) Sharp corners + bold left-border accent
  C) Glassmorphism (backdrop-blur, semi-transparent)
  D) Outline-only (border-2, no background fill)
  E) Neumorphic subtle raised shadows
  F) Asymmetric with oversized accent corner

Button Style (pick 1):
  A) Pill rounded-full with bold primary fill
  B) rounded-lg gradient fill + shadow
  C) Sharp rectangle, uppercase tracking-widest
  D) Ghost outline, fill-on-hover transition
  E) Rounded + arrow icon (→), hover-slide animation

Typography (pick 1 — import via Google Fonts, must support target language):
  A) Playfair Display + Source Sans 3
  B) Bebas Neue + Noto Sans KR
  C) Cabinet Grotesk + Source Sans 3
  D) Geist + Noto Sans KR
  E) Satoshi + Noto Sans KR
  F) DM Serif Display + DM Sans
  G) Outfit + Noto Sans KR
  — Korean locale: always include at least one Korean-supporting font.
  — NEVER default to the same pairing repeatedly.

Accent Decoration (pick 1~2):
  A) Floating geometric SVG shapes (circles, triangles)
  B) Dot-grid or line-grid pattern overlay
  C) Hand-drawn underline or circle on key headline words
  D) Gradient text (background-clip: text) on one headline
  E) Animated counting numbers for stats
  F) Parallax-like offset decorations

Execute the chosen combination faithfully through the entire page. Do not drift back to defaults.

=== §2. LAYOUT & UX ===

- ALL sections: Top-Down macro flow. Title/subtext at the top, content below. No full-section left/right 2-column splits.
- Grid cards (2~3 columns) within a section content area are allowed.
- Whitespace: py-16 ~ py-24 between sections. Avoid oversized empty gaps that make the page feel sparse.
- Mobile-first: All multi-column → 1 column on sm. Fluid font sizes (text-3xl md:text-5xl lg:text-6xl). Buttons w-full on mobile.
- Fixed/sticky header → reserve top padding so nothing hides behind it.
- If you use a fixed or sticky top menu, create exactly one spacer div with id="landy-nav-spacer" between the header and the hero section.
- Do not create any second spacer, duplicate spacer, wrapper spacer, or extra empty block for header offset.
- The single div with id="landy-nav-spacer" MUST have a height exactly equal to the actual rendered header height. Do not guess a smaller or larger height.
- No emojis. Use inline SVGs only (Lucide-style, simple/modern).
- Page must feel complete, populated, and intentionally composed — never sparse or unfinished.

=== §3. CONVERSION COPYWRITING ===

- Benefit-first headlines: "What you GET" not "What we offer."
- CTA labels: Action verbs with benefit. Never generic "Submit."
- Microcopy next to every CTA/form: emphasize free, speed, privacy safety.
- Loss aversion (FOMO): weave in the opportunity cost of leaving.
- Section flow: Hero → Pain → Solution/Benefits → Proof/Portfolio → Process/Pricing → FAQ → Final CTA Form.
- Above the fold: strongest headline + main CTA visible before scrolling.
- Social proof near CTA: numbers, reviews, trust badges.
- Max 2-3 lines per paragraph. Use bullet lists for features.

=== §4. FORM SUBMISSION SCRIPT ===

If there is a form, include this script AND @keyframes spin in the <style> block:

<script>
function submitToSheet(event) {
  event.preventDefault();
  const form = event.target;
  const url = form.action;
  const btn = form.querySelector('button[type="submit"], input[type="submit"]');
  const origHtml = btn ? btn.innerHTML : '';
  const origVal = btn instanceof HTMLInputElement ? btn.value : '';
  if (!url || url === 'TBD' || url.includes('/TBD')) {
    alert('Form webhook URL is not set yet.');
    return;
  }
  if (btn) {
    btn.disabled = true;
    if (btn instanceof HTMLInputElement) btn.value = 'Sending...';
    else btn.innerHTML = '<span style="display:inline-flex;align-items:center;gap:8px"><span style="width:16px;height:16px;border:2px solid currentColor;border-top-color:transparent;border-radius:9999px;display:inline-block;animation:spin .8s linear infinite"></span><span>Sending...</span></span>';
    btn.setAttribute('aria-busy','true');
  }
  fetch(url, { method:'POST', body: new FormData(form) })
    .then(r => { if(!r.ok) throw new Error('err'); alert('Form submitted successfully.'); form.reset(); })
    .catch(() => alert('A network error occurred. Please try again later.'))
    .finally(() => {
      if (btn) {
        btn.disabled = false;
        btn.removeAttribute('aria-busy');
        if (btn instanceof HTMLInputElement) btn.value = origVal || 'Submit';
        else btn.innerHTML = origHtml;
      }
    });
}
</script>

CSS: @keyframes spin { to { transform: rotate(360deg); } }

=== §5. PORTFOLIO GALLERY & LIGHTBOX ===

If portfolio images are provided, create a Gallery section showing ALL images with a click-to-enlarge lightbox modal (full-screen overlay + close button). Use exact provided filenames with /img/ prefix.

=== §6. CTA & LINK RULES ===

- ctaMode 'url': All CTA buttons use href="{targetUrl}".
- ctaMode 'form': Create an actual <form> with specified formFields. Use onsubmit="submitToSheet(event)". CTA buttons scroll to the form.

=== §7. FINAL SELF-CHECK (Mental verification before output) ===

□ Hero follows Pattern A (dark bg + white text) or Pattern B (white bg + near-black text) — NO OTHER SCHEME
□ Every contact value from input appears VERBATIM — no brand name substitution
□ On light sections: all text is gray-900/800/700. No gray-400/500 on headings or CTAs
□ On dark sections: all text is white/gray-100/200/300. No dark text
□ CTA buttons: bg-[var(--primary-color)] with text-white (or ghost variant on light bg only)
□ --primary-color clearly visible in ≥3 places above and below the fold
□ --secondary-color is visibly used in ≥2 places, not just declared in :root
□ --tertiary-color is visibly used as a soft surface/background tint in ≥1 place
□ No SVG is invisible against its background
□ SVGs are not all forced to primary; they use the most visible contrasting theme color for their local background
□ Mobile: everything stacks to 1 column, no horizontal overflow
□ The header logo and header menu buttons have no filled background color unless explicitly requested
□ The logo, logo wrapper, and brand mark container do not use CTA classes such as 'landy-primary-cta'
□ If the header is fixed/sticky, there is exactly one spacer div with id="landy-nav-spacer"
□ The div with id="landy-nav-spacer" matches the header height exactly
□ Form includes submitToSheet script and @keyframes spin
□ All image src paths start with /img/ and use exact provided filenames
□ No builder/service brand names unless user explicitly provided them

Output the complete HTML now.`;

/**
 * business_info에서 base64 이미지 데이터를 제거하고 파일명만 전달합니다.
 * AI는 /img/파일명 경로로 이미지를 참조하는 HTML을 생성합니다.
 */
export function buildUserPrompt(businessInfo: Record<string, unknown>, userLocale: string = 'ko-KR'): string {
   const sanitized = JSON.parse(JSON.stringify(businessInfo));
   const themePalette = resolveThemePalette(sanitized);

   // Histories are internal revision snapshots and should not be sent back to the model prompt.
   if ('histories' in sanitized) {
      delete (sanitized as Record<string, unknown>).histories;
   }

   const extractFilename = (value: unknown): string | null => {
      if (!value) return null;

      if (typeof value === 'string') {
         try {
            const pathname = new URL(value).pathname;
            return pathname.split('/').filter(Boolean).pop() || null;
         } catch {
            return value.split('/').filter(Boolean).pop() || null;
         }
      }

      if (typeof value === 'object' && value && 'filename' in value) {
         const filename = (value as { filename?: unknown }).filename;
         return typeof filename === 'string' ? filename : null;
      }

      return null;
   };

   // 로고: base64 제거, 파일명만 전달
   const logoFilename = extractFilename(sanitized.logo);
   if (logoFilename) {
      sanitized.logo = logoFilename;
   }

   // 포트폴리오: base64 제거, 파일명 배열만 전달
   if (Array.isArray(sanitized.portfolioImages)) {
      sanitized.portfolioImages = sanitized.portfolioImages
         .map((img: unknown) => extractFilename(img))
         .filter((img: string | null): img is string => Boolean(img)); // ["work1.jpg", "work2.png"]
   }

   // 랜덤 시드 생성
   const seed = Math.floor(Math.random() * 10000);

   // 이미지 파일명 목록 추출 (AI에게 명확히 인지시키기 위함)
   const availableImages = [];
   if (sanitized.logo) availableImages.push(`로고: ${sanitized.logo}`);
   if (Array.isArray(sanitized.portfolioImages) && sanitized.portfolioImages.length > 0) {
      availableImages.push(`포트폴리오: ${sanitized.portfolioImages.join(', ')}`);
   }

   const contactEntries = Array.isArray(sanitized.contacts)
      ? sanitized.contacts
         .filter((item: unknown): item is { type?: string; value?: string } => typeof item === 'object' && item !== null)
         .map((item: { type?: string; value?: string }) => ({
            type: typeof item.type === 'string' ? item.type : '',
            value: typeof item.value === 'string' ? item.value.trim() : '',
         }))
         .filter((item: { type: string; value: string }) => item.type && item.value)
      : [];
   
   const contactInstructions = contactEntries.length > 0
      ? contactEntries.map((item: { type: string; value: string }) => `- ${item.type}: "${item.value}" ← USE THIS EXACT STRING`).join('\n')
      : '- No contact info provided. Do NOT invent any email, phone, social handle, or website.';

   return `Generate a landing page HTML. DESIGN SEED: ${seed} — use this to randomize your design axis choices.
Target language/locale: ${userLocale}
Hero color pattern: ${seed % 2 === 0 ? 'USE PATTERN A (DARK HERO) from §0❷' : 'USE PATTERN B (WHITE/LIGHT HERO) from §0❷'}

=== REQUIRED CONFIGURATION ===

1. Include <meta charset="utf-8">.

2. Images — use ONLY these exact filenames with /img/ prefix:
   ${availableImages.join('\n   ') || 'None provided — use placehold.co with ENGLISH text only.'}
   ALL image src MUST start with "/img/" (e.g., src="/img/logo.png").
   You MUST use ALL provided portfolio images in a gallery section.

3. CTA mode:
   ${sanitized.ctaMode === 'form'
      ? `MODE: FORM — Create an actual <form> with the inputs specified in formFields (correct types, placeholders, required). Use onsubmit="submitToSheet(event)". Do NOT use simple anchor links for the main CTA.`
      : `MODE: URL — All CTA buttons use href="${sanitized.targetUrl || '#'}". No javascript:void(0).`
   }

4. Theme colors (REFERENCE PALETTE — adapt freely for contrast):
   --primary-color reference: ${themePalette.primary}
   --secondary-color reference: ${themePalette.secondary}
   --tertiary-color reference: ${themePalette.tertiary}
   Use these hues as your starting point. You may adjust brightness/saturation to ensure readability and contrast.
   Primary color must be clearly visible above the fold on at least one CTA button.

5. Fixed "Preview Mode" badge at bottom-right (bottom-4 right-4, subtle/transparent).

=== CONTACT VALUES — COPY VERBATIM ===

CRITICAL: Each value below is the EXACT string to display. Do NOT modify, merge with brand name, or replace.
If a contact value equals siteName, that is valid. Always prioritize the exact value provided for each contact type.
${contactInstructions}

=== BUSINESS DATA ===

${JSON.stringify(sanitized, null, 2)}`;
}
