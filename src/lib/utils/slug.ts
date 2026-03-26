import slugify from 'slugify';
import { v4 as uuidv4 } from 'uuid';

export function generateSlug(name: string): string {
    const baseSlug = slugify(name, { lower: true, strict: true, locale: 'ko' });
    // 이름만으로는 중복 가능성이 있으므로 UUID 일부를 추가하여 고유성 보장
    return `${baseSlug}-${uuidv4().slice(0, 8)}`;
}
