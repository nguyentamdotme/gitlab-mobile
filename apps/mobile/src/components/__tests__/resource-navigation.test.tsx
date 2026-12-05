import React from "react";
import { Text } from "react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, router } from "expo-router";
import { act, renderRouter, screen } from "expo-router/testing-library";
import { PagedList, useResource } from "../ui";

jest.mock("lucide-react-native", () => ({
  ChevronRight: () => null,
  RefreshCw: () => null,
}));

jest.mock("../../core/query/provider", () => ({
  useApp: () => mockApp,
}));

const mockApp = {
  account: { username: "test-user", instance: "https://gitlab.example" } as {
    username: string;
    instance: string;
  } | null,
  namespace: "test-account",
  obscured: false,
  online: true,
  foreground: true,
  dark: false,
};

let queryClient: QueryClient;

beforeEach(() => {
  mockApp.account = { username: "test-user", instance: "https://gitlab.example" };
  mockApp.obscured = false;
  mockApp.online = true;
  mockApp.foreground = true;
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
});

afterEach(() => queryClient.clear());

function Layout() {
  return (
    <QueryClientProvider client={queryClient}>
      <Stack screenOptions={{ animation: "none" }} />
    </QueryClientProvider>
  );
}

test("resource hooks read focus from the Expo Router navigator", async () => {
  const fetcher = jest.fn(async () => "Resource loaded");
  function ResourceScreen() {
    const resource = useResource(["resource"], fetcher);
    return <Text>{resource.data || "Loading"}</Text>;
  }

  await renderRouter({ _layout: Layout, index: ResourceScreen });

  expect(await screen.findByText("Resource loaded")).toBeTruthy();
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(fetcher.mock.calls[0]).toEqual([expect.any(AbortSignal)]);
});

test.each(["resource", "paged"] as const)(
  "%s queries stay disabled while their route is blurred and reload on return",
  async (kind) => {
    const load = jest.fn(async () => ({ items: [{ id: 1, title: "Loaded" }] }));
    function ResourceScreen() {
      const resource = useResource(["resource"], load);
      return <Text>{resource.data ? "Loaded" : "Loading"}</Text>;
    }
    function ProjectsScreen() {
      return (
        <PagedList
          title="Projects"
          queryKey={["resource"]}
          load={load}
          renderItem={(item) => <Text>{item.title}</Text>}
        />
      );
    }

    await renderRouter({
      _layout: Layout,
      index: kind === "resource" ? ResourceScreen : ProjectsScreen,
      other: () => <Text>Other screen</Text>,
    });
    await screen.findByText("Loaded");
    expect(load).toHaveBeenCalledTimes(1);

    await act(() => router.push("/other"));
    expect(screen.getByText("Other screen")).toBeTruthy();
    await act(() => queryClient.invalidateQueries());
    expect(load).toHaveBeenCalledTimes(1);

    await act(() => router.back());
    expect(screen.getByText("Loaded")).toBeTruthy();
    expect(load).toHaveBeenCalledTimes(2);
  },
);

test.each(["logged out", "obscured", "offline"] as const)(
  "resource screens do not load when %s",
  async (state) => {
    if (state === "logged out") mockApp.account = null;
    if (state === "obscured") mockApp.obscured = true;
    if (state === "offline") mockApp.online = false;
    const fetcher = jest.fn(async () => "Loaded");
    const load = jest.fn(async () => ({ items: [] }));
    function ResourceScreen() {
      useResource(["resource"], fetcher);
      return (
        <PagedList
          title="Projects"
          queryKey={["projects"]}
          load={load}
          renderItem={() => <Text>Item</Text>}
        />
      );
    }

    await renderRouter({ _layout: Layout, index: ResourceScreen });
    expect(fetcher).not.toHaveBeenCalled();
    expect(load).not.toHaveBeenCalled();
  },
);

test("paged lists read focus from the Expo Router navigator", async () => {
  const load = jest.fn(async () => ({ items: [{ id: 1, title: "Project loaded" }] }));
  function ProjectsScreen() {
    return (
      <PagedList
        title="Projects"
        queryKey={["projects"]}
        load={load}
        renderItem={(item) => <Text>{item.title}</Text>}
      />
    );
  }

  await renderRouter({ _layout: Layout, index: ProjectsScreen });

  expect(await screen.findByText("Project loaded")).toBeTruthy();
  expect(load).toHaveBeenCalledTimes(1);
  expect(load.mock.calls[0]).toEqual([1, expect.any(AbortSignal)]);
});
