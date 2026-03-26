import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { rejectInvalidOrigin } from '@/lib/request-security';
import { getSessionCookieName, getSessionUserId } from '@/lib/session';

export async function DELETE(request: NextRequest) {
    try {
        const invalidOriginResponse = rejectInvalidOrigin(request);
        if (invalidOriginResponse) {
            return invalidOriginResponse;
        }

        const cookieStore = await cookies();
        const userId = await getSessionUserId();

        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // DB에서 사용자 삭제 (연관된 캠페인은 외래키 CASCADE 정책으로 인해 함께 삭제되거나 함께 지워야 함)
        // 만약 CASCADE가 안 되어 있다면:
        // await supabaseAdmin.from('campaigns').delete().eq('user_id', userId);

        await supabaseAdmin.from('campaigns').delete().eq('user_id', userId); // 안전하게 먼저 삭제
        const { error } = await supabaseAdmin.from('users').delete().eq('id', userId);

        if (error) {
            console.error('Failed to delete user:', error);
            return NextResponse.json({ error: 'Failed to delete user' }, { status: 500 });
        }

        // 쿠키 삭제 (로그아웃 효과)
        cookieStore.delete(getSessionCookieName());
        cookieStore.delete('user_id');

        return NextResponse.json({ success: true });
    } catch (e: unknown) {
        console.error('Delete user error:', e);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
