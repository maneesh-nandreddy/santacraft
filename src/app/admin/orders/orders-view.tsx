"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { DndContext, DragOverlay, PointerSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent, type DragStartEvent } from "@dnd-kit/core";
import { flexRender, getCoreRowModel, getFilteredRowModel, getSortedRowModel, useReactTable, type ColumnDef, type SortingState } from "@tanstack/react-table";
import { ArrowUpDown, KanbanSquare, Search, Table2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/field";
import { EmptyState } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { KANBAN_STATUSES, ORDER_STATUSES, STATUS_LABEL, type OrderStatus } from "@/lib/constants";
import { formatINR } from "@/lib/money";
import { formatDateIST } from "@/lib/time";
import { cn } from "@/lib/utils";
import { changeOrderStatus } from "@/actions/orders";
import type { OrderRow } from "@/lib/data";

type View = "board" | "table";

export function OrdersView({ rows, initialStatus, initialView }: { rows: OrderRow[]; initialStatus: string; initialView: View }) {
  const [view, setView] = useState<View>(initialView);
  const [data, setData] = useState(rows);
  const [prevRows, setPrevRows] = useState(rows);
  if (rows !== prevRows) { setPrevRows(rows); setData(rows); } // server refresh → adopt new data

  const [q, setQ] = useState("");
  const [status, setStatus] = useState(initialStatus);
  const [office, setOffice] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const offices = useMemo(() => [...new Set(data.map((r) => r.company).filter(Boolean) as string[])].sort(), [data]);
  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    return data.filter((r) =>
      (!status || r.status === status) && (!office || r.company === office) && (!from || r.delivery_date >= from) && (!to || r.delivery_date <= to) &&
      (!n || [r.order_no, r.buyer_name, r.colleague_name, r.company ?? "", r.buyer_phone].some((v) => v.toLowerCase().includes(n))));
  }, [data, q, status, office, from, to]);

  async function move(id: string, next: OrderStatus) {
    const prev = data;
    const cur = data.find((r) => r.id === id);
    if (!cur || cur.status === next) return;
    setData((d) => d.map((r) => (r.id === id ? { ...r, status: next } : r)));
    let r = await changeOrderStatus(id, next, false);
    if (r.ok && r.data?.shortages?.length) {
      const msg = r.data.shortages.map((s) => `${s.name}: need ${s.needed}, have ${s.available}`).join("\n");
      if (!window.confirm(`Not enough stock:\n${msg}\n\nMove anyway?`)) { setData(prev); return; }
      r = await changeOrderStatus(id, next, true);
    }
    if (!r.ok) { setData(prev); toast.error(r.error); return; }
    toast.success(`${cur.order_no} → ${STATUS_LABEL[next]}`);
    refresh();
  }
  const router = useRouter();
  const refresh = () => router.refresh();

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-40 flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input aria-label="Search orders" placeholder="Search name, order no, phone…" value={q} onChange={(e) => setQ(e.target.value)} className="h-9 pl-8" />
        </div>
        <div className="inline-flex rounded-lg border bg-card p-0.5" role="group" aria-label="View">
          {([["board", KanbanSquare, "Board"], ["table", Table2, "Table"]] as const).map(([v, Icon, label]) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cn("flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm", view === v && "bg-primary text-primary-foreground")}>
              <Icon className="size-4" /> <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <NativeSelect aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </NativeSelect>
        <NativeSelect aria-label="Filter by office" value={office} onChange={(e) => setOffice(e.target.value)}>
          <option value="">All offices</option>
          {offices.map((o) => <option key={o}>{o}</option>)}
        </NativeSelect>
        <Input aria-label="Delivery from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-9" />
        <Input aria-label="Delivery to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-9" />
      </div>

      {data.length === 0 ? (
        <EmptyState title="No orders yet" hint="Share your /order link on WhatsApp. New orders show up here instantly." />
      ) : view === "board" ? (
        <Board rows={filtered} onMove={move} />
      ) : (
        <OrdersTable rows={filtered} />
      )}
    </div>
  );
}

/* ───────── Kanban ───────── */
function Board({ rows, onMove }: { rows: OrderRow[]; onMove: (id: string, s: OrderStatus) => void }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }), // long-press to drag, so scrolling still works
  );
  const active = rows.find((r) => r.id === activeId);
  const onEnd = (e: DragEndEvent) => {
    setActiveId(null);
    if (e.over) onMove(String(e.active.id), e.over.id as OrderStatus);
  };
  return (
    <DndContext sensors={sensors} onDragStart={(e: DragStartEvent) => setActiveId(String(e.active.id))} onDragEnd={onEnd} onDragCancel={() => setActiveId(null)}>
      <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-4 md:mx-0 md:px-0">
        {KANBAN_STATUSES.map((s) => <Column key={s} status={s} rows={rows.filter((r) => r.status === s)} onMove={onMove} />)}
      </div>
      <DragOverlay>{active ? <Card o={active} overlay onMove={onMove} /> : null}</DragOverlay>
    </DndContext>
  );
}

function Column({ status, rows, onMove }: { status: OrderStatus; rows: OrderRow[]; onMove: (id: string, s: OrderStatus) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <section ref={setNodeRef} aria-label={STATUS_LABEL[status]} className={cn("w-[78vw] max-w-72 shrink-0 snap-start rounded-xl border bg-muted/50 p-2 md:w-64", isOver && "ring-2 ring-primary/50")}>
      <h2 className="flex items-center justify-between px-1.5 pb-2 text-sm font-semibold">{STATUS_LABEL[status]}<span className="rounded-full bg-card px-2 text-xs font-normal">{rows.length}</span></h2>
      <div className="min-h-16 space-y-2">{rows.map((o) => <Card key={o.id} o={o} onMove={onMove} />)}</div>
    </section>
  );
}

function Card({ o, overlay, onMove }: { o: OrderRow; overlay?: boolean; onMove: (id: string, s: OrderStatus) => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: o.id });
  return (
    <div ref={overlay ? undefined : setNodeRef} className={cn("rounded-lg border bg-card p-2.5 text-sm shadow-sm", isDragging && "opacity-40", overlay && "rotate-2 shadow-lg")}>
      <div className="flex items-start justify-between gap-2">
        <Link href={`/admin/orders/${o.id}`} className="min-w-0 font-medium hover:underline">{o.order_no} <span className="font-normal text-muted-foreground">· {o.colleague_name}</span></Link>
        <button type="button" aria-label={`Drag ${o.order_no}`} className="touch-none cursor-grab px-1 text-muted-foreground" {...attributes} {...listeners}>⋮⋮</button>
      </div>
      <p className="truncate text-xs text-muted-foreground">{o.buyer_name}{o.company ? ` · ${o.company}` : ""}</p>
      <div className="mt-1.5 flex items-center justify-between text-xs">
        <span>{formatDateIST(o.delivery_date)} · {formatINR(o.price_paise)}</span>
        <span className={o.advance_paid ? "text-green-700" : "text-amber-700"}>{o.advance_paid ? "Advance ✓" : "Unpaid"}</span>
      </div>
      {!overlay && (
        <NativeSelect aria-label={`Change status of ${o.order_no}`} value={o.status} onChange={(e) => onMove(o.id, e.target.value as OrderStatus)} className="mt-2 h-8 text-xs">
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </NativeSelect>
      )}
    </div>
  );
}

/* ───────── Table ───────── */
function OrdersTable({ rows }: { rows: OrderRow[] }) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "delivery_date", desc: false }]);
  const columns = useMemo<ColumnDef<OrderRow>[]>(() => [
    { accessorKey: "order_no", header: "Order", cell: (c) => <Link className="font-medium text-primary hover:underline" href={`/admin/orders/${c.row.original.id}`}>{c.getValue<string>()}</Link> },
    { accessorKey: "status", header: "Status", cell: (c) => <StatusBadge status={c.getValue<OrderStatus>()} /> },
    { accessorKey: "colleague_name", header: "For" },
    { accessorKey: "buyer_name", header: "Buyer" },
    { accessorKey: "company", header: "Office", cell: (c) => c.getValue<string | null>() ?? "—" },
    { accessorKey: "delivery_date", header: "Deliver by", cell: (c) => formatDateIST(c.getValue<string>()) },
    { accessorKey: "price_paise", header: "Price", cell: (c) => formatINR(c.getValue<number>()) },
    { accessorKey: "advance_paid", header: "Advance", cell: (c) => (c.getValue<boolean>() ? "✓ Paid" : "Unpaid") },
  ], []);
  const table = useReactTable({ data: rows, columns, state: { sorting }, onSortingChange: setSorting, getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getFilteredRowModel: getFilteredRowModel() });

  if (rows.length === 0) return <EmptyState title="No orders match your filters" />;
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full min-w-[720px] text-sm">
        <thead className="border-b bg-muted/50 text-left">
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id}>{hg.headers.map((h) => (
              <th key={h.id} scope="col" className="px-3 py-2 font-medium" aria-sort={h.column.getIsSorted() === "asc" ? "ascending" : h.column.getIsSorted() === "desc" ? "descending" : "none"}>
                <Button variant="ghost" size="xs" className="-ml-2" onClick={h.column.getToggleSortingHandler()}>{flexRender(h.column.columnDef.header, h.getContext())}<ArrowUpDown className="size-3 opacity-50" /></Button>
              </th>))}</tr>
          ))}
        </thead>
        <tbody className="divide-y">
          {table.getRowModel().rows.map((r) => (
            <tr key={r.id} className="hover:bg-muted/40">{r.getVisibleCells().map((c) => <td key={c.id} className="px-3 py-2.5">{flexRender(c.column.columnDef.cell, c.getContext())}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
