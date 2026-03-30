import fs from 'fs';
import path from 'path';

import { NextRequest, NextResponse } from 'next/server';
import slugify from 'slugify';
import { v4 as uuidv4 } from 'uuid';

import { resolveMarketingAttribution, trackMarketingEvent } from '@/lib/marketing';
import { BETA_APPROVAL_REQUIRED_MESSAGE, canCreateProject, ONE_PROJECT_BETA_MESSAGE } from '@/lib/mvp';
import { rejectInvalidOrigin } from '@/lib/request-security';
import { getSessionUserId } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function POST(request: NextRequest) {
    try {
        const invalidOriginResponse = rejectInvalidOrigin(request);
        if (invalidOriginResponse) {
            return invalidOriginResponse;
        }

        const userId = await getSessionUserId();

        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const [{ data: existingCampaigns, error: existingCampaignError }, { data: userRow, error: userRowError }] = await Promise.all([
            supabaseAdmin
                .from('campaigns')
                .select('id')
                .eq('user_id', userId)
                .order('created_at', { ascending: false })
                .limit(1),
            supabaseAdmin
                .from('users')
                .select('beta_project_created, is_beta_approved')
                .eq('id', userId)
                .single(),
        ]);

        if (existingCampaignError) throw existingCampaignError;
        if (userRowError) throw userRowError;

        if (userRow?.is_beta_approved !== true) {
            return NextResponse.json(
                { error: BETA_APPROVAL_REQUIRED_MESSAGE },
                { status: 403 },
            );
        }

        if (!canCreateProject(userRow?.beta_project_created === true)) {
            return NextResponse.json(
                {
                    error: ONE_PROJECT_BETA_MESSAGE,
                    existingCampaignId: existingCampaigns?.[0]?.id ?? null,
                },
                { status: 409 },
            );
        }

        const body = await request.json();
        const { templateId, name } = body;

        if (!templateId || !name) {
            return NextResponse.json({ error: 'Missing templateId or name' }, { status: 400 });
        }

        const templatePath = path.join(process.cwd(), 'src', 'lib', 'templates', `${templateId}.html`);
        if (!fs.existsSync(templatePath)) {
            return NextResponse.json({ error: 'Template not found' }, { status: 404 });
        }
        const templateHtml = await fs.promises.readFile(templatePath, 'utf-8');

        let slug = body.slug;
        if (!slug) {
            const baseSlug = slugify(name, { lower: true, strict: true, locale: 'ko' });
            slug = `${baseSlug}-${uuidv4().slice(0, 8)}`;
        }

        const { data: user } = await supabaseAdmin
            .from('users')
            .select('github_username')
            .eq('id', userId)
            .single();

        const githubUsername = user?.github_username || 'username';
        const publishedUrl = `https://${githubUsername}.github.io/${slug}/`;

        const { data: campaign, error } = await supabaseAdmin
            .from('campaigns')
            .insert({
                user_id: userId,
                name,
                slug,
                status: 'preview',
                regeneration_count: 0,
                type: 'template',
                business_info: {
                    templateId,
                    isTemplate: true,
                },
                repo_name: slug,
                published_url: publishedUrl,
                html_content: templateHtml,
                preview_html: templateHtml,
            })
            .select()
            .single();

        if (error) {
            if (error.code === '23505') {
                return NextResponse.json(
                    { error: '이미 사용 중인 페이지 주소(URL)입니다. 다른 주소를 입력해 주세요.' },
                    { status: 409 },
                );
            }
            throw error;
        }

        await supabaseAdmin
            .from('users')
            .update({ beta_project_created: true })
            .eq('id', userId);

        const attribution = await resolveMarketingAttribution(
            (cookieName) => request.cookies.get(cookieName)?.value,
            userId,
        );

        await trackMarketingEvent({
            visitorId: attribution.visitorId,
            userId,
            campaignId: campaign.id,
            eventType: 'campaign_created',
            source: attribution.source,
            medium: attribution.medium,
            campaignName: attribution.campaignName,
            path: '/templates',
            metadata: {
                project_type: 'template',
                template_id: templateId,
            },
        });

        return NextResponse.json({ campaign });
    } catch (error: unknown) {
        console.error('Create template campaign error:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Failed to create campaign from template' },
            { status: 500 },
        );
    }
}
