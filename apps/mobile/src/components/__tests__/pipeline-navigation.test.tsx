import React from "react";
import { Text } from "react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useLocalSearchParams, usePathname } from "expo-router";
import {
  act,
  fireEvent,
  renderRouter,
  screen,
  waitFor,
} from "expo-router/testing-library";
import ResourceList from "../../app/projects/[projectId]/[resource]/index";
import { PipelineDetail, JobDetail } from "../../features/pipelines/ci-detail";
import { pipelineSchema } from "../../core/gitlab/types";

jest.mock("lucide-react-native", () => ({
  ChevronRight: () => null,
  RefreshCw: () => null,
  Workflow: () => null,
  CircleDot: () => null,
  GitPullRequest: () => null,
  Server: () => null,
  CalendarClock: () => null,
  Package: () => null,
  Play: () => null,
  Plus: () => null,
  Search: () => null,
}));
jest.mock("../../core/query/provider", () => ({
  useApp: () => ({
    account: { username: "test-user", instance: "https://gitlab.example" },
    namespace: "test-account",
    obscured: false,
    online: true,
    foreground: true,
    dark: false,
  }),
  api: {
    list: (...args: unknown[]) => mockList(...args),
    detail: (...args: unknown[]) => mockDetail(...args),
    client: { json: (...args: unknown[]) => mockJson(...args) },
  },
}));
jest.mock("../../features/mutation-action", () => ({
  useGitLabMutation: () => mockMutation,
}));
jest.mock("../../features/jobs/transfers", () => ({
  transfersVerified: () => mockTransfersVerified,
  readTrace: (...args: unknown[]) => mockReadTrace(...args),
}));

const mockList = jest.fn();
const mockDetail = jest.fn();
const mockJson = jest.fn();
const mockReadTrace = jest.fn();
let mockTransfersVerified = false;
const mockMutation = {
  busy: false,
  error: null as Error | null,
  run: jest.fn(),
  execute: jest.fn(),
};
const pipeline = pipelineSchema.parse({
  id: 47,
  iid: 12,
  status: "failed",
  ref: "main",
  sha: "abc123",
});
const job = {
  id: 91,
  name: "unit tests",
  status: "failed",
  stage: "test",
  ref: "main",
  failure_reason: "script_failure",
};
let queryClient: QueryClient;

function Layout() {
  return (
    <QueryClientProvider client={queryClient}>
      <Stack screenOptions={{ animation: "none" }} />
    </QueryClientProvider>
  );
}
function Destination() {
  const params = useLocalSearchParams<{
    projectId: string;
    resource: string;
    id: string;
  }>();
  const props = { projectId: Number(params.projectId), id: Number(params.id) };
  const pathname = usePathname();
  return (
    <>
      <Text testID="destination-path">{pathname}</Text>
      {params.resource === "pipelines" ? (
        <PipelineDetail {...props} />
      ) : params.resource === "jobs" ? (
        <JobDetail {...props} />
      ) : (
        <Text>{`${params.resource} detail ${params.id}`}</Text>
      )}
    </>
  );
}
async function openPath(path: string) {
  await renderRouter(
    {
      _layout: Layout,
      "projects/[projectId]/[resource]/index": ResourceList,
      "projects/[projectId]/[resource]/[id]": Destination,
    },
    { initialUrl: path },
  );
}
function readError(message: string) {
  return Object.assign(new Error(message), { name: "GitLabError" });
}
beforeEach(() => {
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  mockTransfersVerified = false;
  mockMutation.error = null;
  mockList
    .mockReset()
    .mockImplementation(async (path: string) => ({
      items: path.endsWith("/jobs") ? [job] : [],
    }));
  mockDetail
    .mockReset()
    .mockImplementation(async (_project, resource) =>
      resource === "jobs" ? job : pipeline,
    );
  mockJson.mockReset().mockResolvedValue({});
  mockReadTrace.mockReset().mockResolvedValue("log loaded");
});
afterEach(() => queryClient.clear());

test.each([
  ["issues", 12],
  ["merge-requests", 12],
  ["pipelines", 47],
  ["jobs", 47],
  ["environments", 47],
  ["schedules", 47],
  ["deployments", 47],
])(
  "%s rows use the correct ID when ID differs from IID",
  async (resource, expected) => {
    mockList.mockResolvedValue({
      items: [
        {
          ...pipeline,
          title: "Selected row",
          name: "Selected row",
          description: "Selected row",
        },
      ],
    });
    await openPath(`/projects/5/${resource}`);
    const title =
      resource === "pipelines" ? /Pipeline #\d+ · main/ : "Selected row";
    await fireEvent.press(await screen.findByText(title));
    expect(screen.getByTestId("destination-path").props.children).toBe(
      `/projects/5/${resource}/${expected}`,
    );
  },
);

test("pipeline row loads its global ID's jobs and opens the selected job", async () => {
  mockList.mockImplementation(async (path: string) => ({
    items:
      path === "/projects/5/pipelines"
        ? [pipeline]
        : path === "/projects/5/pipelines/47/jobs"
          ? [job]
          : [],
  }));
  await openPath("/projects/5/pipelines");
  await fireEvent.press(await screen.findByText(/Pipeline #\d+ · main/));
  await fireEvent.press(await screen.findByText("unit tests"));
  expect(screen.getByTestId("destination-path").props.children).toBe(
    "/projects/5/jobs/91",
  );
  expect(mockDetail).toHaveBeenCalledWith(
    5,
    "pipelines",
    47,
    expect.any(AbortSignal),
  );
  expect(mockList).toHaveBeenCalledWith(
    "/projects/5/pipelines/47/jobs",
    expect.anything(),
    { page: 1, include_retried: false },
    expect.any(AbortSignal),
  );
  expect(mockDetail).toHaveBeenCalledWith(
    5,
    "jobs",
    91,
    expect.any(AbortSignal),
  );
  expect(await screen.findByText("script_failure")).toBeTruthy();
});

test("jobs distinguish loading from an empty successful page", async () => {
  let resolveJobs!: (value: { items: unknown[] }) => void;
  const pending = new Promise<{ items: unknown[] }>((resolve) => {
    resolveJobs = resolve;
  });
  mockList.mockImplementation(async (path: string) =>
    path.endsWith("/jobs") ? pending : { items: [] },
  );
  await openPath("/projects/5/pipelines/47");
  expect(screen.getByText("Đang tải jobs…")).toBeTruthy();
  expect(screen.queryByText("Không có jobs trên trang này.")).toBeNull();
  await act(() => resolveJobs({ items: [] }));
  expect(await screen.findByText("Không có jobs trên trang này.")).toBeTruthy();
  expect(screen.queryByText("Đang tải jobs…")).toBeNull();
});

test.each(["jobs", "bridges", "test_report_summary", "test_report"])(
  "%s failure retries only that read",
  async (resource) => {
    let failed = true;
    const request = jest.fn(async (path: string) => {
      if (path.endsWith(`/${resource}`) && failed)
        throw readError(`${resource} failed`);
      return path.endsWith("/jobs") ? { items: [job] } : { items: [] };
    });
    mockList.mockImplementation(request);
    mockJson.mockImplementation(request);
    await openPath("/projects/5/pipelines/47");
    if (resource === "test_report")
      await fireEvent.press(screen.getByText("Xem test details"));
    await screen.findByText(`${resource} failed`);
    expect(screen.queryByText("Không có jobs trên trang này.")).toBeNull();
    const detailCount = mockDetail.mock.calls.length;
    const before = request.mock.calls.map(([path]) => path);
    failed = false;
    await fireEvent.press(screen.getByText("Thử lại"));
    await waitFor(() =>
      expect(screen.queryByText(`${resource} failed`)).toBeNull(),
    );
    expect(
      request.mock.calls.slice(before.length).map(([path]) => path),
    ).toEqual([`/projects/5/pipelines/47/${resource}`]);
    expect(mockDetail).toHaveBeenCalledTimes(detailCount);
    expect(mockMutation.execute).not.toHaveBeenCalled();
  },
);

test("trace read retry does not refetch job metadata or execute a mutation", async () => {
  mockTransfersVerified = true;
  mockReadTrace
    .mockRejectedValueOnce(readError("trace failed"))
    .mockResolvedValue("log loaded");
  await openPath("/projects/5/jobs/91");
  await fireEvent.press(await screen.findByText("Xem log (giới hạn 1 MiB)"));
  await screen.findByText("trace failed");
  const detailCount = mockDetail.mock.calls.length;
  await fireEvent.press(screen.getByText("Thử lại"));
  expect(await screen.findByText("log loaded")).toBeTruthy();
  expect(mockReadTrace).toHaveBeenCalledTimes(2);
  expect(mockDetail).toHaveBeenCalledTimes(detailCount);
  expect(mockMutation.execute).not.toHaveBeenCalled();
});

test.each(["pipelines", "jobs"])(
  "%s mutation errors do not offer a read retry",
  async (resource) => {
    mockMutation.error = readError("mutation failed");
    await openPath(`/projects/5/${resource}/47`);
    expect(await screen.findByText("mutation failed")).toBeTruthy();
    expect(screen.queryByText("Thử lại")).toBeNull();
  },
);
