-- Home site analytics (chillymz.github.io/ChillyMZ): allow click, scroll-depth and chapter-finished events.
do $$ declare c text; begin
 select conname into c from pg_constraint where conrelid='chillymz.visit_events'::regclass and contype='c' and pg_get_constraintdef(oid) like '%event = ANY%';
 if c is not null then execute 'alter table chillymz.visit_events drop constraint '||quote_ident(c); end if;
end $$;
alter table chillymz.visit_events add constraint visit_events_event_check check (event in ('view','heartbeat','exit','rating_saved','discussion_posted','reply_posted','search_empty','signup_started','signup_completed','signin_completed','action_error','click','scroll_depth','chapter_finished'));
