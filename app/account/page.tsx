import Link from "next/link";
import { redirect } from "next/navigation";
import { identity, db, must } from "@/lib/db";
import { logout, accountAction } from "@/app/actions";
import { ActionForm, AddressFields } from "@/components/forms";
import { money, blankAddress } from "@/lib/types";
export default async function Account() {
  const u = await identity();
  if (!u) redirect("/auth");
  const s = await db(),
    [addresses, orders] = await Promise.all([
      s.from("addresses").select("*").eq("user_id", u.id).order("id"),
      s
        .from("orders")
        .select("id,state,total,currency,created_at")
        .eq("user_id", u.id)
        .order("created_at", { ascending: false }),
    ]);
  return (
    <div className="wrap page">
      <div className="section-head">
        <h1>My account</h1>
        <form action={logout}>
          <button className="underlink">Sign out</button>
        </form>
      </div>
      {u.admin && (
        <p>
          <Link href="/admin" className="underlink">
            Open admin dashboard
          </Link>
        </p>
      )}
      <div className="account-grid">
        <section className="panel">
          <h2>Profile</h2>
          <p>{u.email}</p>
          <ActionForm action={accountAction}>
            <input type="hidden" name="mode" value="profile" />
            <label>
              Full name
              <input
                name="full_name"
                required
                defaultValue={u.name}
                maxLength={120}
              />
            </label>
          </ActionForm>
        </section>
        <section className="panel" id="orders">
          <h2>Order history</h2>
          {must(orders).length ? (
            must(orders).map((o) => (
              <Link
                className="order-line"
                key={o.id}
                href={"/account/orders/" + o.id}
              >
                <span>
                  #{o.id.slice(0, 8).toUpperCase()}
                  <small>
                    {new Date(o.created_at).toLocaleDateString("en-US")}
                  </small>
                </span>
                <span>{o.state}</span>
                <b>{money(o.total, o.currency)}</b>
              </Link>
            ))
          ) : (
            <p>Your orders will appear here after checkout.</p>
          )}
        </section>
      </div>
      <section className="panel">
        <h2>Address book</h2>
        {must(addresses).map((a) => (
          <details key={a.id}>
            <summary>
              {a.name} · {a.line1}, {a.city}
            </summary>
            <ActionForm action={accountAction}>
              <input type="hidden" name="mode" value="address" />
              <input type="hidden" name="id" value={a.id} />
              <AddressFields value={a as typeof blankAddress} />
            </ActionForm>
            <ActionForm
              action={accountAction}
              button="Remove address"
              confirm="Remove this saved address?"
            >
              <input type="hidden" name="mode" value="delete-address" />
              <input type="hidden" name="id" value={a.id} />
            </ActionForm>
          </details>
        ))}
        <details>
          <summary>Add an address</summary>
          <ActionForm action={accountAction} button="Save address">
            <input type="hidden" name="mode" value="address" />
            <AddressFields value={{ ...blankAddress, name: u.name }} />
          </ActionForm>
        </details>
      </section>
    </div>
  );
}
