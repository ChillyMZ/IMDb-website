-- Owner replies to appeals: the reply text and when the appeal was decided (drives the reader's notification).
alter table chillymz.moderation_cases add column if not exists appeal_reply text not null default '';
alter table chillymz.moderation_cases add column if not exists appeal_decided text not null default '';
create index if not exists moderation_cases_author_decided on chillymz.moderation_cases(author,appeal_decided);
