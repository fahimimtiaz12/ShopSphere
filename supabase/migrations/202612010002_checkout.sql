begin;
-- Only the trusted checkout API calls these routines. Amounts are minor currency units.
create function public.price_cart(lines jsonb, method text, promo text) returns jsonb
language plpgsql set search_path=public,pg_temp as $$
declare cfg store_settings; sub bigint; off_amount bigint:=0; freight integer; rate integer; n integer; valid boolean; unit_prices jsonb;
begin
 if jsonb_typeof(lines) is distinct from 'array' or jsonb_array_length(lines) not between 1 and 40 or method not in ('standard','express') or method is null then raise exception 'Invalid cart or shipping method'; end if;
 select count(distinct l.id), bool_and(l.quantity between 1 and 20 and p.active and v.stock>=l.quantity), sum(p.price::bigint*l.quantity), jsonb_object_agg(v.id,p.price)
 into n, valid, sub, unit_prices from jsonb_to_recordset(lines) as l(id uuid,quantity integer)
 join product_variants v on v.id=l.id join products p on p.id=v.product_id;
 if n<>jsonb_array_length(lines) or valid is distinct from true or exists(select from jsonb_to_recordset(lines) l(quantity integer) where quantity is null) then raise exception 'An item is unavailable or its quantity has changed'; end if;
 select * into strict cfg from store_settings;
 if nullif(promo,'') is not null then
 select percent into rate from coupons where code=promo and active and (expires_at is null or expires_at>now());
 if not found then raise exception 'Coupon is invalid or expired'; end if;
 off_amount:=floor(sub*rate/100.0);
 end if;
 freight:=case when method='express' then cfg.express_fee when sub-off_amount>=cfg.free_over then 0 else cfg.standard_fee end;
 if sub-off_amount+freight>99999999 then raise exception 'Order exceeds payment limit'; end if;
 return jsonb_build_object('unit_prices',unit_prices,'subtotal',sub,'discount',off_amount,'shipping',freight,'total',sub-off_amount+freight,'currency',cfg.currency);
end $$;
create function public.reserve_order(buyer uuid, request_key uuid, lines jsonb, method text, promo text, destination jsonb, expected jsonb) returns uuid
language plpgsql set search_path=public,pg_temp as $$
declare o orders; q jsonb; payload jsonb:=jsonb_build_array(lines,method,promo,destination,expected); mail text;
begin
 select email into strict mail from profiles where id=buyer for update;
 select * into o from orders where user_id=buyer and request_id=request_key;
 if found then
 if o.request_payload<>payload then raise exception 'Checkout request has changed'; end if;
 return o.id; end if;
 if (select count(*) from orders where user_id=buyer and state='pending')>=5 then raise exception 'Finish an existing checkout in your account'; end if;
 perform 1 from product_variants v join products p on p.id=v.product_id join jsonb_to_recordset(lines) l(id uuid) on l.id=v.id order by p.id,v.id for update of p,v;
 q:=price_cart(lines,method,promo);
 if q is distinct from expected then raise exception 'Prices changed. Review the new total'; end if;
 insert into orders(user_id,request_id,request_payload,email,address,shipping_method,currency,subtotal,discount,shipping,total,coupon)
 values(buyer,request_key,payload,mail,destination,method,q->>'currency',(q->>'subtotal')::bigint,(q->>'discount')::bigint,(q->>'shipping')::int,(q->>'total')::bigint,nullif(promo,'')) returning * into o;
 insert into order_items(order_id,variant_id,name,variant,quantity,unit_price) select o.id,v.id,p.name,v.label,l.quantity,p.price from jsonb_to_recordset(lines) l(id uuid,quantity int) join product_variants v on v.id=l.id join products p on p.id=v.product_id;
 update product_variants v set stock=v.stock-l.quantity from jsonb_to_recordset(lines) l(id uuid,quantity int) where v.id=l.id;
 insert into payments(order_id) values(o.id);
 return o.id;
end $$;
create function public.apply_payment(oid uuid, sid text, outcome text, amount bigint, cur text, intent text) returns void
language plpgsql set search_path=public,pg_temp as $$
declare o orders; pay payments;
begin
 select * into strict o from orders where id=oid for update;
 select * into strict pay from payments where order_id=oid for update;
 if sid is null or (pay.session_id is not null and pay.session_id<>sid) or amount is distinct from o.total or upper(cur) is distinct from o.currency then raise exception 'Payment does not match order'; end if;
 if outcome=pay.state then return; end if;
 if o.state<>'pending' or outcome not in ('paid','expired') or outcome is null then raise exception 'Invalid payment transition'; end if;
 if outcome='paid' and nullif(intent,'') is null then raise exception 'Missing payment intent'; end if;
 if outcome='expired' then
 perform 1 from product_variants v join order_items i on i.variant_id=v.id where i.order_id=oid order by v.id for update of v;
 update product_variants v set stock=v.stock+i.quantity from order_items i where i.order_id=oid and i.variant_id=v.id;
 end if;
 update payments set state=outcome,session_id=sid,intent_id=intent,paid_at=case when outcome='paid' then now() end where order_id=oid;
 update orders set state=outcome::order_state, updated_at=now() where id=oid;
end $$;
revoke all on function public.price_cart(jsonb,text,text), public.reserve_order(uuid,uuid,jsonb,text,text,jsonb,jsonb),public.apply_payment(uuid,text,text,bigint,text,text) from public,anon,authenticated;
grant execute on function public.price_cart(jsonb,text,text), public.reserve_order(uuid,uuid,jsonb,text,text,jsonb,jsonb),public.apply_payment(uuid,text,text,bigint,text,text) to service_role;
commit;
