import { createClient } from '@supabase/supabase-js';

// Admin 클라이언트는 Service Role Key를 사용하므로 서버 사이드에서만 사용해야 합니다.
export const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);
