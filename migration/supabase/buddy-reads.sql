-- Buddy reads: a shared schedule for one book, members, and spoiler-free per-chapter comments.
create table if not exists chillymz.buddy_reads(
 id text primary key,
 book text not null,
 owner text not null,
 title text not null,
 start_date text not null,
 per_week integer not null check (per_week between 1 and 50),
 created text not null
);
create table if not exists chillymz.buddy_members(
 read text not null references chillymz.buddy_reads(id) on delete cascade,
 "user" text not null,
 reached integer not null default 0,
 joined text not null,
 primary key (read,"user")
);
create index if not exists buddy_members_user on chillymz.buddy_members("user");
create table if not exists chillymz.buddy_posts(
 id text primary key,
 read text not null references chillymz.buddy_reads(id) on delete cascade,
 chapter integer not null,
 "user" text not null,
 text text not null,
 created text not null
);
create index if not exists buddy_posts_read on chillymz.buddy_posts(read,chapter);
alter table chillymz.buddy_reads enable row level security;
alter table chillymz.buddy_members enable row level security;
alter table chillymz.buddy_posts enable row level security;
revoke all on chillymz.buddy_reads, chillymz.buddy_members, chillymz.buddy_posts from anon, authenticated;
grant select,insert,update,delete on chillymz.buddy_reads, chillymz.buddy_members, chillymz.buddy_posts to service_role;
