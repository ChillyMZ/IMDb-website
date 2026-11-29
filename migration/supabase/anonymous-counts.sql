-- Cookie-free counts for everyone (no consent needed): no visitor ID, no session, no IP stored.
-- Only which page/button, broad source, device type and time. Kept 90 days like visit analytics.
create table if not exists chillymz.page_counts (
 id bigint generated always as identity primary key,
 created timestamptz not null default now(),
 site text not null check (site in ('home','ratings')),
 event text not null check (event in ('view','click','rating_saved','signup_completed','search')),
 view text not null check (char_length(view) between 1 and 40),
 code text check (code is null or char_length(code) between 1 and 50),
 chapter integer check (chapter is null or chapter between 1 and 500),
 source text not null check (char_length(source) between 1 and 20),
 device text not null check (device in ('mobile','desktop'))
);
create index if not exists page_counts_created on chillymz.page_counts(created);
alter table chillymz.page_counts enable row level security;
revoke all on chillymz.page_counts from public,anon,authenticated;
grant select,insert,delete on chillymz.page_counts to service_role;
grant usage,select on all sequences in schema chillymz to service_role;
create or replace function chillymz.prune_visit_events() returns void language sql security invoker set search_path='' as $$
 delete from chillymz.visit_events where created < now()-interval '90 days';
 delete from chillymz.search_queries where created < now()-interval '90 days';
 delete from chillymz.page_counts where created < now()-interval '90 days';
$$;
revoke all on function chillymz.prune_visit_events() from public,anon,authenticated;
grant execute on function chillymz.prune_visit_events() to service_role;
