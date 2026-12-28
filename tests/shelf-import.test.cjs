const {test}=require('node:test');const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const m={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('app/live/shelf-import.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports:m});
const J=x=>JSON.parse(JSON.stringify(x));
const GR='Book Id,Title,Author,Author l-f,My Rating,Date Read,Date Added,Bookshelves,Exclusive Shelf\n'+
 '1,"The Way of Kings (The Stormlight Archive, #1)",Brandon Sanderson,"Sanderson, Brandon",5,2023/05/14,2023/01/02,,read\n'+
 '2,"Empire of Silence (The Sun Eater, #1)",Christopher Ruocchio,"Ruocchio, Christopher",0,,2024/02/03,,to-read\n'+
 '3,"A Book, With ""Quotes""",Someone Else,"Else, Someone",0,,2024/02/03,,currently-reading\n'+
 '4,The Idiot,Fyodor Dostoevsky,"Dostoevsky, Fyodor",0,,2024/02/03,,favourites\n';
const SG='Title,Authors,Contributors,ISBN/UID,Format,Read Status,Date Added,Last Date Read,Dates Read,Read Count\n'+
 'Lonesome Dove,Larry McMurtry,,123,paperback,did-not-finish,2024/03/01,,,0\n'+
 'Shadows Upon Time,"Christopher Ruocchio, Someone",,,digital,read,2025/12/01,2025/12/20,,1\n';
const books=[{id:'wok',title:'The Way of Kings',author:'Brandon Sanderson',status:'approved'},{id:'eos',title:'Empire of Silence',author:'Christopher Ruocchio',status:'approved'},{id:'ld',title:'Lonesome Dove',author:'Larry McMurtry',status:'approved'},{id:'sut',title:'Shadows Upon Time',author:'Christopher Ruocchio',status:'approved'},{id:'idiot',title:'The Idiot',author:'Fyodor Dostoyevsky',status:'approved'},{id:'p',title:'The Way of Kings',author:'Someone Else',status:'pending'}];
test('parses quoted CSV fields with commas and doubled quotes',()=>{const t=m.parseCsv(GR);assert.equal(t[3][1],'A Book, With "Quotes"');assert.equal(t.length,5)});
test('detects the source from the header',()=>{assert.equal(m.detectSource(m.parseCsv(GR)[0]),'goodreads');assert.equal(m.detectSource(m.parseCsv(SG)[0]),'storygraph');assert.equal(m.detectSource(['a','b']),null)});
test('Goodreads shelves map and custom shelves are skipped',()=>{const r=m.importRows(m.parseCsv(GR),'goodreads');assert.deepEqual(J(r.map(x=>x.shelf)),['finished','want','reading']);assert.equal(r[0].date.slice(0,10),'2023-05-14')});
test('StoryGraph statuses and first author',()=>{const r=m.importRows(m.parseCsv(SG),'storygraph');assert.deepEqual(J(r.map(x=>[x.shelf,x.author])),[['dnf','Larry McMurtry'],['finished','Christopher Ruocchio']]);assert.equal(r[1].date.slice(0,10),'2025-12-20')});
test('matches series-tagged titles by title and surname, skips pending books',()=>{const r=m.matchRows(m.importRows(m.parseCsv(GR),'goodreads'),books);assert.deepEqual(J(r.matched.map(x=>x.book.id)),['wok','eos']);assert.equal(r.missing.length,1)});
test('a different author with the same title is not matched',()=>{const r=m.matchRows([{title:'The Idiot',author:'Elif Batuman',shelf:'want',date:''}],books);assert.equal(r.matched.length,0)});
test('small surname spelling differences still match',()=>{const r=m.matchRows([{title:'The Idiot',author:'Fyodor Dostoevsky',shelf:'want',date:''}],books);assert.equal(r.matched[0].book.id,'idiot')});
