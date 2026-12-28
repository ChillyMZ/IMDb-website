-- Reader tags per book (mood, pace, content warnings) and series order.
create table if not exists chillymz.book_tags(
 "user" text not null,
 book text not null,
 moods text[] not null default '{}',
 pace text check (pace in ('slow','medium','fast')),
 warnings text[] not null default '{}',
 updated text not null,
 primary key ("user",book)
);
create index if not exists book_tags_book on chillymz.book_tags(book);
alter table chillymz.book_tags enable row level security;
revoke all on chillymz.book_tags from anon, authenticated;
grant select,insert,update,delete on chillymz.book_tags to service_role;
alter table chillymz.books add column if not exists series text;
alter table chillymz.books add column if not exists series_no numeric;
create index if not exists books_series on chillymz.books(series) where series is not null;

-- Series order (publication order; gaps are books not in the catalogue yet).
update chillymz.books set series='The Witcher',series_no=1 where status='approved' and title='The Last Wish';
update chillymz.books set series='The Witcher',series_no=3 where status='approved' and title='Blood of Elves';
update chillymz.books set series='The Witcher',series_no=5 where status='approved' and title='Baptism of Fire';
update chillymz.books set series='Mistborn',series_no=1 where status='approved' and title='Mistborn: The Final Empire';
update chillymz.books set series='Mistborn',series_no=2 where status='approved' and title='The Well of Ascension';
update chillymz.books set series='Mistborn',series_no=3 where status='approved' and title='The Hero of Ages';
update chillymz.books set series='The Stormlight Archive',series_no=1 where status='approved' and title='The Way of Kings';
update chillymz.books set series='The Stormlight Archive',series_no=2 where status='approved' and title='Words of Radiance';
update chillymz.books set series='The Stormlight Archive',series_no=3 where status='approved' and title='Oathbringer';
update chillymz.books set series='The Stormlight Archive',series_no=4 where status='approved' and title='Rhythm of War';
update chillymz.books set series='The Stormlight Archive',series_no=5 where status='approved' and title='Wind and Truth';
update chillymz.books set series='The Chronicles of Narnia',series_no=1 where status='approved' and title='The Lion, the Witch and the Wardrobe';
update chillymz.books set series='The Chronicles of Narnia',series_no=2 where status='approved' and title='Prince Caspian';
update chillymz.books set series='The Chronicles of Narnia',series_no=3 where status='approved' and title='The Voyage of the Dawn Treader';
update chillymz.books set series='The Chronicles of Narnia',series_no=4 where status='approved' and title='The Silver Chair';
update chillymz.books set series='The Chronicles of Narnia',series_no=5 where status='approved' and title='The Horse and His Boy';
update chillymz.books set series='The Chronicles of Narnia',series_no=6 where status='approved' and title='The Magician''s Nephew';
update chillymz.books set series='The Chronicles of Narnia',series_no=7 where status='approved' and title='The Last Battle';
update chillymz.books set series='The Sun Eater',series_no=1 where status='approved' and title='Empire of Silence';
update chillymz.books set series='The Sun Eater',series_no=6 where status='approved' and title='Disquiet Gods';
update chillymz.books set series='The Sun Eater',series_no=7 where status='approved' and title='Shadows Upon Time';
update chillymz.books set series='A Song of Ice and Fire',series_no=1 where status='approved' and title='A Game of Thrones';
update chillymz.books set series='A Song of Ice and Fire',series_no=2 where status='approved' and title='A Clash of Kings';
update chillymz.books set series='A Song of Ice and Fire',series_no=3 where status='approved' and title='A Storm of Swords';
update chillymz.books set series='A Song of Ice and Fire',series_no=4 where status='approved' and title='A Feast for Crows';
update chillymz.books set series='A Song of Ice and Fire',series_no=5 where status='approved' and title='A Dance with Dragons';
update chillymz.books set series='Harry Potter',series_no=1 where status='approved' and title='Harry Potter and the Philosopher''s Stone';
update chillymz.books set series='Harry Potter',series_no=2 where status='approved' and title='Harry Potter and the Chamber of Secrets';
update chillymz.books set series='Harry Potter',series_no=3 where status='approved' and title='Harry Potter and the Prisoner of Azkaban';
update chillymz.books set series='Harry Potter',series_no=4 where status='approved' and title='Harry Potter and the Goblet of Fire';
update chillymz.books set series='Harry Potter',series_no=5 where status='approved' and title='Harry Potter and the Order of the Phoenix';
update chillymz.books set series='Harry Potter',series_no=6 where status='approved' and title='Harry Potter and the Half-Blood Prince';
update chillymz.books set series='Harry Potter',series_no=7 where status='approved' and title='Harry Potter and the Deathly Hallows';
update chillymz.books set series='The Lord of the Rings',series_no=1 where status='approved' and title='The Fellowship of the Ring';
update chillymz.books set series='The Lord of the Rings',series_no=2 where status='approved' and title='The Two Towers';
update chillymz.books set series='The Lord of the Rings',series_no=3 where status='approved' and title='The Return of the King';
update chillymz.books set series='Hierarchy',series_no=1 where status='approved' and title='The Will of the Many';
update chillymz.books set series='Hierarchy',series_no=2 where status='approved' and title='The Strength of the Few';
update chillymz.books set series='The First Law',series_no=1 where status='approved' and title='The Blade Itself';
update chillymz.books set series='The First Law',series_no=2 where status='approved' and title='Before They Are Hanged';
update chillymz.books set series='The First Law',series_no=3 where status='approved' and title='Last Argument of Kings';
update chillymz.books set series='Six of Crows',series_no=1 where status='approved' and title='Six of Crows';
update chillymz.books set series='Six of Crows',series_no=2 where status='approved' and title='Crooked Kingdom';
update chillymz.books set series='Alice',series_no=1 where status='approved' and title='Alice''s Adventures in Wonderland';
update chillymz.books set series='Alice',series_no=2 where status='approved' and title='Through the Looking-Glass';
update chillymz.books set series='Dungeon Crawler Carl',series_no=1 where status='approved' and title='Dungeon Crawler Carl';
update chillymz.books set series='Dungeon Crawler Carl',series_no=2 where status='approved' and title='Carl''s Doomsday Scenario';
update chillymz.books set series='Dungeon Crawler Carl',series_no=3 where status='approved' and title='The Dungeon Anarchist''s Cookbook';
update chillymz.books set series='Dungeon Crawler Carl',series_no=4 where status='approved' and title='The Gate of the Feral Gods';
update chillymz.books set series='Dungeon Crawler Carl',series_no=5 where status='approved' and title='The Butcher''s Masquerade';
update chillymz.books set series='Dungeon Crawler Carl',series_no=6 where status='approved' and title='The Eye of the Bedlam Bride';
update chillymz.books set series='Dungeon Crawler Carl',series_no=7 where status='approved' and title='This Inevitable Ruin';
update chillymz.books set series='Dungeon Crawler Carl',series_no=8 where status='approved' and title='A Parade of Horribles';
update chillymz.books set series='Red Rising',series_no=1 where status='approved' and title='Red Rising';
update chillymz.books set series='Red Rising',series_no=2 where status='approved' and title='Golden Son';
update chillymz.books set series='Red Rising',series_no=3 where status='approved' and title='Morning Star';
update chillymz.books set series='Red Rising',series_no=4 where status='approved' and title='Iron Gold';
update chillymz.books set series='Red Rising',series_no=5 where status='approved' and title='Dark Age';
update chillymz.books set series='Red Rising',series_no=6 where status='approved' and title='Light Bringer';
update chillymz.books set series='The Empyrean',series_no=1 where status='approved' and title='Fourth Wing';
update chillymz.books set series='The Empyrean',series_no=2 where status='approved' and title='Iron Flame';
update chillymz.books set series='The Empyrean',series_no=3 where status='approved' and title='Onyx Storm';
update chillymz.books set series='Percy Jackson and the Olympians',series_no=1 where status='approved' and title='The Lightning Thief';
update chillymz.books set series='Percy Jackson and the Olympians',series_no=2 where status='approved' and title='The Sea of Monsters';
update chillymz.books set series='Percy Jackson and the Olympians',series_no=3 where status='approved' and title='The Titan''s Curse';
update chillymz.books set series='Percy Jackson and the Olympians',series_no=4 where status='approved' and title='The Battle of the Labyrinth';
update chillymz.books set series='Percy Jackson and the Olympians',series_no=5 where status='approved' and title='The Last Olympian';
update chillymz.books set series='The Wheel of Time',series_no=1 where status='approved' and title='The Eye of the World';
update chillymz.books set series='The Wheel of Time',series_no=4 where status='approved' and title='The Shadow Rising';
update chillymz.books set series='The Wheel of Time',series_no=5 where status='approved' and title='The Fires of Heaven';
update chillymz.books set series='The Wheel of Time',series_no=7 where status='approved' and title='A Crown of Swords';
update chillymz.books set series='The Liveship Traders',series_no=1 where status='approved' and title='Ship of Magic';
update chillymz.books set series='The Liveship Traders',series_no=2 where status='approved' and title='The Mad Ship';
update chillymz.books set series='The Liveship Traders',series_no=3 where status='approved' and title='Ship of Destiny';
update chillymz.books set series='A Court of Thorns and Roses',series_no=1 where status='approved' and title='A Court of Thorns and Roses';
update chillymz.books set series='A Court of Thorns and Roses',series_no=2 where status='approved' and title='A Court of Mist and Fury';
update chillymz.books set series='A Court of Thorns and Roses',series_no=3 where status='approved' and title='A Court of Wings and Ruin';
update chillymz.books set series='A Court of Thorns and Roses',series_no=3.5 where status='approved' and title='A Court of Frost and Starlight';
update chillymz.books set series='Throne of Glass',series_no=0.5 where status='approved' and title='The Assassin''s Blade';
update chillymz.books set series='Throne of Glass',series_no=1 where status='approved' and title='Throne of Glass';
update chillymz.books set series='Throne of Glass',series_no=2 where status='approved' and title='Crown of Midnight';
update chillymz.books set series='Throne of Glass',series_no=3 where status='approved' and title='Heir of Fire';
update chillymz.books set series='Throne of Glass',series_no=4 where status='approved' and title='Queen of Shadows';
update chillymz.books set series='The Hunger Games',series_no=1 where status='approved' and title='The Hunger Games';
update chillymz.books set series='The Hunger Games',series_no=2 where status='approved' and title='Catching Fire';
update chillymz.books set series='The Hunger Games',series_no=3 where status='approved' and title='Mockingjay';
update chillymz.books set series='The Hunger Games',series_no=4 where status='approved' and title='The Ballad of Songbirds and Snakes';
update chillymz.books set series='The Hunger Games',series_no=5 where status='approved' and title='Sunrise on the Reaping';
update chillymz.books set series='Earthsea',series_no=1 where status='approved' and title='A Wizard of Earthsea';
update chillymz.books set series='Earthsea',series_no=2 where status='approved' and title='The Tombs of Atuan';
