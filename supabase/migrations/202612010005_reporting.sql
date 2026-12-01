create view public.sales_by_month as select date_trunc('month',pay.paid_at at time zone 'UTC')::date as month,o.currency,sum(o.total) revenue,count(*) orders from public.orders o join public.payments pay on pay.order_id=o.id where pay.state='paid' group by 1,2;
create view public.sales_totals as select o.currency,sum(o.total) revenue,count(*) paid_orders from public.orders o join public.payments p on p.order_id=o.id where p.state='paid' group by o.currency;
revoke all on public.sales_by_month,public.sales_totals from public,anon,authenticated;
grant select on public.sales_by_month,public.sales_totals to service_role;
