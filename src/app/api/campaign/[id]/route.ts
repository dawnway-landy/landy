import { supabaseAdmin } from '@/lib/supabase/admin';
import { NextRequest, NextResponse } from 'next/server';
import { getGithubTokenForUse } from '@/lib/github-token';
import { GithubClient } from '@/lib/github';
import { normalizeLegacyBranding, prepareCampaignHtmlForDisplay } from '@/lib/branding';
import { rejectInvalidOrigin } from '@/lib/request-security';
import { getSessionUserId } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params;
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
        console.error('Error fetching campaign (GET):', error);
        return NextResponse.json({ error: 'Campaign not found or unauthorized' }, { status: 404 });
    }

    const { users, ...safeCampaign } = campaign;

    if (campaign.status === 'published' && campaign.repo_name && users?.github_access_token) {
        try {
            const githubToken = await getGithubTokenForUse(users.github_access_token, async (encryptedToken) => {
                await supabaseAdmin
                    .from('users')
                    .update({ github_access_token: encryptedToken })
                    .eq('id', userId);
            });
            if (!githubToken) {
                throw new Error('Missing GitHub token');
            }
            const gh = new GithubClient(githubToken);
            const gitHtml = await gh.getFileContent(users.github_username, campaign.repo_name, 'index.html');
            if (gitHtml) {
                safeCampaign.html_content = prepareCampaignHtmlForDisplay(gitHtml, campaign.published_url);
            }
        } catch (e) {
            console.warn('Failed to fetch latest index.html from github, falling back to DB content', e);
        }
    }

    safeCampaign.html_content = prepareCampaignHtmlForDisplay(safeCampaign.html_content, campaign.published_url);
    safeCampaign.preview_html = prepareCampaignHtmlForDisplay(safeCampaign.preview_html, campaign.published_url);

    if (safeCampaign.business_info && Array.isArray(safeCampaign.business_info.histories)) {
        safeCampaign.business_info.histories = safeCampaign.business_info.histories.map((history: { html?: string; createdAt: string }) => ({
            ...history,
            html: prepareCampaignHtmlForDisplay(history.html, campaign.published_url) || '',
        }));
    }

    return NextResponse.json(safeCampaign);
}

export async function PUT(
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

    const body = await request.json();

    const { html_content, preview_html, status } = body;
    const updateData: {
        updated_at: string;
        html_content?: string | null;
        preview_html?: string | null;
        status?: string;
    } = {
        updated_at: new Date().toISOString()
    };

    if (html_content !== undefined) updateData.html_content = normalizeLegacyBranding(html_content);
    if (preview_html !== undefined) updateData.preview_html = normalizeLegacyBranding(preview_html);
    if (status !== undefined) updateData.status = status;

    const { error } = await supabaseAdmin
        .from('campaigns')
        .update(updateData)
        .eq('id', id)
        .eq('user_id', userId);

    if (error) {
        console.error('Error updating campaign (PUT):', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
}

export async function DELETE(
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

    const { data: campaign, error: fetchError } = await supabaseAdmin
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

    if (fetchError || !campaign) {
        return NextResponse.json({ error: 'Campaign not found or unauthorized' }, { status: 404 });
    }

    if (campaign.repo_name && campaign.users?.github_access_token) {
        try {
            const githubToken = await getGithubTokenForUse(campaign.users.github_access_token, async (encryptedToken) => {
                await supabaseAdmin
                    .from('users')
                    .update({ github_access_token: encryptedToken })
                    .eq('id', userId);
            });
            if (!githubToken) {
                throw new Error('Missing GitHub token');
            }
            const gh = new GithubClient(githubToken);
            const deleted = await gh.deleteRepo(campaign.users.github_username, campaign.repo_name);
            if (!deleted) {
                console.warn(`Could not delete Github repo: ${campaign.repo_name}`);
            }
        } catch (e) {
            console.warn(`Github repo deletion threw an error: ${e}`);
        }
    }

    const { error } = await supabaseAdmin
        .from('campaigns')
        .delete()
        .eq('id', id)
        .eq('user_id', userId);

    if (error) {
        console.error('Error deleting campaign (DELETE):', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
}
