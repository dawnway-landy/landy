'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Trash2, ExternalLink } from 'lucide-react';
import { Campaign } from '@/types/database';

interface CampaignCardProps {
    campaign: Campaign;
}

export default function CampaignCard({ campaign }: CampaignCardProps) {
    const statusColors = {
        draft: 'bg-gray-100 text-gray-800',
        preview: 'bg-blue-100 text-blue-800',
        paid: 'bg-yellow-100 text-yellow-800',
        published: 'bg-green-100 text-green-800',
    };

    const statusLabels = {
        draft: '작성 중',
        preview: '생성 완료',
        paid: '결제 완료',
        published: '배포 완료',
    };

    const router = useRouter();
    const [isDeleting, setIsDeleting] = useState(false);

    const handleDelete = async (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();

        if (!confirm('정말로 이 프로젝트를 삭제하시겠습니까?\n배포된 사이트(GitHub 저장소)가 있다면 함께 영구적으로 삭제되며, 복구할 수 없습니다.')) return;

        setIsDeleting(true);
        try {
            const res = await fetch(`/api/campaign/${campaign.id}`, {
                method: 'DELETE',
            });
            if (!res.ok) throw new Error('Failed to delete campaign');

            router.refresh();
        } catch (error) {
            console.error('Delete error:', error);
            alert('프로젝트 삭제 중 오류가 발생했습니다.');
            setIsDeleting(false);
        }
    };

    return (
        <Link
            href={`/campaign/${campaign.id}`}
            className="group block"
        >
            <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-all duration-200 hover:border-blue-500">
                <div className="flex items-start gap-3 mb-4">
                    <div className="min-w-0 flex-1">
                        <h3 className="text-lg font-bold text-gray-900 transition-colors break-words leading-snug">
                            {campaign.name}
                        </h3>
                        <p className="text-sm text-gray-500 mt-1 truncate">
                            {campaign.published_url ? campaign.published_url.replace(/^https?:\/\//, '') : campaign.slug}
                        </p>
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                        <span className={`inline-flex items-center whitespace-nowrap px-2.5 py-1 rounded-full text-xs font-medium ${statusColors[campaign.status]}`}>
                            {statusLabels[campaign.status]}
                        </span>
                        <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                            {campaign.status === 'published' && campaign.published_url && (
                                <button
                                    onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        window.open(campaign.published_url as string, '_blank');
                                    }}
                                    className="p-1.5 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors"
                                    title="배포 사이트 열기"
                                >
                                    <ExternalLink size={16} />
                                </button>
                            )}
                            <button
                                onClick={handleDelete}
                                disabled={isDeleting}
                                className="p-1.5 text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors disabled:opacity-50"
                                title="프로젝트 삭제"
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    </div>
                </div>

                <div className="mt-4 pt-4 border-t border-gray-100 flex justify-between items-center gap-3 text-sm">
                    <span className="text-gray-500">
                        {new Date(campaign.created_at).toLocaleDateString()}
                    </span>
                    <span className="text-blue-600 font-medium shrink-0 opacity-0 transition-opacity group-hover:opacity-100">
                        관리하기&rarr;
                    </span>
                </div>
            </div>
        </Link>
    );
}
