import { z } from "zod";
import Link from "next/link";
import { adminPageDb } from "@/lib/admin-page";
import { must } from "@/lib/db";
import { settings } from "@/lib/catalog";
import { manage } from "./actions";
import { ActionForm } from "@/components/forms";
import { money } from "@/lib/types";
const tabs = [
  "overview",
  "products",
  "categories",
  "orders",
  "customers",
  "coupons",
  "settings",
];
const hidden = (mode: string, id?: string) => (
  <>
    <input type="hidden" name="mode" value={mode} />
    {id && <input type="hidden" name="id" value={id} />}
  </>
);
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; page?: string; customer?: string }>;
}) {
  const s = await adminPageDb(),
    params = await searchParams,
    tab = tabs.includes(params.tab || "") ? params.tab! : "overview",
    page = Math.max(1, Number.parseInt(params.page || "1") || 1),
    start = (page - 1) * 30,
    cfg = await settings();
  const customer = z.uuid().safeParse(params.customer).data;
  const pageBase =
    "/admin?tab=" +
    tab +
    (tab === "orders" && customer ? "&customer=" + customer : "") +
    "&page=";
  let content: React.ReactNode,
    count = 0;
  if (tab === "overview") {
    const [sales, orders, customers, months] = await Promise.all([
      s.from("sales_totals").select("*"),
      s.from("orders").select("id", { count: "exact", head: true }),
      s
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "customer"),
      s
        .from("sales_by_month")
        .select("*")
        .order("month", { ascending: false })
        .limit(24),
    ]);
    must(orders);
    must(customers);
    const totals = must(sales),
      stats = must(months);
    content = (
      <>
        <div className="metrics">
          <div className="panel">
            Total sales
            {totals.length ? (
              totals.map((v) => (
                <strong key={v.currency}>{money(v.revenue, v.currency)}</strong>
              ))
            ) : (
              <strong>{money(0, cfg.currency)}</strong>
            )}
          </div>
          <div className="panel">
            Total orders<strong>{orders.count}</strong>
          </div>
          <div className="panel">
            Total customers<strong>{customers.count}</strong>
          </div>
        </div>
        <div className="panel">
          <h2>Monthly revenue</h2>
          {stats.length ? (
            stats.map((v) => (
              <div className="chart-row" key={v.month + v.currency}>
                <span>{v.month.slice(0, 7)}</span>
                <i
                  style={{
                    width:
                      (100 * v.revenue) /
                        Math.max(
                          ...stats
                            .filter((r) => r.currency === v.currency)
                            .map((r) => r.revenue),
                        ) +
                      "%",
                  }}
                />
                <b>{money(v.revenue, v.currency)}</b>
              </div>
            ))
          ) : (
            <p>Revenue appears after the first confirmed payment.</p>
          )}
        </div>
      </>
    );
  }
  if (tab === "products") {
    const r = await s
      .from("catalog")
      .select("*", { count: "exact" })
      .order("name")
      .range(start, start + 29);
    count = r.count || 0;
    content = (
      <>
        <Link className="btn" href="/admin/product/new">
          Add product
        </Link>
        <div className="admin-list">
          {must(r).map((p) => (
            <div className="inventory-row" key={p.id}>
              <img alt="" src={p.images[0]} />
              <div className="flex-1">
                <b>{p.name}</b>
                <small className="block">
                  {p.variants.reduce(
                    (n: number, v: { stock: number }) => n + v.stock,
                    0,
                  )}{" "}
                  units · {money(p.price, cfg.currency)}
                </small>
              </div>
              <Link className="underlink" href={"/admin/product/" + p.id}>
                Edit
              </Link>
              <ActionForm
                action={manage}
                button="Delete"
                confirm="Remove this product from the store? Existing orders keep their records."
              >
                {hidden("archive", p.id)}
              </ActionForm>
            </div>
          ))}
        </div>
      </>
    );
  }
  if (tab === "categories") {
    const rows = must(await s.from("categories").select("*").order("name"));
    content = (
      <div className="panel">
        <h2>Categories</h2>
        <ActionForm action={manage} button="Add category">
          {hidden("category")}
          <label>
            New category name
            <input name="name" required maxLength={80} />
          </label>
        </ActionForm>
        {rows.map((c) => (
          <details key={c.id}>
            <summary>{c.name}</summary>
            <ActionForm action={manage}>
              {hidden("category", c.id)}
              <label>
                Name
                <input name="name" defaultValue={c.name} required />
              </label>
            </ActionForm>
            <ActionForm
              action={manage}
              button="Delete category"
              confirm="Delete this empty category?"
            >
              {hidden("delete-category", c.id)}
            </ActionForm>
          </details>
        ))}
      </div>
    );
  }
  if (tab === "orders") {
    let query = s.from("orders").select("*,order_items(*)", { count: "exact" });
    if (customer) query = query.eq("user_id", customer);
    const r = await query
      .order("created_at", { ascending: false })
      .range(start, start + 29);
    count = r.count || 0;
    content = (
      <div className="panel">
        <h2>{customer ? "Customer orders" : "Orders"}</h2>
        {must(r).map((o) => (
          <details key={o.id}>
            <summary>
              #{o.id.slice(0, 8)} · {o.email} · {o.state} ·{" "}
              {money(o.total, o.currency)}
            </summary>
            <p>
              {o.address.name} ·{" "}
              {[
                o.address.line1,
                o.address.line2,
                o.address.city,
                o.address.region,
                o.address.postal,
                o.address.country,
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
            <p>
              {o.shipping_method} shipping ·{" "}
              {o.tracking || "No tracking reference"}
            </p>
            {o.order_items.map(
              (i: {
                id: string;
                name: string;
                variant: string;
                quantity: number;
              }) => (
                <p key={i.id}>
                  {i.name} · {i.variant} × {i.quantity}
                </p>
              ),
            )}
            {["paid", "shipped"].includes(o.state) && (
              <ActionForm
                action={manage}
                button={o.state === "paid" ? "Mark shipped" : "Mark delivered"}
              >
                {hidden("shipping", o.id)}
                <input type="hidden" name="previous" value={o.state} />
                <label>
                  Tracking reference
                  <input name="tracking" defaultValue={o.tracking} />
                </label>
              </ActionForm>
            )}
          </details>
        ))}
        {!count && <p>No orders yet.</p>}
      </div>
    );
  }
  if (tab === "customers") {
    const r = await s
      .from("profiles")
      .select("id,full_name,email,admin_note", { count: "exact" })
      .eq("role", "customer")
      .order("created_at", { ascending: false })
      .range(start, start + 29);
    count = r.count || 0;
    content = (
      <div className="panel">
        <h2>Customers</h2>
        {must(r).map((c) => (
          <details key={c.id}>
            <summary>
              {c.full_name || c.email} · {c.email}
            </summary>
            <Link
              className="underlink"
              href={"/admin?tab=orders&customer=" + c.id}
            >
              View customer orders
            </Link>
            <ActionForm action={manage} button="Save customer details">
              {hidden("customer", c.id)}
              <label>
                Full name
                <input
                  name="full_name"
                  maxLength={120}
                  defaultValue={c.full_name}
                />
              </label>
              <label>
                Internal note
                <textarea
                  name="note"
                  defaultValue={c.admin_note}
                  maxLength={2000}
                />
              </label>
            </ActionForm>
          </details>
        ))}
        {!count && <p>No customer accounts yet.</p>}
      </div>
    );
  }
  if (tab === "coupons") {
    const rows = must(await s.from("coupons").select("*").order("code"));
    const fields = (v?: (typeof rows)[number]) => (
      <>
        {hidden("coupon")}
        <label>
          Code
          <input name="code" required defaultValue={v?.code} readOnly={!!v} />
        </label>
        <label>
          Discount (%)
          <input
            name="percent"
            type="number"
            min="1"
            max="90"
            required
            defaultValue={v?.percent}
          />
        </label>
        <label>
          Valid through (UTC)
          <input
            name="expires_at"
            type="date"
            defaultValue={v?.expires_at?.slice(0, 10)}
          />
        </label>
        <label className="tick">
          <input
            type="checkbox"
            name="active"
            defaultChecked={v ? v.active : true}
          />
          Active
        </label>
      </>
    );
    content = (
      <div className="panel">
        <h2>Coupons</h2>
        <details>
          <summary>Create coupon</summary>
          <ActionForm action={manage} button="Save coupon">
            {fields()}
          </ActionForm>
        </details>
        {rows.map((c) => (
          <details key={c.code}>
            <summary>
              {c.code} · {c.percent}% · {c.active ? "active" : "inactive"}
            </summary>
            <ActionForm action={manage}>{fields(c)}</ActionForm>
            <ActionForm
              action={manage}
              button="Delete coupon"
              confirm="Delete this coupon?"
            >
              {hidden("delete-coupon")}
              <input type="hidden" name="code" value={c.code} />
            </ActionForm>
          </details>
        ))}
      </div>
    );
  }
  if (tab === "settings")
    content = (
      <div className="panel">
        <h2>Currency and shipping</h2>
        <p>
          Changing currency relabels current catalogue prices. Existing orders
          keep their original currency.
        </p>
        <ActionForm action={manage}>
          {hidden("settings")}
          <label>
            Currency
            <select name="currency" defaultValue={cfg.currency}>
              {["USD", "GBP", "EUR", "CAD", "AUD", "BDT"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          {(["standard_fee", "express_fee", "free_over"] as const).map(
            (k, i) => (
              <label key={k}>
                {
                  [
                    "Standard shipping",
                    "Express shipping",
                    "Free standard shipping threshold",
                  ][i]
                }
                <input
                  required
                  name={k}
                  type="number"
                  min="0"
                  max="1000"
                  step=".01"
                  defaultValue={cfg[k] / 100}
                />
              </label>
            ),
          )}
        </ActionForm>
      </div>
    );
  return (
    <div className="wrap page">
      <div className="eyebrow">
        <i />
        Store administration
      </div>
      <h1>Admin dashboard</h1>
      <nav className="admin-nav">
        {tabs.map((t) => (
          <Link
            key={t}
            href={"/admin?tab=" + t}
            aria-current={t === tab ? "page" : undefined}
            className="capitalize"
          >
            {t}
          </Link>
        ))}
      </nav>
      {content}
      {count > 30 && (
        <nav className="pagination">
          {page > 1 && <Link href={pageBase + (page - 1)}>Previous</Link>}
          <span>
            {page} / {Math.ceil(count / 30)}
          </span>
          {start + 30 < count && <Link href={pageBase + (page + 1)}>Next</Link>}
        </nav>
      )}
    </div>
  );
}
