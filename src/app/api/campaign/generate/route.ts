import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { anthropic, LANDING_SYSTEM_PROMPT, buildUserPrompt } from '@/lib/openai';
import { log } from '@/lib/logger';
import { resolveMarketingAttribution, trackMarketingEvent } from '@/lib/marketing';
import { rejectInvalidOrigin } from '@/lib/request-security';
import { getSessionUserId } from '@/lib/session';
import { enforceAccessibleThemeUsage, injectThemeVariables, replaceThemePaletteLiterals, resolveThemePalette } from '@/lib/theme';
import { canGenerateCampaign, canRegenerateProject, MVP_BETA_FREE_MODE, REGENERATE_LIMIT_MESSAGE } from '@/lib/mvp';

export const maxDuration = 600;

interface AnthropicStreamEvent {
    type: string;
    message?: {
        usage?: {
            input_tokens?: number;
        };
        model?: string;
    };
    delta?: {
        type?: string;
        text?: string;
        stop_reason?: string;
    };
    usage?: {
        output_tokens?: number;
    };
}

function isStoredImage(value: unknown): value is { data: string; filename: string } {
    return typeof value === 'object'
        && value !== null
        && typeof (value as { data?: unknown }).data === 'string'
        && typeof (value as { filename?: unknown }).filename === 'string';
}

function extractImageReference(value: unknown): { filename: string; url: string } | null {
    if (isStoredImage(value)) {
        return {
            filename: value.filename,
            url: value.data,
        };
    }

    if (typeof value === 'string') {
        try {
            const url = new URL(value);
            const filename = url.pathname.split('/').filter(Boolean).pop();
            return filename ? { filename, url: value } : null;
        } catch {
            return null;
        }
    }

    return null;
}

interface BusinessContactValue {
    type: string;
    value: string;
}

function normalizeContactValueByType(type: string, rawValue: string): string | null {
    const value = rawValue.trim();
    if (!value) return null;

    switch (type) {
        case 'email':
            return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? value : null;
        case 'phone':
        case 'tel':
            return /\d/.test(value) ? value : null;
        case 'instagram':
            if (/^https?:\/\/(www\.)?instagram\.com\/\S+$/i.test(value)) return value;
            if (/^@?[a-zA-Z0-9._]{1,30}$/.test(value)) return value.startsWith('@') ? value : `@${value}`;
            return null;
        case 'website':
            if (/^https?:\/\/\S+$/i.test(value)) return value;
            if (/^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(value)) return `https://${value}`;
            return null;
        default:
            return value;
    }
}

function extractBusinessContacts(businessInfo: Record<string, unknown>): BusinessContactValue[] {
    const contacts = businessInfo.contacts;
    if (!Array.isArray(contacts)) return [];

    return contacts
        .filter((item): item is { type?: unknown; value?: unknown } => typeof item === 'object' && item !== null)
        .map((item) => ({
            type: typeof item.type === 'string' ? item.type.trim().toLowerCase() : '',
            value: typeof item.value === 'string' ? item.value : '',
        }))
        .map((item) => ({
            type: item.type,
            value: normalizeContactValueByType(item.type, item.value),
        }))
        .filter((item): item is BusinessContactValue => Boolean(item.type && item.value));
}

function replaceFirstMatch(input: string, pattern: RegExp, replacement: string): string {
    let used = false;
    return input.replace(pattern, (match) => {
        if (used) return match;
        used = true;
        return replacement;
    });
}

function sanitizeGeneratedContactDetails(html: string, businessInfo: Record<string, unknown>): string {
    if (!html) return html;

    const contacts = extractBusinessContacts(businessInfo);
    const email = contacts.find((item) => item.type === 'email')?.value;
    const instagram = contacts.find((item) => item.type === 'instagram')?.value;
    const website = contacts.find((item) => item.type === 'website')?.value;
    const phone = contacts.find((item) => item.type === 'phone' || item.type === 'tel')?.value;

    let output = html;

    if (email) {
        output = output.replace(/Landy\.ceo@gmail\.com/gi, email);
        output = output.replace(/mailto:Landy\.ceo@gmail\.com/gi, `mailto:${email}`);
        if (!output.includes(email) && /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(output)) {
            output = replaceFirstMatch(output, /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, email);
        }
    } else {
        output = output.replace(/Landy\.ceo@gmail\.com/gi, '');
        output = output.replace(/mailto:Landy\.ceo@gmail\.com/gi, '#');
    }

    if (instagram) {
        output = output.replace(/@_Landy/gi, instagram);
        output = output.replace(/https?:\/\/(www\.)?instagram\.com\/_?landy\/?/gi, instagram);
    } else {
        output = output.replace(/@_Landy/gi, '');
        output = output.replace(/https?:\/\/(www\.)?instagram\.com\/_?landy\/?/gi, '#');
    }

    if (website) {
        output = output.replace(/https?:\/\/landy\.app\/?/gi, website);
        output = output.replace(/https?:\/\/www\.landy\.app\/?/gi, website);
    }

    if (phone && !output.includes(phone) && /\b01\d[-\s]?\d{3,4}[-\s]?\d{4}\b/.test(output)) {
        output = replaceFirstMatch(output, /\b01\d[-\s]?\d{3,4}[-\s]?\d{4}\b/g, phone);
    }

    return output;
}

function normalizeFooterYear(html: string): string {
    if (!html) return html;

    const currentYear = new Date().getFullYear();
    return html.replace(
        /(©|&copy;)\s*(19|20)\d{2}([\s\S]{0,120}?all rights reserved\.?)/gi,
        (_match, copyrightMark, _yearPrefix, suffix) => `${copyrightMark} ${currentYear}${suffix}`,
    );
}

export async function POST(request: NextRequest) {
    let userId: string | null = null;
    let campaignId: string | undefined;
    let shouldRollbackDraftCampaign = false;

    try {
        const invalidOriginResponse = rejectInvalidOrigin(request);
        if (invalidOriginResponse) {
            return invalidOriginResponse;
        }

        userId = await getSessionUserId();

        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        campaignId = body.campaignId;

        const { data: campaign, error: campaignError } = await supabaseAdmin
            .from('campaigns')
            .select('*')
            .eq('id', campaignId)
            .eq('user_id', userId)
            .single();

        if (campaignError || !campaign) {
            return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
        }

        if (campaign.status === 'published') {
            return NextResponse.json({ error: 'Cannot regenerate a published campaign' }, { status: 400 });
        }

        const isRegeneration = campaign.status !== 'draft';
        if (isRegeneration && !canRegenerateProject(campaign.regeneration_count ?? 0)) {
            return NextResponse.json({ error: REGENERATE_LIMIT_MESSAGE }, { status: 403 });
        }
        shouldRollbackDraftCampaign = campaign.status === 'draft';

        const { data: user, error: userError } = await supabaseAdmin
            .from('users')
            .select('*')
            .eq('id', userId)
            .single();

        if (userError || !user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        if (!canGenerateCampaign({
            freeGenerationUsed: user.free_generation_used === true,
            campaignStatus: campaign.status,
        })) {
            return NextResponse.json({
                error: MVP_BETA_FREE_MODE
                    ? '현재 생성 정책으로는 이 캠페인을 다시 생성할 수 없습니다.'
                    : '무료 생성 횟수를 모두 소진했습니다. 결제가 필요합니다.'
            }, { status: MVP_BETA_FREE_MODE ? 403 : 402 });
        }

        if (!process.env.ANTHROPIC_API_KEY) {
            console.error('ANTHROPIC_API_KEY is not set.');
            return NextResponse.json({ error: 'Anthropic API key is not configured.' }, { status: 500 });
        }

        let customSystemPrompt = '';
        try {
            const { data: settingRow } = await supabaseAdmin
                .from('system_settings')
                .select('value')
                .eq('key', 'ai_landing_system_prompt')
                .maybeSingle();
            if (typeof settingRow?.value === 'string' && settingRow.value.trim()) {
                customSystemPrompt = settingRow.value.trim();
            }
        } catch (e) {
            console.warn('[Generate] Failed to load DB prompt, using default:', e);
        }

        const systemPrompt = customSystemPrompt
            ? `${customSystemPrompt}

---
The following hard system rules are mandatory and override any conflicting instructions above.
${LANDING_SYSTEM_PROMPT}`
            : LANDING_SYSTEM_PROMPT;

        const acceptLanguage = request.headers.get('accept-language') || 'ko-KR';
        const userPrompt = buildUserPrompt(campaign.business_info, acceptLanguage);

        const responseStream = await anthropic.messages.create({
            model: 'claude-opus-4-6',
            max_tokens: 64000,
            system: systemPrompt,
            messages: [
                { role: 'user', content: userPrompt }
            ],
            stream: true
        });

        let generatedHtml = '';
        let inputTokens = 0;
        let outputTokens = 0;
        let stopReason = '';
        let modelUsed = 'claude-opus-4-6';

        for await (const rawEvent of responseStream) {
            const event = rawEvent as AnthropicStreamEvent;
            if (event.type === 'message_start') {
                inputTokens = event.message?.usage?.input_tokens || 0;
                modelUsed = event.message?.model || 'claude-opus-4-6';
            } else if (event.type === 'content_block_delta' && event.delta?.type === 'text_delta') {
                generatedHtml += event.delta.text || '';
            } else if (event.type === 'message_delta') {
                if (event.usage?.output_tokens) {
                    outputTokens = event.usage.output_tokens;
                }
                if (event.delta?.stop_reason) {
                    stopReason = event.delta.stop_reason;
                }
            }
        }

        if (!generatedHtml) {
            console.error('Anthropic returned empty content or structure changed:', stopReason);
            return NextResponse.json({ error: 'AI generation result is empty.' }, { status: 500 });
        }

        let cleanHtml = generatedHtml.trim();

        const htmlBlockRegex = /```html([\s\S]*?)```/i;
        const match = cleanHtml.match(htmlBlockRegex);
        if (match && match[1]) {
            cleanHtml = match[1].trim();
        }

        const doctypeIndex = cleanHtml.toLowerCase().indexOf('<!doctype html>');
        if (doctypeIndex !== -1) {
            cleanHtml = cleanHtml.substring(doctypeIndex);
        }

        const htmlEndIndex = cleanHtml.toLowerCase().lastIndexOf('</html>');
        if (htmlEndIndex !== -1) {
            cleanHtml = cleanHtml.substring(0, htmlEndIndex + '</html>'.length);
        }

        if (cleanHtml.length < 500) {
            console.error('Failed to parse proper HTML from Anthropic response:', cleanHtml.substring(0, 100) + '...');
            throw new Error('AI failed to generate structural HTML');
        }

        if (!cleanHtml.toLowerCase().includes('</body>')) {
            cleanHtml += '\n</body>';
        }
        if (!cleanHtml.toLowerCase().includes('</html>')) {
            cleanHtml += '\n</html>';
        }

        cleanHtml = cleanHtml.trim();

        const businessInfo = campaign.business_info || {};
        const ctaButtonText = typeof (businessInfo as Record<string, unknown>).ctaButtonText === 'string'
            ? (businessInfo as Record<string, unknown>).ctaButtonText as string
            : undefined;
        const themePalette = resolveThemePalette(businessInfo);
        cleanHtml = replaceThemePaletteLiterals(cleanHtml, themePalette);
        cleanHtml = injectThemeVariables(cleanHtml, themePalette);
        cleanHtml = enforceAccessibleThemeUsage(
            cleanHtml,
            themePalette,
            ctaButtonText,
        );
        cleanHtml = sanitizeGeneratedContactDetails(cleanHtml, businessInfo as Record<string, unknown>);
        cleanHtml = normalizeFooterYear(cleanHtml);

        const logoAsset = extractImageReference((businessInfo as Record<string, unknown>).logo);
        if (logoAsset) {
            cleanHtml = cleanHtml.split(`/img/${logoAsset.filename}`).join(logoAsset.url);
        }

        const portfolioImages = (businessInfo as Record<string, unknown>).portfolioImages;
        if (Array.isArray(portfolioImages)) {
            portfolioImages.forEach((img) => {
                const asset = extractImageReference(img);
                if (asset) {
                    cleanHtml = cleanHtml.split(`/img/${asset.filename}`).join(asset.url);
                }
            });
        }

        if (!user.free_generation_used) {
            await supabaseAdmin
                .from('users')
                .update({ free_generation_used: true })
                .eq('id', userId);
        }

        const currentHistories = Array.isArray(businessInfo.histories) ? businessInfo.histories : [];
        const newHistories = [
            {
                html: cleanHtml,
                createdAt: new Date().toISOString()
            },
            ...currentHistories
        ].slice(0, 5);

        const updatedBusinessInfo = {
            ...businessInfo,
            histories: newHistories
        };

        const nextRegenerationCount = campaign.status === 'draft'
            ? campaign.regeneration_count ?? 0
            : (campaign.regeneration_count ?? 0) + 1;

        await supabaseAdmin
            .from('campaigns')
            .update({
                status: 'preview',
                html_content: cleanHtml,
                css_content: '',
                js_content: '',
                preview_html: cleanHtml,
                business_info: updatedBusinessInfo,
                regeneration_count: nextRegenerationCount,
            })
            .eq('id', campaignId)
            .eq('user_id', userId);

        const totalTokens = inputTokens + outputTokens;

        await supabaseAdmin.from('ai_generation_logs').insert([{
            campaign_id: campaignId,
            model_used: modelUsed,
            prompt_tokens: inputTokens,
            completion_tokens: outputTokens,
            total_tokens: totalTokens,
            status: 'success'
        }]);

        await log('CAMPAIGN_GENERATE', {
            userId,
            campaignId,
            description: `AI 랜딩페이지 생성 완료 (${totalTokens} tokens)`,
            metadata: {
                model: modelUsed,
                prompt_tokens: inputTokens,
                completion_tokens: outputTokens,
            }
        });

        const attribution = await resolveMarketingAttribution(
            (cookieName) => request.cookies.get(cookieName)?.value,
            userId,
        );

        await trackMarketingEvent({
            visitorId: attribution.visitorId,
            userId,
            campaignId,
            eventType: 'campaign_generated',
            source: attribution.source,
            medium: attribution.medium,
            campaignName: attribution.campaignName,
            path: `/campaign/${campaignId}/preview`,
            metadata: {
                model: modelUsed,
                total_tokens: totalTokens,
            },
        });

        return NextResponse.json({
            success: true,
            preview_html: cleanHtml,
        });

    } catch (error: unknown) {
        console.error('Generate error:', error);
        const message = error instanceof Error ? error.message : String(error);

        try {
            await log('ERROR', {
                userId: userId ?? undefined,
                description: `AI 생성 실패: ${message}`,
            });
        } catch {
            // ignore
        }

        try {
            if (campaignId && userId) {
                await supabaseAdmin.from('ai_generation_logs').insert([{
                    error_message: message,
                    status: 'error'
                }]);

                if (shouldRollbackDraftCampaign) {
                    await supabaseAdmin
                        .from('campaigns')
                        .delete()
                        .eq('id', campaignId)
                        .eq('user_id', userId);
                }
            }
        } catch (rollbackError) {
            console.error('Failed to rollback campaign:', rollbackError);
        }

        return NextResponse.json(
            { error: 'Failed to generate' },
            { status: 500 }
        );
    }
}
