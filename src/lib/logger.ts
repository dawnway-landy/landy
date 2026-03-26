import { supabaseAdmin } from '@/lib/supabase/admin';

type LogAction =
    | 'SIGNUP'
    | 'LOGIN'
    | 'LOGOUT'
    | 'CAMPAIGN_CREATE'
    | 'CAMPAIGN_DELETE'
    | 'CAMPAIGN_GENERATE'
    | 'CAMPAIGN_DEPLOY'
    | 'CAMPAIGN_SAVE'
    | 'PAYMENT_ATTEMPT'
    | 'PAYMENT_SUCCESS'
    | 'USER_DELETE'
    | 'ADMIN_TAKEDOWN'
    | 'ADMIN_BAN_USER'
    | 'ERROR';

interface LogOptions {
    userId?: string;
    campaignId?: string;
    description?: string;
    ip?: string;
    metadata?: Record<string, unknown>;
}

/**
 * activity_logs 테이블에 서비스 주요 행위를 기록합니다.
 * 에러가 발생해도 throw하지 않으므로, 로그 실패가 본 로직을 방해하지 않습니다.
 */
export async function log(action: LogAction, options: LogOptions = {}) {
    try {
        await supabaseAdmin.from('activity_logs').insert([{
            user_id: options.userId || null,
            action,
            description: options.description || null,
            ip_address: options.ip || null,
            metadata: options.metadata ? JSON.stringify(options.metadata) : null,
        }]);
    } catch (e) {
        // 로깅 실패는 조용히 무시 (본 서비스 흐름에 영향 없도록)
        console.error('[Logger] Failed to write activity log:', e);
    }
}
