'use client';

import { useState } from 'react';
import Image from 'next/image';

interface ImageModalProps {
    src: string;
    alt: string;
}

export default function ImageModal({ src, alt }: ImageModalProps) {
    const [open, setOpen] = useState(false);

    return (
        <>
            {/* 썸네일 (클릭 가능) */}
            <div
                onClick={() => setOpen(true)}
                className="rounded-lg overflow-hidden border border-gray-200 shadow-sm cursor-pointer hover:shadow-md transition-shadow group"
            >
                <Image
                    src={src}
                    alt={alt}
                    width={400}
                    height={300}
                    className="w-full h-auto group-hover:scale-[1.02] transition-transform duration-200"
                />
                <div className="text-center py-1.5 bg-gray-50 text-xs text-gray-400">
                    클릭하면 크게 볼 수 있어요
                </div>
            </div>

            {/* 모달 */}
            {open && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
                    onClick={() => setOpen(false)}
                >
                    <div
                        className="relative max-w-4xl w-full animate-in fade-in zoom-in duration-200"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            onClick={() => setOpen(false)}
                            className="absolute -top-10 right-0 text-white/80 hover:text-white text-sm font-medium flex items-center gap-1"
                        >
                            닫기 ✕
                        </button>
                        <Image
                            src={src}
                            alt={alt}
                            width={1200}
                            height={900}
                            className="w-full h-auto rounded-xl shadow-2xl"
                        />
                    </div>
                </div>
            )}
        </>
    );
}
