import { NextRequest, NextResponse } from 'next/server';
import slugify from 'slugify';
import { v4 as uuidv4 } from 'uuid';

import { resolveMarketingAttribution, trackMarketingEvent } from '@/lib/marketing';
import { BETA_APPROVAL_REQUIRED_MESSAGE, canCreateProject, ONE_PROJECT_BETA_MESSAGE } from '@/lib/mvp';
import { rejectInvalidOrigin } from '@/lib/request-security';
import { getSessionUserId } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabase/admin';

async function saveImageToStorage(base64Data: string, filename: string, userId: string): Promise<string | null> {
    if (!base64Data || !filename) return null;

    try {
        const base64Content = base64Data.replace(/^data:image\/\w+;base64,/, '');
        const buffer = Buffer.from(base64Content, 'base64');
        const ext = filename.split('.').pop() || 'png';
        const uniqueFilename = `${userId}/${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${ext}`;

        const { error } = await supabaseAdmin.storage.from('campaign-assets').upload(uniqueFilename, buffer, {
            contentType: `image/${ext}`,
            upsert: false,
        });

        if (error) {
            console.error('Storage upload error in campaign route:', error);
            return null;
        }

        const { data } = supabaseAdmin.storage.from('campaign-assets').getPublicUrl(uniqueFilename);
        return data.publicUrl;
    } catch (error) {
        console.error('Failed to save image to storage:', error);
        return null;
    }
}

function isUploadedImage(value: unknown): value is { data: string; filename: string } {
    return typeof value === 'object'
        && value !== null
        && typeof (value as { data?: unknown }).data === 'string'
        && typeof (value as { filename?: unknown }).filename === 'string';
}

export async function GET() {
    try {
        const userId = await getSessionUserId();

        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { data: campaigns, error } = await supabaseAdmin
            .from('campaigns')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

        if (error) throw error;

        return NextResponse.json({ campaigns });
    } catch (error) {
        console.error('Get campaigns error:', error);
        return NextResponse.json({ error: 'Failed to get campaigns' }, { status: 500 });
    }
}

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
        const { name, businessInfo } = body;

        if (businessInfo) {
            if (isUploadedImage(businessInfo.logo) && businessInfo.logo.data.startsWith('data:')) {
                const url = await saveImageToStorage(businessInfo.logo.data, businessInfo.logo.filename, userId);
                if (url) {
                    businessInfo.logo = {
                        ...businessInfo.logo,
                        data: url,
                    };
                }
            }

            if (Array.isArray(businessInfo.portfolioImages)) {
                for (let i = 0; i < businessInfo.portfolioImages.length; i += 1) {
                    const image = businessInfo.portfolioImages[i];
                    if (isUploadedImage(image) && image.data.startsWith('data:')) {
                        const url = await saveImageToStorage(image.data, image.filename, userId);
                        if (url) {
                            businessInfo.portfolioImages[i] = {
                                ...image,
                                data: url,
                            };
                        }
                    }
                }
            }
        }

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

        const { data: campaign, error } = await supabaseAdmin
            .from('campaigns')
            .insert({
                user_id: userId,
                name,
                slug,
                status: 'draft',
                regeneration_count: 0,
                business_info: businessInfo,
                repo_name: slug,
                published_url: `https://${githubUsername}.github.io/${slug}/`,
            })
            .select()
            .single();

        if (error) {
            if (error.code === '23505') {
                return NextResponse.json(
                    { error: '이미 사용 중인 페이지 주소입니다. 다른 주소를 입력해 주세요.' },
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
            path: '/campaign/new',
            metadata: {
                project_type: 'ai',
            },
        });

        return NextResponse.json({ campaign });
    } catch (error: unknown) {
        console.error('Create campaign error:', error);
        const message = error instanceof Error ? error.message : 'Failed to create campaign';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
