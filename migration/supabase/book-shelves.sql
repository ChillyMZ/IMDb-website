-- Reading shelves: want to read, reading, did not finish. Finished stays in finished_books.
-- One shelf per reader per book. dnf_chapter is the chapter they stopped at, if they said.
create table if not exists chillymz.book_shelves(
 "user" text not null,
 book text not null,
 shelf text not null check (shelf in ('want','reading','dnf')),
 dnf_chapter integer,
 updated text not null,
 source text not null default 'site' check (source in ('site','goodreads','storygraph')),
 primary key ("user",book)
);
create index if not exists book_shelves_book on chillymz.book_shelves(book,shelf);
alter table chillymz.book_shelves enable row level security;
revoke all on chillymz.book_shelves from anon, authenticated;
grant select,insert,update,delete on chillymz.book_shelves to service_role;
