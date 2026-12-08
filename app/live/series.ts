// Series and reading order, for "next in series" recommendations. Titles must match the catalogue.
export const SERIES:{name:string;books:string[]}[]=[
 {name:'Red Rising',books:['Red Rising','Golden Son','Morning Star','Iron Gold','Dark Age','Light Bringer']},
 {name:'Dungeon Crawler Carl',books:['Dungeon Crawler Carl',"Carl's Doomsday Scenario","The Dungeon Anarchist's Cookbook",'The Gate of the Feral Gods',"The Butcher's Masquerade",'The Eye of the Bedlam Bride','This Inevitable Ruin','A Parade of Horribles']},
 {name:'The First Law',books:['The Blade Itself','Before They Are Hanged','Last Argument of Kings']},
 {name:'Liveship Traders',books:['Ship of Magic','The Mad Ship','Ship of Destiny']},
 {name:'Harry Potter',books:["Harry Potter and the Philosopher's Stone",'Harry Potter and the Chamber of Secrets','Harry Potter and the Prisoner of Azkaban','Harry Potter and the Goblet of Fire','Harry Potter and the Order of the Phoenix','Harry Potter and the Half-Blood Prince','Harry Potter and the Deathly Hallows']},
 {name:'A Song of Ice and Fire',books:['A Game of Thrones','A Clash of Kings','A Storm of Swords','A Feast for Crows','A Dance with Dragons']},
 {name:'The Hunger Games',books:['The Hunger Games','Catching Fire','Mockingjay']},
 {name:'Percy Jackson',books:['The Lightning Thief','The Sea of Monsters',"The Titan's Curse",'The Battle of the Labyrinth','The Last Olympian']},
 {name:'The Stormlight Archive',books:['The Way of Kings','Words of Radiance','Oathbringer','Rhythm of War','Wind and Truth']},
 {name:'Mistborn',books:['Mistborn: The Final Empire','The Well of Ascension','The Hero of Ages']},
 {name:'ACOTAR',books:['A Court of Thorns and Roses','A Court of Mist and Fury','A Court of Wings and Ruin','A Court of Frost and Starlight']},
 {name:'The Empyrean',books:['Fourth Wing','Iron Flame','Onyx Storm']},
 {name:'The Wheel of Time',books:['The Eye of the World','The Shadow Rising','The Fires of Heaven','A Crown of Swords']},
 {name:'The Lord of the Rings',books:['The Fellowship of the Ring','The Two Towers','The Return of the King']},
 {name:'Six of Crows',books:['Six of Crows','Crooked Kingdom']},
 {name:'Earthsea',books:['A Wizard of Earthsea','The Tombs of Atuan']},
 {name:'Hierarchy',books:['The Will of the Many','The Strength of the Few']},
 {name:'Narnia',books:["The Magician's Nephew",'The Lion, the Witch and the Wardrobe','The Horse and His Boy','Prince Caspian','The Voyage of the Dawn Treader','The Silver Chair','The Last Battle']},
];
const norm=(t:string)=>t.normalize('NFKC').replace(/[’']/g,"'").toLowerCase().trim();
export function seriesOf(title:string){const t=norm(title);for(const s of SERIES){const i=s.books.findIndex(b=>norm(b)===t);if(i>=0)return {series:s.name,index:i,books:s.books}}return null}
export function nextInSeries(title:string){const s=seriesOf(title);return s&&s.index+1<s.books.length?{series:s.series,title:s.books[s.index+1],number:s.index+2}:null}
