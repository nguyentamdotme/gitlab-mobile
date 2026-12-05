import { GitLabApi } from "../gitlab-api";
import { GitLabClient } from "../../core/gitlab/client";
import { SessionManager } from "../../core/auth/session-manager";
import {
  credential,
  MemoryStore,
  response,
} from "../../core/__tests__/helpers";

test.each(["branches", "tags"] as const)(
  "%s forwards server search, matching pagination and exact refs while retaining old callers",
  async (kind) => {
    const session = new SessionManager(new MemoryStore(), async () =>
      credential(),
    );
    await session.connect(credential());
    const item = {
      name: "feature/tiếng-Việt",
      commit: { id: "1234567890abcdef1234567890abcdef12345678" },
    };
    const fetcher = jest
      .fn()
      .mockImplementation(async () =>
        response([item], 200, { "x-next-page": "3" }),
      );
    const api = new GitLabApi(new GitLabClient(session, fetcher));
    const controller = new AbortController();
    const result = await api[kind](4, 2, controller.signal, "^feature/tiếng");
    const url = new URL(fetcher.mock.calls[0][0]);
    expect(url.pathname).toBe(`/team/api/v4/projects/4/repository/${kind}`);
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.searchParams.get("search")).toBe("^feature/tiếng");
    expect(result.next).toBe(3);
    expect(result.items[0]).toMatchObject(item);
    await api[kind](4, 1, controller.signal);
    expect(new URL(fetcher.mock.calls[1][0]).searchParams.has("search")).toBe(
      false,
    );
  },
);
