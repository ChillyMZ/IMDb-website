// Rank exact matches before nearby spellings; never match unrelated short queries.
const normalize=(text:string)=>text.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
export function editDistance(a:string,b:string):number{
 const matrix=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0));
 for(let i=0;i<=a.length;i++)matrix[i][0]=i;for(let j=0;j<=b.length;j++)matrix[0][j]=j;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
  matrix[i][j]=Math.min(matrix[i-1][j]+1,matrix[i][j-1]+1,matrix[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
  if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])matrix[i][j]=Math.min(matrix[i][j],matrix[i-2][j-2]+1);
 }return matrix[a.length][b.length];
}
const allowance=(length:number)=>length<4?0:length<8?1:2;
export function searchRank(query:string,title:string,author:string):number|null{
 const q=normalize(query),t=normalize(title),a=normalize(author);if(!q)return 0;
 if(q===t||q===a)return 0;if(t.includes(q)||a.includes(q))return 1;
 const compact=q.replace(/ /g,''),titleCompact=t.replace(/ /g,'');
 if(compact===titleCompact)return 1;
 if(compact.length>=5&&Math.abs(compact.length-titleCompact.length)<=allowance(compact.length)&&editDistance(compact,titleCompact)<=allowance(compact.length))return 2+editDistance(compact,titleCompact)/compact.length;
 const words=(t+' '+a).split(' '),tokens=q.split(' ');let total=0;
 for(const token of tokens){let best=Infinity;
  for(const word of words){
   if(word===token){best=0;break}
   if(token.length>=2&&word.startsWith(token)){best=Math.min(best,.1);continue}
   const allowed=allowance(token.length);if(!allowed||Math.abs(token.length-word.length)>allowed)continue;
   const distance=editDistance(token,word);if(distance<=allowed)best=Math.min(best,distance/token.length);
  }
  if(!Number.isFinite(best))return null;total+=best;
 }return 2+total/tokens.length;
}

// Series names readers search for that aren't in the book title ("percy jackson", "red rising"...).
// Keyed by lower-case title; matched like an extra author line.
const SERIES:Record<string,string>={};
const add=(series:string,titles:string[])=>{for(const t of titles)SERIES[t.toLowerCase()]=(SERIES[t.toLowerCase()]?SERIES[t.toLowerCase()]+' ':'')+series};
add('Percy Jackson and the Olympians',['The Lightning Thief','The Sea of Monsters',"The Titan's Curse",'The Battle of the Labyrinth','The Last Olympian']);
add('Red Rising saga',['Red Rising','Golden Son','Morning Star','Iron Gold','Dark Age','Light Bringer']);
add('Dungeon Crawler Carl',["Carl's Doomsday Scenario","The Dungeon Anarchist's Cookbook",'The Gate of the Feral Gods','The Butcher\'s Masquerade']);
add('Stormlight Archive',['The Way of Kings','Words of Radiance','Oathbringer','Rhythm of War','Wind and Truth']);
add('Mistborn',['Mistborn: The Final Empire','The Well of Ascension','The Hero of Ages']);
add('Cosmere Brandon Sanderson',['Elantris','Warbreaker']);
add('A Song of Ice and Fire Game of Thrones',['A Clash of Kings','A Storm of Swords','A Feast for Crows','A Dance with Dragons']);
add('The Hunger Games',['Catching Fire','Mockingjay','The Ballad of Songbirds and Snakes','Sunrise on the Reaping']);
add('ACOTAR',['A Court of Thorns and Roses','A Court of Mist and Fury','A Court of Wings and Ruin','A Court of Frost and Starlight']);
add('The Empyrean',['Fourth Wing','Iron Flame','Onyx Storm']);
add('The Wheel of Time',['The Eye of the World','The Shadow Rising','The Fires of Heaven','A Crown of Swords']);
add('Lord of the Rings LOTR',['The Fellowship of the Ring','The Two Towers','The Return of the King','The Hobbit']);
add('Chronicles of Narnia',["The Magician's Nephew",'The Lion, the Witch and the Wardrobe','The Horse and His Boy','Prince Caspian','The Voyage of the Dawn Treader','The Silver Chair','The Last Battle']);
add('Earthsea',['A Wizard of Earthsea','The Tombs of Atuan']);
add('Six of Crows Grishaverse',['Crooked Kingdom']);
add('Grishaverse Shadow and Bone',['Six of Crows','Crooked Kingdom']);
add('Kingkiller Chronicle',['The Name of the Wind']);
add('The Folk of the Air',['The Cruel Prince']);
add('Hierarchy',['The Will of the Many','The Strength of the Few']);
add('Alice in Wonderland',["Through the Looking-Glass","Alice's Adventures in Wonderland"]);
add('Sun Eater',['Empire of Silence']);
add('Malazan Book of the Fallen',['Gardens of the Moon']);
add('The First Law',['The Blade Itself','Before They Are Hanged','Last Argument of Kings']);
add('Liveship Traders Realm of the Elderlings',['Ship of Magic','The Mad Ship','Ship of Destiny']);
add('Green Bone saga',['Jade City']);
add('Broken Earth',['The Fifth Season']);
add('Remembrance of Earth\'s Past',['The Three-Body Problem']);
add('Poppy War',['The Poppy War']);
add('Throne of Glass',['Throne of Glass']);
add('Shadow Slave',['Shadow Slave, Book 1: Child of Shadows']);
add('Harry Potter',['Harry Potter and the Chamber of Secrets']);
add('El camino de los reyes',['The Way of Kings']);
add('The Faithful and the Fallen',['Malice']);
add('Farseer Realm of the Elderlings',["Assassin's Apprentice"]);
add('Dorian Gray',['The Picture of Dorian Gray']);
add('The Witcher Geralt',['Blood of Elves','Baptism of Fire','The Last Wish']);
add('Stephen King',['It','The Shining','The Stand','Pet Sematary','’Salem’s Lot','11/22/63']);
export function seriesOf(title:string){return SERIES[title.normalize('NFKC').toLowerCase().trim()]||''}
