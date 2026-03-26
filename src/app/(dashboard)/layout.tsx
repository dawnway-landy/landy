import { redirect } from 'next/navigation';

import DashboardHeader from '@/components/layout/DashboardHeader';
import { getSessionUserId } from '@/lib/session';
import { getUserConsentRecord, hasCurrentRequiredConsent } from '@/lib/user-consent';

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const userId = await getSessionUserId();

    if (userId) {
        const consent = await getUserConsentRecord(userId);
        if (!hasCurrentRequiredConsent(consent)) {
            redirect('/consent');
        }
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <DashboardHeader />
            <main>
                {children}
            </main>
        </div>
    );
}
