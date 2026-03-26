import { NextRequest, NextResponse } from 'next/server';

import { rejectInvalidOrigin } from '@/lib/request-security';
import { getSessionUserId } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif']);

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

        const formData = await request.formData();
        const file = formData.get('file') as File | null;

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        }

        if (file.size > MAX_SIZE_BYTES) {
            return NextResponse.json({ error: 'File size exceeds 5MB limit' }, { status: 400 });
        }

        const ext = file.name.split('.').pop()?.toLowerCase() || '';
        if (!ALLOWED_MIME_TYPES.has(file.type) || !ALLOWED_EXTENSIONS.has(ext)) {
            return NextResponse.json({ error: 'Unsupported file type' }, { status: 400 });
        }

        const uniqueFilename = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${ext}`;
        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);

        const { error } = await supabaseAdmin
            .storage
            .from('campaign-assets')
            .upload(uniqueFilename, buffer, {
                contentType: file.type,
                upsert: false,
            });

        if (error) {
            console.error('Storage upload error:', error);
            if (error.message.includes('Bucket not found')) {
                return NextResponse.json({
                    error: 'Storage bucket "campaign-assets" not found. Please create it in Supabase dashboard.',
                }, { status: 500 });
            }
            throw error;
        }

        const {
            data: { publicUrl },
        } = supabaseAdmin
            .storage
            .from('campaign-assets')
            .getPublicUrl(uniqueFilename);

        return NextResponse.json({ success: true, url: publicUrl });
    } catch (error: unknown) {
        console.error('Upload error:', error);
        return NextResponse.json({ error: error instanceof Error ? error.message : 'Upload failed' }, { status: 500 });
    }
}
