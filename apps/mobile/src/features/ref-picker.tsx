import React, { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  View,
  findNodeHandle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Button,
  Caption,
  Field,
  Heading,
  useColors,
  useResource,
  ErrorNotice,
  ChoiceChips,
  ListRow,
} from "../components/ui";
import { ChevronDown, GitBranch, Tag } from "lucide-react-native";
import { api, useApp } from "../core/query/provider";
export type RefChoice = { name: string; kind: "branch" | "tag"; sha: string };
type Props = {
  projectId: number;
  value: RefChoice | null;
  onChange(value: RefChoice): void;
  label?: string;
  branchesOnly?: boolean;
};

export function RefPicker(props: Props) {
  const app = useApp();
  return (
    <RefPickerField
      key={`${app.namespace}:${app.session.generation}:${props.projectId}:${!!props.branchesOnly}`}
      {...props}
    />
  );
}

function RefPickerField({
  projectId,
  value,
  onChange,
  label = "Chọn branch/tag",
  branchesOnly = false,
}: Props) {
  const app = useApp();
  const c = useColors();
  const trigger = useRef<View>(null);
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<RefChoice["kind"]>("branch");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const normalizedSearch = search.trim();
  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(normalizedSearch), 300);
    return () => clearTimeout(timeout);
  }, [normalizedSearch]);
  const close = () => setOpen(false);
  const restoreFocus = () => {
    trigger.current?.focus();
    const node = findNodeHandle(trigger.current);
    if (node) AccessibilityInfo.setAccessibilityFocus(node);
  };
  const generation = app.session.generation;
  return (
    <View style={{ marginVertical: 7 }}>
      <Pressable
        ref={trigger}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ? `${value.kind} ${value.name}` : "Chưa chọn"}`}
        accessibilityHint="Mở danh sách để tìm và chọn ref"
        accessibilityState={{ expanded: open, disabled: !app.account }}
        disabled={!app.account}
        onPress={() => {
          setKind(branchesOnly ? "branch" : (value?.kind ?? "branch"));
          setSearch("");
          setDebouncedSearch("");
          setOpen(true);
        }}
        style={{
          borderWidth: 1,
          borderColor: c.borderStrong,
          backgroundColor: c.card,
          borderRadius: 12,
          padding: 12,
          minHeight: 64,
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text style={{ color: c.muted, fontSize: 12 }}>{label}</Text>
          <Text
            numberOfLines={1}
            style={{ color: c.text, fontSize: 16, marginTop: 4 }}
          >
            {value?.name || "Chọn ref…"}
          </Text>
        </View>
        <ChevronDown size={18} color={c.accent} />
      </Pressable>
      <Modal
        visible={open && !!app.account && !app.obscured}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={close}
        onDismiss={restoreFocus}
      >
        {open && !!app.account && !app.obscured && (
          <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
            <KeyboardAvoidingView
              style={{ flex: 1, paddingHorizontal: 16 }}
              behavior={Platform.OS === "ios" ? "padding" : undefined}
              accessibilityViewIsModal
              onAccessibilityEscape={close}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <View style={{ flex: 1 }}>
                  <Heading>{label}</Heading>
                </View>
                <Button title="Hủy" onPress={close} />
              </View>
              {!branchesOnly && (
                <View>
                  <ChoiceChips<RefChoice["kind"]>
                    options={[
                      { value: "branch", label: "Branches" },
                      { value: "tag", label: "Tags" },
                    ]}
                    value={kind}
                    onChange={setKind}
                  />
                </View>
              )}
              <Field
                label={`Tìm ${kind === "branch" ? "branch" : "tag"} trên GitLab`}
                value={search}
                onChange={setSearch}
              />
              <Caption>Dùng ^tên để tìm đầu tên, tên$ để tìm cuối tên.</Caption>
              {normalizedSearch !== debouncedSearch ? (
                <Caption>Đang tìm…</Caption>
              ) : (
                <RefResults
                  key={`${kind}:${debouncedSearch}`}
                  projectId={projectId}
                  kind={kind}
                  search={debouncedSearch}
                  onSelect={(choice) => {
                    if (app.session.generation !== generation) return;
                    onChange(choice);
                    close();
                  }}
                />
              )}
            </KeyboardAvoidingView>
          </SafeAreaView>
        )}
      </Modal>
    </View>
  );
}

function RefResults({
  projectId,
  kind,
  search,
  onSelect,
}: {
  projectId: number;
  kind: RefChoice["kind"];
  search: string;
  onSelect(value: RefChoice): void;
}) {
  const app = useApp();
  const [page, setPage] = useState(1);
  const query = useResource(
    ["refs", projectId, kind, search, page],
    (signal) =>
      kind === "branch"
        ? api.branches(projectId, page, signal, search)
        : api.tags(projectId, page, signal, search),
  );
  return (
    <FlatList
      style={{ flex: 1 }}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      data={query.data?.items ?? []}
      keyExtractor={(ref) => ref.name}
      renderItem={({ item }) => (
        <ListRow
          icon={kind === "branch" ? GitBranch : Tag}
          title={item.name}
          subtitle={item.commit.id.slice(0, 10)}
          onPress={() =>
            onSelect({ name: item.name, kind, sha: item.commit.id })
          }
        />
      )}
      ListEmptyComponent={
        !query.error ? (
          <Caption>
            {!app.online
              ? "Kết nối mạng để tìm refs."
              : query.isPending
                ? "Đang tải…"
                : "Không tìm thấy ref."}
          </Caption>
        ) : null
      }
      ListFooterComponent={
        <>
          {!!query.error && (
            <ErrorNotice
              error={query.error}
              retry={() => void query.refetch()}
            />
          )}
          <Caption>Trang {page}</Caption>
          {page > 1 && (
            <Button title="Trang trước" onPress={() => setPage(page - 1)} />
          )}
          {!!query.data?.next && (
            <Button
              title="Trang refs tiếp"
              onPress={() => setPage(query.data!.next!)}
            />
          )}
        </>
      }
    />
  );
}
