import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { getGithubTokenForUse } from '@/lib/github-token';
import { GithubClient } from '@/lib/github';
import { processHtmlForDeploy } from '@/lib/html-utils';
import { rejectInvalidOrigin } from '@/lib/request-security';
import { getSessionUserId } from '@/lib/session';

export const dynamic = 'force-dynamic';

function applyFormAction(html: string, actionUrl: string): { html: string; updated: boolean } {
    let updated = false;

    const nextHtml = html.replace(/<form\b([^>]*)>/gi, (match, attrs) => {
        updated = true;

        let nextAttrs = attrs;

        if (/action\s*=/.test(nextAttrs)) {
            nextAttrs = nextAttrs.replace(/action\s*=\s*(['"]).*?\1/gi, `action="${actionUrl}"`);
        } else {
            nextAttrs += ` action="${actionUrl}"`;
        }

        if (/method\s*=/.test(nextAttrs)) {
            nextAttrs = nextAttrs.replace(/method\s*=\s*(['"]).*?\1/gi, 'method="post"');
        } else {
            nextAttrs += ' method="post"';
        }

        return `<form${nextAttrs}>`;
    });

    return { html: nextHtml, updated };
}

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params;

    try {
        const invalidOriginResponse = rejectInvalidOrigin(request);
        if (invalidOriginResponse) {
            return invalidOriginResponse;
        }

        const userId = await getSessionUserId();

        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { webAppUrl } = await request.json();

        if (!webAppUrl || typeof webAppUrl !== 'string' || !/^https:\/\/script\.google\.com\/macros\//i.test(webAppUrl)) {
            return NextResponse.json({ error: '유효한 Google Apps Script 웹앱 URL을 입력해주세요.' }, { status: 400 });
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
            return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
        }

        const sourceHtml = campaign.html_content || campaign.preview_html || '';
        if (!sourceHtml) {
            return NextResponse.json({ error: 'HTML content not found' }, { status: 400 });
        }

        const { html: updatedHtml, updated } = applyFormAction(sourceHtml, webAppUrl.trim());
        if (!updated) {
            return NextResponse.json({ error: '페이지에서 form 요소를 찾지 못했습니다.' }, { status: 400 });
        }

        await supabaseAdmin
            .from('campaigns')
            .update({
                html_content: updatedHtml,
                preview_html: updatedHtml,
                updated_at: new Date().toISOString(),
            })
            .eq('id', id)
            .eq('user_id', userId);

        if (campaign.status === 'published' && campaign.repo_name && campaign.users?.github_access_token) {
            const githubToken = await getGithubTokenForUse(campaign.users.github_access_token, async (encryptedToken) => {
                await supabaseAdmin
                    .from('users')
                    .update({ github_access_token: encryptedToken })
                    .eq('id', userId);
            });
            if (!githubToken) {
                return NextResponse.json({ error: 'GitHub account not connected' }, { status: 401 });
            }

            const gh = new GithubClient(githubToken);
            await gh.uploadFile(
                campaign.users.github_username,
                campaign.repo_name,
                'index.html',
                processHtmlForDeploy(updatedHtml).html,
                'Apply Google Apps Script form action via Landy'
            );
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Form action update error:', error);
        return NextResponse.json({ error: '폼 액션 자동 적용에 실패했습니다.' }, { status: 500 });
    }
}
