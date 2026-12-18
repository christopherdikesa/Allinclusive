-- Prevent a quote from linking an organization's record to another organization's search.
do $$ begin
  alter table public.package_searches add constraint package_searches_id_org_unique unique (id, organization_id);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.package_quotes add constraint package_quotes_search_org_fk
    foreign key (search_id, organization_id)
    references public.package_searches(id, organization_id) on delete cascade;
exception when duplicate_object then null; end $$;
