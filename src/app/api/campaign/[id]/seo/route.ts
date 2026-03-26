import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { getGithubTokenForUse } from '@/lib/github-token';
import { GithubClient } from '@/lib/github';
import { processHtmlForDeploy } from '@/lib/html-utils';
import { rejectInvalidOrigin } from '@/lib/request-security';
import { getSessionUserId } from '@/lib/session';

export const dynamic = 'force-dynamic';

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

        const { metaTag } = await request.json();

        if (!metaTag || !metaTag.includes('<meta')) {
            return NextResponse.json({ error: '유효한 메타 태그가 아닙니다.' }, { status: 400 });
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

        const user = campaign.users;
        if (!user?.github_access_token) {
            return NextResponse.json({ error: 'GitHub account not connected' }, { status: 401 });
        }

        let dbHtmlContent = campaign.html_content || '';
        let githubHtmlContent: string | null = null;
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

        if (campaign.status === 'published' && campaign.repo_name) {
            githubHtmlContent = await gh.getFileContent(user.github_username, campaign.repo_name, 'index.html');
        }

        const nameMatch = metaTag.match(/name=["']([^"']+)["']/i);
        const metaName = nameMatch ? nameMatch[1] : null;

        const insertOrReplaceMetaTag = (html: string, newTag: string, tagName: string | null): string | null => {
            let processedHtml = html;

            if (tagName) {
                const regex = new RegExp(`<meta\\s+[^>]*name=["']${tagName}["'][^>]*>`, 'gi');
                processedHtml = processedHtml.replace(regex, '');
            }

            const headMatch = processedHtml.match(/<head[^>]*>/i);
            if (headMatch) {
                const headTag = headMatch[0];
                const insertIndex = headMatch.index! + headTag.length;
                return processedHtml.substring(0, insertIndex) + `\n    ${newTag}` + processedHtml.substring(insertIndex);
            }
            return null;
        };

        const newDbHtml = insertOrReplaceMetaTag(dbHtmlContent, metaTag, metaName);
        if (!newDbHtml) {
            return NextResponse.json({ error: 'DB HTML에서 <head> 태그를 찾을 수 없습니다.' }, { status: 400 });
        }
        dbHtmlContent = newDbHtml;

        if (githubHtmlContent) {
            githubHtmlContent = insertOrReplaceMetaTag(githubHtmlContent, metaTag, metaName);
        }

        await supabaseAdmin
            .from('campaigns')
            .update({
                html_content: dbHtmlContent,
                preview_html: processHtmlForDeploy(dbHtmlContent).html,
                updated_at: new Date().toISOString()
            })
            .eq('id', id)
            .eq('user_id', userId);

        if (campaign.status === 'published' && campaign.repo_name) {
            const finalHtmlToPush = githubHtmlContent || processHtmlForDeploy(dbHtmlContent).html;

            await gh.uploadFile(
                user.github_username,
                campaign.repo_name,
                'index.html',
                finalHtmlToPush,
                'Add SEO meta tag via Landy'
            );
        }

        return NextResponse.json({ success: true });

    } catch (err: unknown) {
        console.error('SEO Meta Tag update error:', err);
        return NextResponse.json({
            error: err instanceof Error ? err.message : 'Failed to update SEO tag'
        }, { status: 500 });
    }
}
