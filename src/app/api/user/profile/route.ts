import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { rejectInvalidOrigin } from '@/lib/request-security';
import { getSessionUserId } from '@/lib/session';

export async function GET() {
    const userId = await getSessionUserId();

    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: user, error } = await supabaseAdmin
        .from('users')
        .select('company_name, representative, contact, company_email, address, free_generation_used, beta_project_created, is_beta_approved, github_access_token')
        .eq('id', userId)
        .single();

    if (error) {
        console.error('Fetch profile error:', error);
        return NextResponse.json({ error: 'Failed to fetch profile' }, { status: 500 });
    }

    // 클라이언트 노출 방지를 위해 액세스 토큰 필드를 boolean으로만 내려줌
    const github_connected = !!user.github_access_token;
    delete user.github_access_token;

    return NextResponse.json({ profile: user, github_connected });
}

export async function PUT(request: NextRequest) {
    const invalidOriginResponse = rejectInvalidOrigin(request);
    if (invalidOriginResponse) {
        return invalidOriginResponse;
    }

    const userId = await getSessionUserId();

    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();

    const { company_name, representative, contact, company_email, address } = body;

    const { error } = await supabaseAdmin
        .from('users')
        .update({
            company_name,
            representative,
            contact,
            company_email,
            address,
            updated_at: new Date().toISOString()
        })
        .eq('id', userId);

    if (error) {
        console.error('Update profile error:', error);
        return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
}
