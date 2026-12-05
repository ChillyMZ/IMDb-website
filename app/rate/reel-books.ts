import catalogue from '../books/catalogue.json';
import reel from './reel-books.json';
// The books in this week's Reels, in posting order. Edit reel-books.json (book slugs from /books/<slug>/).
// A slug that isn't in the catalogue at build time is skipped, so a typo can't break the deploy.
export type ReelBook=(typeof catalogue)[number];
export const reelWeek=reel.week;
export const reelBooks:ReelBook[]=reel.books.map(s=>catalogue.find(b=>b.slug===s)).filter((b):b is ReelBook=>!!b);
