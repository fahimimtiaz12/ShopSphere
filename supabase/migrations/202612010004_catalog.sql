create view public.catalog as select p.id,p.name,p.slug,p.category_id,c.name category,p.description,p.price,p.compare_price,p.featured,p.created_at,s.rating,s.review_count,s.sold,
 coalesce((select jsonb_agg(i.url order by i.position) from public.product_images i where i.product_id=p.id),'[]') images,
 coalesce((select jsonb_agg(jsonb_build_object('id',v.id,'label',v.label,'stock',v.stock) order by v.label) from public.product_variants v where v.product_id=p.id),'[]') variants
 from public.products p join public.categories c on c.id=p.category_id join public.product_stats s on s.product_id=p.id where p.active;
revoke all on public.catalog from public,anon,authenticated;
grant select on public.catalog to anon,authenticated,service_role;
