"use client";

import { Plus } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Badge,
  Button,
  Checkbox,
  ComingSoon,
  ConfirmActionDialog,
  DataTable,
  EmptyState,
  PageHeader,
  STATUS_META,
  Tabs,
  useToast,
} from "@/components/admin-ui";
import type { Column, SortState } from "@/components/admin-ui";
import { applyAction, forMode, hasBackend, listRecords } from "../data/api";
import type { Page } from "../data/api";
import { withOutcome } from "@/features/auth/services/staff-api";
import { describeError } from "../data/error-messages";
import type { RecordRow } from "../data/records";
import { CreateDialog, EditDialog } from "./CreateDialog";
import { DetailDrawer } from "./DetailDrawer";
import { renderColumn } from "./cells";
import { amountOf, getModule } from "./registry";
import { rupeesToPaise } from "../services/payments.mappers";
import { usePanel } from "@/features/panel/PanelContext";
import type { ActionSpec, ModuleSpec, ViewSpec } from "./types";

const DEFAULT_PAGE_SIZE = 6;

/** Any admin module: tabs for its views, each a searchable, paged list with details and actions. */
export function ModulePage({ moduleKey }: { moduleKey: ModuleSpec["key"] }) {
  const spec = getModule(moduleKey);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { to } = usePanel();
  // Read from the router (not once on mount), so a Quick action link to
  // ?create=1 works while already on this module. Next keeps visited modules
  // mounted but hidden and they see the current URL too, so only the module
  // being shown may act on it.
  const isShown = pathname === to(`/admin/${spec.key}`);
  const views = useMemo(() => spec.views.map(forMode), [spec]);
  const createView = views.find((entry) => entry.create);
  const createFromUrl = isShown && searchParams.get("create") === "1" && createView !== undefined;
  const [viewKey, setViewKey] = useState((views.find((entry) => hasBackend(entry.dataset)) ?? views[0]!).key);
  const [createOpenState, setCreateOpen] = useState(false);
  const view = createFromUrl ? createView : (views.find((entry) => entry.key === viewKey) ?? views[0]!);
  const createOpen = createOpenState || createFromUrl;
  const tabsId = `module-${spec.key}`;

  // Drops ?create=1 once handled, so a reload doesn't reopen the form.
  function closeCreate() {
    setCreateOpen(false);
    if (!createFromUrl) return;
    setViewKey(view.key);
    const params = new URLSearchParams(searchParams.toString());
    params.delete("create");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  // One minmax(0, 1fr) column, so a wide table scrolls inside its card instead
  // of widening the whole page on tablets.
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <PageHeader
        title={spec.title}
        description={spec.description}
        actions={
          view.create && !view.readOnly ? (
            <Button variant="primary" onClick={() => setCreateOpen(true)}>
              <Plus size={16} aria-hidden="true" />
              {view.create.label}
            </Button>
          ) : view.readOnly ? (
            <Badge tone="neutral" plain>
              Read-only
            </Badge>
          ) : undefined
        }
      />

      {spec.views.length > 1 ? (
        <Tabs
          label={`${spec.title} sections`}
          idPrefix={tabsId}
          items={views.map((entry) => ({ key: entry.key, label: entry.label }))}
          value={view.key}
          onChange={(key) => {
            closeCreate();
            setViewKey(key);
          }}
        />
      ) : null}

      <div
        id={`${tabsId}-panel`}
        role={spec.views.length > 1 ? "tabpanel" : undefined}
        aria-labelledby={spec.views.length > 1 ? `${tabsId}-tab-${view.key}` : undefined}
      >
        {view.custom ? (
          <view.custom key={view.key} />
        ) : hasBackend(view.dataset) ? (
          <ViewPanel
            key={view.key}
            view={view}
            createOpen={createOpen}
            onCreateClose={closeCreate}
            onCreateOpen={() => setCreateOpen(true)}
          />
        ) : (
          <ComingSoon module={views.length > 1 ? `${spec.title} · ${view.label}` : spec.title} bare />
        )}
      </div>
    </div>
  );
}

interface Query {
  q: string;
  status: string;
  sort: SortState | undefined;
}

function ViewPanel({
  view,
  createOpen,
  onCreateOpen,
  onCreateClose,
}: {
  view: ViewSpec;
  createOpen: boolean;
  onCreateOpen: () => void;
  onCreateClose: () => void;
}) {
  const toast = useToast();
  const pageSize = view.pageSize ?? DEFAULT_PAGE_SIZE;
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState<Query>({ q: "", status: "", sort: undefined });
  const [flags, setFlags] = useState<string[]>([]);
  const [range, setRange] = useState<{ from: string; to: string }>({ from: "", to: "" });
  const [choice, setChoice] = useState("");
  const [choices, setChoices] = useState<readonly { value: string; label: string }[]>([]);
  const [amounts, setAmounts] = useState<{ min: string; max: string }>({ min: "", max: "" });
  // Cursor stack: the last entry is the current page; popping goes back.
  const [cursors, setCursors] = useState<(string | null)[]>([null]);
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState<{ key: string; page: Page | null; failed: boolean }>({ key: "", page: null, failed: false });
  const [selected, setSelected] = useState<RecordRow | null>(null);
  const [editing, setEditing] = useState<RecordRow | null>(null);
  const [pending, setPending] = useState<{ action: ActionSpec; row: RecordRow } | null>(null);
  const [busy, setBusy] = useState(false);

  const loadChoices = view.choiceFilter?.options;
  useEffect(() => {
    if (!loadChoices) return;
    let live = true;
    loadChoices().then((items) => live && setChoices(items), () => undefined);
    return () => {
      live = false;
    };
  }, [loadChoices]);

  const cursor = cursors.at(-1) ?? null;
  const requestKey = JSON.stringify([view.dataset, query, cursor, reload, flags, range, amounts, choice]);
  const loading = result.key !== requestKey;
  const reversed = Boolean(range.from && range.to && range.from > range.to);
  const minPaise = rupeesToPaise(amounts.min);
  const maxPaise = rupeesToPaise(amounts.max);

  // Debounce typing so each keystroke doesn't fire a request.
  useEffect(() => {
    if (searchInput === query.q) return;
    const timer = window.setTimeout(() => {
      setQuery((current) => ({ ...current, q: searchInput }));
      setCursors([null]);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput, query.q]);

  useEffect(() => {
    let active = true;
    listRecords(
      view.dataset,
      { q: query.q, status: query.status || undefined, cursor, limit: pageSize, flags, from: reversed ? undefined : range.from || undefined, to: reversed ? undefined : range.to || undefined, minPaise: minPaise ?? undefined, maxPaise: maxPaise ?? undefined, choice: choice || undefined }
    )
      .then((page) => {
        if (!active) return;
        // An action can empty the last page (the row left the filter); step back.
        if (page.items.length === 0 && cursor !== null) setCursors((stack) => stack.slice(0, -1));
        else setResult({ key: requestKey, page, failed: false });
      })
      .catch(() => active && setResult({ key: requestKey, page: null, failed: true }));
    return () => {
      active = false;
    };
  }, [requestKey, view, query, cursor, pageSize, flags, range, reversed, minPaise, maxPaise, choice]);

  const columns = useMemo<Column<RecordRow>[]>(
    () =>
      view.columns.map((column) => ({
        key: column.key,
        header: column.header,
        sortable: column.sortable,
        primary: column.primary,
        hideOnMobile: column.hideOnMobile,
        align: column.format === "inr" || column.format === "inr2" || column.format === "count" || column.format === "units" ? "right" : "left",
        render: (row: RecordRow) => renderColumn(column, row),
      })),
    [view]
  );

  async function run(action: ActionSpec, row: RecordRow, reason?: string, picked?: string) {
    setPending(null);
    setBusy(true);
    try {
      const updated = await applyAction(view.dataset, row, action, reason, picked);
      setSelected(updated);
      setReload((n) => n + 1);
      toast(action.toast(updated));
    } catch (error) {
      toast(withOutcome(describeError(error, "Couldn't apply the action."), error), "error");
      setReload((n) => n + 1);
    } finally {
      setBusy(false);
    }
  }

  const page = result.page;
  const from = (cursors.length - 1) * pageSize + 1;
  const isFiltered = Boolean(query.q || query.status || flags.length || range.from || range.to || amounts.min || amounts.max || choice);
  const rangeInvalid = reversed;
  const Banner = view.banner;

  return (
    <>
      {Banner ? (
        <div className="mb-4">
          <Banner from={reversed ? undefined : range.from || undefined} to={reversed ? undefined : range.to || undefined} />
        </div>
      ) : null}
      {view.filters?.length ? (
        <div className="mb-3 flex flex-wrap gap-4" role="group" aria-label={`${view.label} filters`}>
          {view.filters.map((filter) => (
            <Checkbox
              key={filter.key}
              checked={flags.includes(filter.key)}
              onChange={(on) => {
                setFlags((current) => (on ? [...current, filter.key] : current.filter((key) => key !== filter.key)));
                setCursors([null]);
              }}
            >
              {filter.label}
            </Checkbox>
          ))}
        </div>
      ) : null}
      <DataTable<RecordRow>
        label={view.label}
        columns={columns}
        rows={loading ? [] : (page?.items ?? [])}
        getRowId={(row) => row.id}
        state={loading ? "loading" : result.failed ? "error" : "ready"}
        onRetry={() => setReload((n) => n + 1)}
        search={{ value: searchInput, onChange: setSearchInput, placeholder: view.searchPlaceholder }}
        statusFilter={
          view.statuses.length
            ? {
                value: query.status,
                onChange: (status) => {
                  setQuery((current) => ({ ...current, status }));
                  setCursors([null]);
                },
                options: view.statuses.map((status) => ({ value: status, label: STATUS_META[status].label })),
              }
            : undefined
        }
        sort={query.sort}
        onSortChange={(sort) => {
          setQuery((current) => ({ ...current, sort }));
          setCursors([null]);
        }}
        onView={setSelected}
        toolbarExtra={
          view.dateRange || view.amountRange || view.choiceFilter ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {view.choiceFilter ? (
                <label className="flex items-center gap-1.5 text-[12px] fx-muted">
                  {view.choiceFilter.label}
                  <select
                    className="fx-input"
                    aria-label={view.choiceFilter.label}
                    value={choice}
                    onChange={(e) => {
                      setChoice(e.target.value);
                      setCursors([null]);
                    }}
                  >
                    <option value="">{view.choiceFilter.all}</option>
                    {choices.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              {view.dateRange ? (
                <DateRange
                  value={range}
                  invalid={rangeInvalid}
                  onChange={(next) => {
                    setRange(next);
                    setCursors([null]);
                  }}
                />
              ) : null}
              {view.amountRange ? (
                <AmountRange
                  value={amounts}
                  onChange={(next) => {
                    setAmounts(next);
                    setCursors([null]);
                  }}
                />
              ) : null}
            </div>
          ) : undefined
        }
        empty={
          isFiltered ? (
            <EmptyState title="No matches" message="Try a different search or status filter." />
          ) : (
            <EmptyState
              title={view.empty.title}
              message={view.empty.message}
              action={
                view.create ? (
                  <Button variant="primary" onClick={onCreateOpen}>
                    {view.create.label}
                  </Button>
                ) : undefined
              }
            />
          )
        }
        pager={
          page
            ? {
                summary:
                  page.total === null
                    ? `Showing ${from}–${from + page.items.length - 1} · Cursor-based pagination`
                    : `Showing ${from}–${from + page.items.length - 1} of ${page.total} · Cursor-based pagination`,
                hasPrevious: cursors.length > 1,
                hasNext: page.nextCursor !== null,
                onPrevious: () => setCursors((stack) => stack.slice(0, -1)),
                onNext: () => setCursors((stack) => [...stack, page.nextCursor]),
              }
            : undefined
        }
      />

      <DetailDrawer
        view={view}
        row={selected}
        busy={busy}
        onClose={() => setSelected(null)}
        onAction={(action, row) => (action.confirm ? setPending({ action, row }) : void run(action, row))}
        onEdit={view.edit ? setEditing : undefined}
        onChanged={() => setReload((n) => n + 1)}
      />

      {view.edit && editing ? (
        <EditDialog
          key={editing.id}
          spec={view.edit}
          dataset={view.dataset}
          row={editing}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setSelected(saved);
            setReload((n) => n + 1);
          }}
        />
      ) : null}

      {pending?.action.confirm ? (
        <ConfirmActionDialog
          open
          kind={pending.action.confirm.kind}
          title={pending.action.confirm.title}
          description={pending.action.confirm.description}
          amount={amountOf(pending.row, pending.action.confirm.amountKey)}
          record={view.recordName(pending.row)}
          confirmLabel={pending.action.confirm.confirmLabel}
          reason={pending.action.confirm.reason}
          pick={pickFor(pending.action.confirm.pick, pending.row)}
          onClose={() => setPending(null)}
          onConfirm={(reason, picked) => void run(pending.action, pending.row, reason, picked)}
        />
      ) : null}

      {view.create ? (
        <CreateDialog
          spec={view.create}
          dataset={view.dataset}
          open={createOpen}
          onClose={onCreateClose}
          onCreated={() => {
            setQuery({ q: "", status: "", sort: undefined });
            setSearchInput("");
            setCursors([null]);
            setReload((n) => n + 1);
          }}
        />
      ) : null}
    </>
  );
}

/** The confirm dialog loads its options without a row; bind the one being acted on. */
function pickFor(pick: NonNullable<NonNullable<ActionSpec["confirm"]>["pick"]> | undefined, row: RecordRow) {
  return pick ? { label: pick.label, options: () => pick.options(row) } : undefined;
}

/** First and last day (India-time days, both included). A reversed range is flagged and not sent. */
function DateRange({ value, invalid, onChange }: { value: { from: string; to: string }; invalid: boolean; onChange: (value: { from: string; to: string }) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Date range">
      <label className="flex items-center gap-1.5 text-[12px] fx-muted">
        From
        <input type="date" className="fx-input" aria-label="From date" value={value.from} max={value.to || undefined} onChange={(e) => onChange({ ...value, from: e.target.value })} />
      </label>
      <label className="flex items-center gap-1.5 text-[12px] fx-muted">
        To
        <input type="date" className="fx-input" aria-label="To date" value={value.to} min={value.from || undefined} onChange={(e) => onChange({ ...value, to: e.target.value })} />
      </label>
      {value.from || value.to ? (
        <button type="button" className="text-[12px] underline" onClick={() => onChange({ from: "", to: "" })}>
          Clear dates
        </button>
      ) : null}
      {invalid ? <span className="fx-field-error" role="alert">The first day is after the last day.</span> : null}
    </div>
  );
}

/** Smallest and largest amount in rupees. Text that isn't an amount is ignored, with a hint. */
function AmountRange({ value, onChange }: { value: { min: string; max: string }; onChange: (value: { min: string; max: string }) => void }) {
  const bad = (text: string) => text.trim() !== "" && rupeesToPaise(text) === null;
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Amount range">
      <label className="flex items-center gap-1.5 text-[12px] fx-muted">
        Min ₹
        <input inputMode="decimal" className="fx-input w-[96px]" aria-label="Smallest amount in rupees" value={value.min} onChange={(e) => onChange({ ...value, min: e.target.value })} />
      </label>
      <label className="flex items-center gap-1.5 text-[12px] fx-muted">
        Max ₹
        <input inputMode="decimal" className="fx-input w-[96px]" aria-label="Largest amount in rupees" value={value.max} onChange={(e) => onChange({ ...value, max: e.target.value })} />
      </label>
      {bad(value.min) || bad(value.max) ? <span className="fx-field-error" role="alert">Use a plain amount like 1500 or 99.50.</span> : null}
    </div>
  );
}
