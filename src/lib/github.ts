
interface GithubUser {
    login: string;
    id: number;
}

interface GithubRepo {
    name: string;
    html_url: string;
}

export class GithubClient {
    private token: string;
    private baseUrl = 'https://api.github.com';

    constructor(token: string) {
        this.token = token;
    }

    private async request(endpoint: string, options: RequestInit = {}) {
        const url = `${this.baseUrl}${endpoint}`;
        const headers = {
            'Authorization': `token ${this.token}`,
            'Accept': 'application/vnd.github.v3+json',
            'Content-Type': 'application/json',
            ...options.headers,
        };

        const response = await fetch(url, { ...options, headers });

        // 401 Unauthorized 발생 시 즉각 에러 던져서 재인증 유도
        if (response.status === 401) {
            throw new Error('TOKEN_EXPIRED');
        }

        // 2xx 성공 코드가 아니면 기본 에러 처리는 호출처에서 담당 (예: 422 404 등)
        return response;
    }

    async checkRepoExists(owner: string, repo: string): Promise<boolean> {
        const res = await this.request(`/repos/${owner}/${repo}`);
        if (res.status === 404) return false;
        if (res.ok) return true;
        return false;
    }

    async getUser(): Promise<GithubUser> {
        const res = await this.request('/user');
        if (!res.ok) throw new Error('Failed to fetch user');
        return res.json();
    }

    async createRepo(name: string, description?: string): Promise<GithubRepo> {
        const res = await this.request('/user/repos', {
            method: 'POST',
            body: JSON.stringify({
                name,
                description,
                auto_init: true, // README 생성
                private: false,  // Pages는 무료 계정에서 Public만 가능
            }),
        });

        if (res.status === 422) {
            // 이미 존재하는 경우, 해당 리포지토리 정보를 가져옴
            const user = await this.getUser();
            const existing = await this.request(`/repos/${user.login}/${name}`);
            if (existing.ok) return existing.json();
        }

        // 권한 부족 (Scope 누락) 또는 GitHub App 사용 시 발생
        if (res.status === 403 || res.status === 404) {
            throw new Error('권한이 부족합니다. (403 Forbidden)\n1. GitHub 로그아웃 후 다시 로그인하여 "Repo" 권한을 승인했는지 확인하세요.\n2. GitHub 설정에서 "OAuth App"을 사용 중인지 확인하세요. (GitHub App은 지원되지 않음)');
        }

        if (!res.ok) throw new Error(`Repo creation failed: ${res.statusText}`);
        return res.json();
    }

    async uploadFile(owner: string, repo: string, path: string, content: string | Buffer, message: string) {
        // 1. 기존 파일의 SHA 가져오기 (파일 덮어쓰기 위해)
        let sha: string | undefined;
        try {
            const existing = await this.request(`/repos/${owner}/${repo}/contents/${path}`);
            if (existing.ok) {
                const data = await existing.json();
                sha = data.sha;
            }
        } catch { /* ignore 404 */ }

        // 2. 파일 업로드 (Base64 인코딩)
        let contentBase64: string;
        if (Buffer.isBuffer(content)) {
            contentBase64 = content.toString('base64');
        } else {
            contentBase64 = Buffer.from(content, 'utf8').toString('base64');
        }

        const res = await this.request(`/repos/${owner}/${repo}/contents/${path}`, {
            method: 'PUT',
            body: JSON.stringify({
                message,
                content: contentBase64,
                sha, // 기존 파일이 있으면 업데이트, 없으면 생성
            }),
        });

        if (!res.ok) {
            const err = await res.json();
            throw new Error(`Failed to upload file: ${err.message}`);
        }
        return res.json();
    }

    async getFileContent(owner: string, repo: string, path: string): Promise<string | null> {
        try {
            const res = await this.request(`/repos/${owner}/${repo}/contents/${path}`);
            if (!res.ok) return null;
            const data = await res.json();
            if (data.content) {
                return Buffer.from(data.content, 'base64').toString('utf8');
            }
            return null;
        } catch {
            return null;
        }
    }

    async enablePages(owner: string, repo: string) {
        const res = await this.request(`/repos/${owner}/${repo}/pages`, {
            method: 'POST',
            body: JSON.stringify({
                source: {
                    branch: 'main',
                    path: '/',
                },
            }),
        });

        // 이미 활성화되어 있으면 409 Conflict 발생 가능 (무시)
        if (res.status === 409) return;

        if (!res.ok && res.status !== 201) {
            // 브랜치가 아직 준비 안됐을 수 있음 (방금 만들어서)
            // 잠시 대기 후 재시도 로직은 호출처에서 처리하거나 여기서 간단히 에러 무시
            console.warn('Pages enable failed (might be ready later):', res.statusText);
        }
    }

    async deleteRepo(owner: string, repo: string): Promise<boolean> {
        try {
            const res = await this.request(`/repos/${owner}/${repo}`, {
                method: 'DELETE',
            });
            return res.ok || res.status === 204;
        } catch (error) {
            console.warn(`Failed to delete repo ${owner}/${repo}:`, error);
            return false;
        }
    }
}
