-- Reader-made lists of books. Public; text is checked like other posts (moderation kind 'list').
create table if not exists chillymz.reading_lists(
 id text primary key,
 owner text not null,
 title text not null,
 description text not null default '',
 created text not null,
 updated text not null
);
create index if not exists reading_lists_owner on chillymz.reading_lists(owner);
create index if not exists reading_lists_updated on chillymz.reading_lists(updated desc);
create table if not exists chillymz.reading_list_items(
 list text not null references chillymz.reading_lists(id) on delete cascade,
 book text not null,
 position integer not null,
 note text not null default '',
 primary key (list,book)
);
create index if not exists reading_list_items_book on chillymz.reading_list_items(book);
alter table chillymz.reading_lists enable row level security;
alter table chillymz.reading_list_items enable row level security;
revoke all on chillymz.reading_lists, chillymz.reading_list_items from anon, authenticated;
grant select,insert,update,delete on chillymz.reading_lists, chillymz.reading_list_items to service_role;
