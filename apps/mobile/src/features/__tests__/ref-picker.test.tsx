import React from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RefPicker } from "../ref-picker";
import CreateResource from "../forms";

jest.mock("expo-router/react-navigation", () => ({ useIsFocused: () => true }));
jest.mock("lucide-react-native", () => ({
  ChevronDown: () => null,
  ChevronRight: () => null,
  GitBranch: () => null,
  Tag: () => null,
  RefreshCw: () => null,
}));
jest.mock("../../core/query/provider", () => ({
  useApp: () => mockApp,
  api: {
    branches: (...args: unknown[]) => mockBranches(...args),
    tags: (...args: unknown[]) => mockTags(...args),
  },
}));
jest.mock("../mutation-action", () => ({
  useGitLabMutation: () => ({
    run: mockRun,
    execute: mockExecute,
    busy: false,
  }),
}));
const mockExecute = jest.fn();
const mockValidationErrors: unknown[] = [];
const mockRun = jest.fn(async (work: () => Promise<void>) => {
  try {
    await work();
  } catch (error) {
    mockValidationErrors.push(error);
  }
});
const mockApp = {
  account: {} as object | null,
  namespace: "first",
  session: { generation: 1 },
  dark: false,
  obscured: false,
  online: true,
  foreground: true,
};
const mockBranches = jest.fn();
const mockTags = jest.fn();
const ref = (name: string) => ({
  name,
  commit: { id: "1234567890abcdef1234567890abcdef12345678" },
});
let client: QueryClient;
beforeEach(() => {
  jest.useFakeTimers();
  mockValidationErrors.length = 0;
  mockApp.account = {};
  mockApp.namespace = "first";
  mockApp.session.generation = 1;
  client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  mockBranches.mockReset().mockResolvedValue({ items: [ref("main")], next: 2 });
  mockTags.mockReset().mockResolvedValue({ items: [ref("release/v1")] });
});
afterEach(async () => {
  await cleanup();
  client.clear();
  await act(async () => {
    jest.runOnlyPendingTimers();
  });
  jest.useRealTimers();
});
function tree(onChange = jest.fn(), branchesOnly = true, projectId = 4) {
  return (
    <QueryClientProvider client={client}>
      <RefPicker
        projectId={projectId}
        value={{ name: "existing", kind: "branch", sha: "old" }}
        onChange={onChange}
        branchesOnly={branchesOnly}
        label="Source branch"
      />
    </QueryClientProvider>
  );
}
async function open() {
  await fireEvent.press(
    screen.getByRole("button", { name: "Source branch: branch existing" }),
  );
}

test("stays compact, cancels without changing selection, and selects an exact server search result", async () => {
  const changed = jest.fn();
  await render(tree(changed));
  expect(screen.queryByLabelText("Tìm branch trên GitLab")).toBeNull();
  expect(mockBranches).not.toHaveBeenCalled();
  await open();
  await screen.findByText("main");
  expect(screen.queryByText("Tags")).toBeNull();
  await fireEvent.press(screen.getByText("Hủy"));
  expect(changed).not.toHaveBeenCalled();
  await open();
  await screen.findByText("main");
  mockBranches.mockResolvedValue({ items: [ref("feature/tiếng-Việt")] });
  await fireEvent.changeText(
    screen.getByLabelText("Tìm branch trên GitLab"),
    " feature/tiếng ",
  );
  expect(screen.queryByText("main")).toBeNull();
  await screen.findByText("feature/tiếng-Việt");
  expect(mockBranches).toHaveBeenLastCalledWith(
    4,
    1,
    expect.any(AbortSignal),
    "feature/tiếng",
  );
  await fireEvent.press(screen.getByText("feature/tiếng-Việt"));
  expect(changed).toHaveBeenCalledWith({
    name: "feature/tiếng-Việt",
    kind: "branch",
    sha: ref("").commit.id,
  });
  expect(screen.queryByLabelText("Tìm branch trên GitLab")).toBeNull();
});

test("paginates matching results, resets page for searches and preserves tag selection", async () => {
  const changed = jest.fn();
  await render(tree(changed, false));
  await open();
  await screen.findByText("main");
  mockBranches.mockResolvedValueOnce({ items: [ref("second")] });
  await fireEvent.press(screen.getByText("Trang refs tiếp"));
  await screen.findByText("second");
  expect(mockBranches).toHaveBeenLastCalledWith(
    4,
    2,
    expect.any(AbortSignal),
    "",
  );
  await fireEvent.changeText(
    screen.getByLabelText("Tìm branch trên GitLab"),
    "^release",
  );
  await waitFor(() =>
    expect(mockBranches).toHaveBeenLastCalledWith(
      4,
      1,
      expect.any(AbortSignal),
      "^release",
    ),
  );
  await screen.findByText("main");
  mockBranches.mockResolvedValueOnce({ items: [ref("release/second")] });
  await fireEvent.press(screen.getByText("Trang refs tiếp"));
  await screen.findByText("release/second");
  expect(mockBranches).toHaveBeenLastCalledWith(
    4,
    2,
    expect.any(AbortSignal),
    "^release",
  );
  await fireEvent.press(screen.getByText("Tags"));
  await screen.findByText("release/v1");
  expect(mockTags).toHaveBeenLastCalledWith(
    4,
    1,
    expect.any(AbortSignal),
    "^release",
  );
  await fireEvent.press(screen.getByText("release/v1"));
  expect(changed).toHaveBeenCalledWith({
    name: "release/v1",
    kind: "tag",
    sha: ref("").commit.id,
  });
});

test("ignores delayed prior searches and closes the chooser on account/project/logout changes", async () => {
  let resolveOld!: (value: unknown) => void;
  mockBranches.mockImplementation((_project, _page, _signal, search) =>
    search === "old"
      ? new Promise((resolve) => {
          resolveOld = resolve;
        })
      : Promise.resolve({ items: [ref(search || "main")] }),
  );
  const changed = jest.fn();
  const view = await render(tree(changed));
  await open();
  await screen.findByText("main");
  await fireEvent.changeText(
    screen.getByLabelText("Tìm branch trên GitLab"),
    "old",
  );
  await waitFor(() => expect(resolveOld).toBeDefined());
  await fireEvent.changeText(
    screen.getByLabelText("Tìm branch trên GitLab"),
    "new",
  );
  await screen.findByText("new");
  await act(async () => resolveOld({ items: [ref("stale")] }));
  expect(screen.queryByText("stale")).toBeNull();
  mockApp.namespace = "second";
  mockApp.session.generation++;
  await view.rerender(tree(changed));
  expect(screen.queryByLabelText("Tìm branch trên GitLab")).toBeNull();
  await open();
  await screen.findByText("main");
  await view.rerender(tree(changed, true, 9));
  expect(screen.queryByLabelText("Tìm branch trên GitLab")).toBeNull();
  await open();
  await screen.findByText("main");
  mockApp.account = null;
  mockApp.session.generation++;
  await view.rerender(tree(changed, true, 9));
  expect(screen.queryByLabelText("Tìm branch trên GitLab")).toBeNull();
  expect(changed).not.toHaveBeenCalled();
});

test("shows empty/error feedback and retry repeats the failed read", async () => {
  mockBranches.mockRejectedValueOnce(new Error("Read failed"));
  await render(tree());
  await open();
  await screen.findByText("Thử lại");
  mockBranches.mockResolvedValueOnce({ items: [] });
  await fireEvent.press(screen.getByText("Thử lại"));
  await screen.findByText("Không tìm thấy ref.");
  expect(mockBranches).toHaveBeenCalledTimes(2);
});

test.each(["account", "project", "logout"])(
  "discards a pending result after %s changes",
  async (change) => {
    let resolvePending!: (value: unknown) => void;
    mockBranches.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolvePending = resolve;
        }),
    );
    const changed = jest.fn();
    const view = await render(tree(changed));
    await open();
    await waitFor(() => expect(resolvePending).toBeDefined());
    const signal = mockBranches.mock.calls[0][2] as AbortSignal;
    if (change === "account") mockApp.namespace = "second";
    if (change === "logout") mockApp.account = null;
    if (change !== "project") mockApp.session.generation++;
    await view.rerender(tree(changed, true, change === "project" ? 9 : 4));
    expect(signal.aborted).toBe(true);
    await act(async () =>
      resolvePending({ items: [ref("private-old-result")] }),
    );
    expect(screen.queryByText("private-old-result")).toBeNull();
    expect(changed).not.toHaveBeenCalled();
    if (change !== "logout") {
      await open();
      await screen.findByText("main");
      expect(screen.queryByText("private-old-result")).toBeNull();
    }
  },
);

test("MR source and target stay independent, cancel preserves both, and title/equal-branch validation remains enforced", async () => {
  mockBranches.mockResolvedValue({
    items: [ref("feature/source"), ref("main")],
  });
  await render(
    <QueryClientProvider client={client}>
      <CreateResource projectId={4} resource="merge-requests" />
    </QueryClientProvider>,
  );
  const choose = async (field: string, current: string, name: string) => {
    await fireEvent.press(
      screen.getByRole("button", { name: `${field}: ${current}` }),
    );
    expect(screen.queryByText("Tags")).toBeNull();
    await fireEvent.press(
      await screen.findByRole("button", {
        name: `${name}, ${ref("").commit.id.slice(0, 10)}`,
      }),
    );
  };
  await choose("Source branch", "Chưa chọn", "feature/source");
  expect(
    screen.getByRole("button", { name: "Target branch: Chưa chọn" }),
  ).toBeTruthy();
  await choose("Target branch", "Chưa chọn", "main");
  for (const [field, name] of [
    ["Source branch", "feature/source"],
    ["Target branch", "main"],
  ]) {
    await fireEvent.press(
      screen.getByRole("button", { name: `${field}: branch ${name}` }),
    );
    await fireEvent.changeText(
      screen.getByLabelText("Tìm branch trên GitLab"),
      "discarded search",
    );
    await fireEvent.press(screen.getByText("Hủy"));
    expect(
      screen.getByRole("button", {
        name: "Source branch: branch feature/source",
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Target branch: branch main" }),
    ).toBeTruthy();
  }
  await fireEvent.press(screen.getByText("Xem và xác nhận"));
  await waitFor(() => expect(mockValidationErrors).toHaveLength(1));
  expect(mockValidationErrors[0]).toEqual(
    expect.objectContaining({
      message: "Chọn hai branch khác nhau và nhập tiêu đề MR.",
    }),
  );
  expect(mockExecute).not.toHaveBeenCalled();
  await fireEvent.changeText(
    screen.getByLabelText("Tiêu đề / mô tả ngắn"),
    "A useful MR",
  );
  await choose("Target branch", "branch main", "feature/source");
  await fireEvent.press(screen.getByText("Xem và xác nhận"));
  await waitFor(() => expect(mockValidationErrors).toHaveLength(2));
  expect(mockExecute).not.toHaveBeenCalled();
  await choose("Target branch", "branch feature/source", "main");
  await fireEvent.press(screen.getByText("Xem và xác nhận"));
  await waitFor(() => expect(mockExecute).toHaveBeenCalledTimes(1));
  expect(mockExecute).toHaveBeenCalledWith(
    "Tạo MR",
    "feature/source → main\nA useful MR",
    { action: "mr-create", ref: "feature/source", sha: ref("").commit.id },
    expect.any(Function),
    expect.any(Object),
  );
});
