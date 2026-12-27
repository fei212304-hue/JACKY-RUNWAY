import { describe, expect, it, vi } from "vitest";
import {
  GITHUB_API,
  GithubApiError,
  describeGithubError,
  fetchGithubBundle,
  parseGithubUsername,
} from "./github";

const user = { login: "octocat", name: "The Octocat", avatar_url: "https://avatars.example/o", html_url: "https://github.com/octocat", public_repos: 8 };
const repos = [{ id: 1, name: "hello", full_name: "octocat/hello" }];

function jsonResponse(body: unknown, init: { status?: number; headers?: Record<string, string> } = {}) {
  return new Response(JSON.stringify(body), {
    status: init.status ?? 200,
    headers: { "content-type": "application/json", ...(init.headers ?? {}) },
  });
}

describe("parseGithubUsername", () => {
  it.each([
    ["octocat", "octocat"],
    ["  @Octocat  ", "Octocat"],
    ["https://github.com/fei212304-hue", "fei212304-hue"],
    ["github.com/fei212304-hue/", "fei212304-hue"],
    ["https://www.github.com/fei212304-hue?tab=repositories", "fei212304-hue"],
    ["a", "a"],
    ["a-b-c", "a-b-c"],
  ])("accepts %s", (input, expected) => {
    expect(parseGithubUsername(input)).toBe(expected);
  });

  it.each(["", "   ", "@", "a_b", "-abc", "abc-", "ab--c", "a".repeat(40), "https://gitlab.com/abc", "abc def"])(
    "rejects %s",
    (input) => {
      expect(parseGithubUsername(input)).toBeNull();
    },
  );
});

describe("fetchGithubBundle", () => {
  it("requests the public profile and repositories with GitHub headers", async () => {
    const fakeFetch = vi.fn(async (input: RequestInfo | URL, _init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/repos?per_page=100&sort=pushed&direction=desc")) return jsonResponse(repos);
      return jsonResponse(user);
    });
    const bundle = await fetchGithubBundle("@Octocat", fakeFetch as unknown as typeof fetch);
    expect(bundle.user.login).toBe("octocat");
    expect(bundle.repos).toHaveLength(1);
    const urls = fakeFetch.mock.calls.map(([input]) => String(input)).sort();
    expect(urls).toEqual([
      `${GITHUB_API}/users/Octocat`,
      `${GITHUB_API}/users/Octocat/repos?per_page=100&sort=pushed&direction=desc`,
    ]);
    const options = fakeFetch.mock.calls[0][1] as RequestInit;
    expect((options.headers as Record<string, string>).Accept).toBe("application/vnd.github+json");
    expect((options.headers as Record<string, string>)["X-GitHub-Api-Version"]).toBe("2022-11-28");
  });

  it("does not call GitHub at all for an invalid username", async () => {
    const fakeFetch = vi.fn();
    await expect(fetchGithubBundle("not a handle", fakeFetch as unknown as typeof fetch)).rejects.toMatchObject({
      code: "INVALID_USERNAME",
    });
    expect(fakeFetch).not.toHaveBeenCalled();
  });

  it("maps 404 to a friendly NOT_FOUND error", async () => {
    const fakeFetch = vi.fn(async () => jsonResponse({ message: "Not Found" }, { status: 404 }));
    await expect(fetchGithubBundle("missing-user-xyz", fakeFetch as unknown as typeof fetch)).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });
  });

  it("recognises the unauthenticated rate limit", async () => {
    const fakeFetch = vi.fn(async () =>
      jsonResponse({ message: "API rate limit exceeded" }, { status: 403, headers: { "x-ratelimit-remaining": "0" } }),
    );
    try {
      await fetchGithubBundle("octocat", fakeFetch as unknown as typeof fetch);
      throw new Error("should have rejected");
    } catch (error) {
      expect(error).toBeInstanceOf(GithubApiError);
      expect((error as GithubApiError).code).toBe("RATE_LIMITED");
      expect((error as GithubApiError).message).toContain("匿名额度");
    }
  });

  it("distinguishes an ordinary 403 from a rate limit", async () => {
    const fakeFetch = vi.fn(async () =>
      jsonResponse({ message: "Forbidden" }, { status: 403, headers: { "x-ratelimit-remaining": "12" } }),
    );
    await expect(fetchGithubBundle("octocat", fakeFetch as unknown as typeof fetch)).rejects.toMatchObject({
      code: "BAD_RESPONSE",
      status: 403,
    });
  });

  it("converts network exceptions into NETWORK without leaking internals", async () => {
    const fakeFetch = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    await expect(fetchGithubBundle("octocat", fakeFetch as unknown as typeof fetch)).rejects.toMatchObject({
      code: "NETWORK",
    });
  });

  it("keeps AbortError detectable for deliberate cancellation", async () => {
    const controller = new AbortController();
    controller.abort();
    const fakeFetch = vi.fn(async () => {
      throw new DOMException("aborted", "AbortError");
    });
    await expect(
      fetchGithubBundle("octocat", fakeFetch as unknown as typeof fetch, controller.signal),
    ).rejects.toMatchObject({ name: "AbortError" });
    expect(describeGithubError(new DOMException("aborted", "AbortError"))).toBe("");
  });

  it("handles malformed JSON bodies", async () => {
    const fakeFetch = vi.fn(async () => new Response("not json", { status: 200 }));
    await expect(fetchGithubBundle("octocat", fakeFetch as unknown as typeof fetch)).rejects.toMatchObject({
      code: "BAD_RESPONSE",
    });
  });

  it("describes unknown errors with a generic fallback", () => {
    expect(describeGithubError(new Error("secret details"))).toBe("载入失败，请稍后重试。");
    expect(describeGithubError(new GithubApiError("NOT_FOUND", "没有找到"))).toBe("没有找到");
  });
});
