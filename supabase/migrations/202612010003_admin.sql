begin;
create function public.save_product(payload jsonb) returns uuid language plpgsql set search_path=public,pg_temp as $$
declare pid uuid:=coalesce((payload->>'id')::uuid,gen_random_uuid()); v jsonb;
begin
 insert into products(id,slug,name,description,category_id,price,compare_price,featured,active)
 values(pid,payload->>'slug',payload->>'name',payload->>'description',(payload->>'category_id')::uuid,(payload->>'price')::int,(payload->>'compare_price')::int,(payload->>'featured')::boolean,true)
 on conflict(id) do update set slug=excluded.slug,name=excluded.name,description=excluded.description,category_id=excluded.category_id,price=excluded.price,compare_price=excluded.compare_price,featured=excluded.featured;
 for v in select value from jsonb_array_elements(payload->'variants') loop
 if v->>'id' is null then insert into product_variants(product_id,label,stock) values(pid,v->>'label',(v->>'stock')::int);
 else update product_variants set label=v->>'label',stock=(v->>'stock')::int where id=(v->>'id')::uuid and product_id=pid and stock=(v->>'originalStock')::int;
 if not found then raise exception 'Inventory changed. Reload before saving'; end if; end if;
 end loop;
 delete from product_images where product_id=pid;
 insert into product_images(product_id,url,position) select pid,img,n-1 from jsonb_array_elements_text(payload->'images') with ordinality a(img,n);
 return pid;
end $$;
revoke all on function public.save_product(jsonb) from public,anon,authenticated;
grant execute on function public.save_product(jsonb) to service_role;
commit;
