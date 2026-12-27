/**
 * Public, unauthenticated GitHub REST access for the Maker Studio panel.
 * Only two endpoints are used: a public profile and its public repositories.
 * Everything happens in the visitor's browser — Open Runway has no backend.
 */

export interface GithubUser {
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
  public_repos: number;
}

export interface GithubRepo {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  created_at: string;
  pushed_at: string;
  updated_at: string;
  default_branch: string;
  fork: boolean;
  archived?: boolean;
  size: number;
  owner: { login: string; avatar_url: string };
}

export interface GithubBundle {
  user: GithubUser;
  repos: GithubRepo[];
}

export type GithubErrorCode =
  | "INVALID_USERNAME"
  | "NOT_FOUND"
  | "RATE_LIMITED"
  | "NETWORK"
  | "BAD_RESPONSE";

export class GithubApiError extends Error {
  readonly code: GithubErrorCode;
  readonly status?: number;

  constructor(code: GithubErrorCode, message: string, status?: number) {
    super(message);
    this.name = "GithubApiError";
    this.code = code;
    this.status = status;
  }
}

export const GITHUB_API = "https://api.github.com";
export const DEMO_USERNAME = "fei212304-hue";
export const MAX_LIVE_LOOKS = 10;

/**
 * Accepts a bare handle, "@handle", a profile URL, or a profile URL with a
 * trailing slash / query. Returns the canonical handle or null when invalid.
 */
export function parseGithubUsername(raw: string): string | null {
  let value = raw.trim();
  if (!value) return null;
  value = value.replace(/^@/, "");

  const fromUrl = value.match(
    /^(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?)(?:[/?#].*)?$/i,
  );
  if (fromUrl) value = fromUrl[1];

  if (value.length > 39) return null;
  // GitHub: alphanumeric or single hyphens, never starting/ending with a hyphen.
  if (!/^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/.test(value)) return null;
  return value;
}

async function requestJson<T>(
  url: string,
  fetchImpl: typeof fetch,
  signal?: AbortSignal,
): Promise<T> {
  let response: Response;
  try {
    response = await fetchImpl(url, {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new GithubApiError(
      "NETWORK",
      "连接 GitHub 失败。请检查网络后再试；内置快照仍可离线浏览。",
    );
  }

  if (!response.ok) {
    const remaining = response.headers.get("x-ratelimit-remaining");
    if (response.status === 404) {
      throw new GithubApiError("NOT_FOUND", "没有找到这个 GitHub 用户，请检查用户名拼写。", 404);
    }
    if (response.status === 429 || (response.status === 403 && remaining === "0")) {
      throw new GithubApiError(
        "RATE_LIMITED",
        "GitHub 公共接口的匿名额度暂时用完了。稍后再试，或继续浏览内置快照。",
        429,
      );
    }
    if (response.status === 403) {
      throw new GithubApiError(
        "BAD_RESPONSE",
        "GitHub 暂时拒绝了这次请求（可能触发了访问频率限制），请稍后重试。",
        403,
      );
    }
    throw new GithubApiError(
      "BAD_RESPONSE",
      `GitHub 返回了异常状态（HTTP ${response.status}），请稍后重试。`,
      response.status,
    );
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new GithubApiError("BAD_RESPONSE", "GitHub 返回了无法解析的内容，请稍后重试。");
  }
}

/**
 * Fetch a public GitHub profile and up to 100 of its public repositories.
 * The caller receives raw data; mapping to Looks happens in looks.ts.
 */
export async function fetchGithubBundle(
  rawUsername: string,
  fetchImpl: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<GithubBundle> {
  const username = parseGithubUsername(rawUsername);
  if (!username) {
    throw new GithubApiError(
      "INVALID_USERNAME",
      "用户名格式不对。请输入 GitHub 用户名，例如 fei212304-hue 或 github.com/用户名。",
    );
  }

  const encoded = encodeURIComponent(username);
  const [user, repos] = await Promise.all([
    requestJson<GithubUser>(`${GITHUB_API}/users/${encoded}`, fetchImpl, signal),
    requestJson<GithubRepo[]>(
      `${GITHUB_API}/users/${encoded}/repos?per_page=100&sort=pushed&direction=desc`,
      fetchImpl,
      signal,
    ),
  ]);

  if (!user || typeof user.login !== "string" || !Array.isArray(repos)) {
    throw new GithubApiError("BAD_RESPONSE", "GitHub 返回的数据结构不符合预期。");
  }
  return { user, repos };
}

export function describeGithubError(error: unknown): string {
  if (error instanceof GithubApiError) return error.message;
  if (error instanceof DOMException && error.name === "AbortError") return "";
  return "载入失败，请稍后重试。";
}
