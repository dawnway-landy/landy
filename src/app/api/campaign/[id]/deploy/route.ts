import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { getGithubTokenForUse } from '@/lib/github-token';
import { GithubClient } from '@/lib/github';
import { processHtmlForDeploy } from '@/lib/html-utils';
import { log } from '@/lib/logger';
import { resolveMarketingAttribution, trackMarketingEvent } from '@/lib/marketing';
import { rejectInvalidOrigin } from '@/lib/request-security';
import { normalizeLegacyBranding } from '@/lib/branding';
import { getSessionUserId } from '@/lib/session';
import { canDeployCampaign, MVP_BETA_FREE_MODE } from '@/lib/mvp';

export const dynamic = 'force-dynamic';

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params;
    const invalidOriginResponse = rejectInvalidOrigin(request);
    if (invalidOriginResponse) {
        return invalidOriginResponse;
    }
    const userId = await getSessionUserId();

    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: campaign, error } = await supabaseAdmin
        .from('campaigns')
        .select(`
      *,
      users (
        github_username,
        github_access_token
      )
    `)
        .eq('id', id)
        .eq('user_id', userId)
        .single();

    if (error || !campaign) {
        return NextResponse.json({ error: 'Campaign not found or unauthorized' }, { status: 404 });
    }

    if (!canDeployCampaign(campaign.status)) {
        return NextResponse.json({
            error: MVP_BETA_FREE_MODE
                ? 'Preview가 완료된 캠페인만 배포할 수 있습니다.'
                : 'Payment required'
        }, { status: 403 });
    }

    const rawHtml = campaign.html_content || campaign.preview_html || '';
    if (!rawHtml.trim()) {
        return NextResponse.json({ error: 'HTML content not found' }, { status: 400 });
    }

    const user = campaign.users;
    if (!user?.github_access_token || !user.github_username) {
        return NextResponse.json({ error: 'GitHub account not connected' }, { status: 401 });
    }

    try {
        const githubToken = await getGithubTokenForUse(user.github_access_token, async (encryptedToken) => {
            await supabaseAdmin
                .from('users')
                .update({ github_access_token: encryptedToken })
                .eq('id', userId);
        });
        if (!githubToken) {
            return NextResponse.json({ error: 'GitHub account not connected' }, { status: 401 });
        }

        const gh = new GithubClient(githubToken);

        let repoName = campaign.repo_name || campaign.slug || `site-${campaign.id.slice(0, 8)}`;
        let nameChanged = false;

        if (!campaign.repo_name) {
            let attempt = 1;
            let currentName = repoName;
            while (await gh.checkRepoExists(user.github_username, currentName)) {
                currentName = `${repoName}-${attempt}`;
                attempt++;
                nameChanged = true;
            }
            repoName = currentName;
        }

        await gh.createRepo(repoName, `Website for ${campaign.name}`);

        const normalizedHtml = normalizeLegacyBranding(rawHtml) || '';
        const { html: cleanHtml, images } = processHtmlForDeploy(normalizedHtml);

        await gh.uploadFile(
            user.github_username,
            repoName,
            'index.html',
            cleanHtml,
            'Deploy from Landy (Clean HTML)'
        );

        for (const imgSrc of images) {
            try {
                let imgUrl = imgSrc;
                if (imgSrc.startsWith('/')) {
                    imgUrl = `${request.nextUrl.origin}${imgSrc}`;
                }

                const imgRes = await fetch(imgUrl);
                if (!imgRes.ok) throw new Error(`Failed to fetch image: ${imgRes.statusText}`);

                const arrayBuffer = await imgRes.arrayBuffer();
                const fileBuffer = Buffer.from(arrayBuffer);
                const relativePath = imgSrc.startsWith('http')
                    ? new URL(imgSrc).pathname.split('/').filter(Boolean).slice(-2).join('/')
                    : imgSrc.startsWith('/') ? imgSrc.slice(1) : imgSrc;

                await gh.uploadFile(
                    user.github_username,
                    repoName,
                    relativePath,
                    fileBuffer,
                    `Upload image: ${relativePath}`
                );
            } catch (uploadError) {
                console.warn(`Failed to upload image ${imgSrc}:`, uploadError);
            }
        }

        try {
            await gh.enablePages(user.github_username, repoName);
        } catch (pagesError) {
            console.warn('Pages enable warning:', pagesError);
        }

        const publishedUrl = `https://${user.github_username}.github.io/${repoName}/`;

        await supabaseAdmin
            .from('campaigns')
            .update({
                status: 'published',
                repo_name: repoName,
                published_url: publishedUrl,
                updated_at: new Date().toISOString()
            })
            .eq('id', id)
            .eq('user_id', userId);

        await log('CAMPAIGN_DEPLOY', {
            userId: campaign.user_id,
            campaignId: id,
            description: `배포 완료: ${publishedUrl}`,
            metadata: { repoName, publishedUrl }
        });

        const attribution = await resolveMarketingAttribution(
            (cookieName) => request.cookies.get(cookieName)?.value,
            userId,
        );

        await trackMarketingEvent({
            visitorId: attribution.visitorId,
            userId,
            campaignId: id,
            eventType: 'campaign_deployed',
            source: attribution.source,
            medium: attribution.medium,
            campaignName: attribution.campaignName,
            path: `/campaign/${id}/builder`,
            metadata: {
                repoName,
                publishedUrl,
            },
        });

        return NextResponse.json({
            success: true,
            url: publishedUrl,
            repoUrl: `https://github.com/${user.github_username}/${repoName}`,
            warning: nameChanged ? `저장소 이름이 중복되어 자동으로 변경되었습니다 (${repoName})` : null
        });

    } catch (err: unknown) {
        console.error('Deploy error:', err);
        const message = err instanceof Error ? err.message : 'Deploy failed';
        await log('ERROR', {
            userId: campaign?.user_id,
            description: `배포 실패 [${id}]: ${message}`,
            metadata: { campaignId: id }
        });
        if (message === 'TOKEN_EXPIRED') {
            return NextResponse.json({ error: 'TOKEN_EXPIRED' }, { status: 401 });
        }
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
