-- Inner Circle membership number and bracket fights.
alter table chillymz.profiles add column if not exists member_since timestamptz;
update chillymz.profiles p set member_since=least(u.created_at,l.linked_at) from chillymz.auth_links l join auth.users u on u.id=l.auth_user where l.reader_id=p.id and not p.anonymous and p.member_since is null;
create table if not exists chillymz.brackets(
 id text primary key,
 book text not null references chillymz.books(id) on delete cascade,
 title text not null,
 size int not null check (size in (8,16)),
 chapters int[] not null,
 creator text not null,
 created timestamptz not null default now(),
 hidden boolean not null default false);
create table if not exists chillymz.bracket_entries(
 bracket text not null references chillymz.brackets(id) on delete cascade,
 "user" text not null,
 picks int[] not null,
 updated timestamptz not null default now(),
 primary key(bracket,"user"));
alter table chillymz.brackets enable row level security;
alter table chillymz.bracket_entries enable row level security;
grant select,insert,update,delete on chillymz.brackets, chillymz.bracket_entries to service_role;
-- Early access pass: claimed for $0 before launch. Members who joined before the pass existed own it already.
alter table chillymz.profiles add column if not exists early_claimed timestamptz;
update chillymz.profiles set early_claimed=member_since where member_since is not null and early_claimed is null;
alter table chillymz.profiles add column if not exists frame text check (frame in ('bronze','silver','gold','diamond','platinum'));

-- Exclusive Founder frame (Early Access pass only).
alter table chillymz.profiles drop constraint if exists profiles_frame_check;
alter table chillymz.profiles add constraint profiles_frame_check check (frame in ('bronze','silver','gold','diamond','platinum','founder'));

-- Badge the reader equipped in the shop.
alter table chillymz.profiles add column if not exists badge text;

-- Hexagon frame tiers.
alter table chillymz.profiles drop constraint if exists profiles_frame_check;
alter table chillymz.profiles add constraint profiles_frame_check check (frame in ('bronze','bronze2','bronze3','silver','silver2','silver3','gold','gold2','gold3','diamond','platinum','founder'));
