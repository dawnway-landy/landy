import Image from 'next/image';

interface BrandMarkProps {
    size?: number;
    priority?: boolean;
    className?: string;
}

export default function BrandMark({
    size = 28,
    priority = false,
    className = '',
}: BrandMarkProps) {
    return (
        <span
            className={`relative inline-flex shrink-0 ${className}`.trim()}
            style={{ width: size, height: size }}
            aria-hidden="true"
        >
            <Image
                src="/images/Dawnway_Symbol.png"
                alt=""
                fill
                priority={priority}
                sizes={`${size}px`}
                className="object-contain"
            />
        </span>
    );
}
