export const MVP_BETA_FREE_MODE = process.env.NEXT_PUBLIC_BETA_FREE_MODE !== 'false';
export const MAX_PROJECTS_PER_USER = 1;
export const MAX_REGENERATIONS_PER_PROJECT = 3;

export const ONE_PROJECT_BETA_MESSAGE =
    '베타 테스트 기간에는 계정당 프로젝트를 1개만 생성할 수 있습니다. 기존 프로젝트를 삭제해도 새 프로젝트를 다시 만들 수 없습니다.';
export const REGENERATE_LIMIT_MESSAGE =
    `이 프로젝트의 다시 생성하기는 최대 ${MAX_REGENERATIONS_PER_PROJECT}번까지만 사용할 수 있습니다.`;
export const BETA_FREE_MODE_MESSAGE =
    '현재 베타 기간 중에는 AI 생성과 배포를 무료로 이용할 수 있습니다.';
export const BETA_APPROVAL_REQUIRED_MESSAGE =
    '현재 베타 테스트는 승인된 계정만 프로젝트를 생성할 수 있습니다. 관리자 승인 후 다시 시도해 주세요.';

export function canGenerateCampaign(options: {
    freeGenerationUsed: boolean;
    campaignStatus: string;
}): boolean {
    if (MVP_BETA_FREE_MODE) return true;

    return !options.freeGenerationUsed || options.campaignStatus === 'paid' || options.campaignStatus === 'published';
}

export function canOpenBuilder(campaignStatus: string): boolean {
    if (MVP_BETA_FREE_MODE) {
        return campaignStatus === 'preview' || campaignStatus === 'paid' || campaignStatus === 'published';
    }

    return campaignStatus === 'paid' || campaignStatus === 'published';
}

export function canDeployCampaign(campaignStatus: string): boolean {
    if (MVP_BETA_FREE_MODE) {
        return campaignStatus === 'preview' || campaignStatus === 'paid' || campaignStatus === 'published';
    }

    return campaignStatus === 'paid' || campaignStatus === 'published';
}

export function canCreateProject(hasCreatedProject: boolean): boolean {
    return !hasCreatedProject;
}

export function canRegenerateProject(regenerationCount: number): boolean {
    return regenerationCount < MAX_REGENERATIONS_PER_PROJECT;
}
