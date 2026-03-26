import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { rejectInvalidOrigin } from '@/lib/request-security';
import { getSessionCookieName } from '@/lib/session';

export async function POST(request: NextRequest) {
    const invalidOriginResponse = rejectInvalidOrigin(request);
    if (invalidOriginResponse) {
        return invalidOriginResponse;
    }

    const cookieStore = await cookies();
    cookieStore.delete(getSessionCookieName());
    cookieStore.delete('user_id');

    return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL}/login`
    );
}
