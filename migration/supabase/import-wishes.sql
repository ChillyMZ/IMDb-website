-- Books readers had in their Goodreads / StoryGraph import that aren't on ChillyMZ yet.
create table if not exists chillymz.import_wishes(
 "user" text not null,
 key text not null,
 title text not null,
 author text not null default '',
 created text not null,
 primary key ("user",key)
);
create index if not exists import_wishes_key on chillymz.import_wishes(key);
alter table chillymz.import_wishes enable row level security;
revoke all on chillymz.import_wishes from anon, authenticated;
grant select,insert,update,delete on chillymz.import_wishes to service_role;
