import { Loader2 } from 'lucide-react';

export default function DashboardLoading() {
    return (
        <div className="max-w-6xl mx-auto px-4 py-8 animate-pulse">
            {/* Header skeleton */}
            <div className="mb-8">
                <div className="h-8 bg-gray-200 rounded-md w-64 mb-4"></div>
                <div className="h-5 bg-gray-100 rounded-md w-80"></div>
            </div>

            {/* Action button skeleton */}
            <div className="mb-8 flex items-center justify-between">
                <div className="h-12 bg-gray-200 rounded-lg w-48"></div>
                <div className="h-8 bg-green-50 rounded-full w-32"></div>
            </div>

            {/* List header skeleton */}
            <div className="mb-4 flex items-center gap-2">
                <div className="h-6 bg-gray-200 rounded-md w-32"></div>
                <div className="h-5 bg-gray-100 rounded-full w-8"></div>
            </div>

            {/* Grid skeleton */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                    <div key={i} className="bg-white border border-gray-100 rounded-xl p-6 shadow-sm h-36 flex flex-col justify-between">
                        <div>
                            <div className="flex justify-between items-start mb-4">
                                <div className="h-6 bg-gray-200 rounded-md w-3/4"></div>
                                <div className="h-5 bg-blue-50 rounded-full w-16"></div>
                            </div>
                            <div className="h-4 bg-gray-100 rounded-md w-1/2 mt-2"></div>
                        </div>
                        <div className="border-t border-gray-50 pt-4 mt-4">
                            <div className="h-4 bg-gray-100 rounded-md w-1/3"></div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="fixed inset-0 z-[-1] pointer-events-none flex items-center justify-center opacity-50 bg-white/50 backdrop-blur-sm">
                <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
            </div>
        </div>
    );
}
