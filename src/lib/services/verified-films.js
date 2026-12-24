// Edition-specific published source links. Never trust uploader licence or title labels alone.
// All URLs here are award/owner/institution records: no scraped links, no proxies, no media requests.
// These records deliberately link out because an exact standalone soundtrack/embedding permission
// could not be established. A new edition must have documented rights before adding a player.
const locCollection = 'https://www.loc.gov/free-to-use/public-domain-films-from-the-national-film-registry/';
const common = { embedUrl: null, thumbnail: null, downloads: 0, language: 'English intertitles', sound: null };
const loc = (id, title, year, runtime, genres, creator, evidenceUrl, overview, edition) => ({
  ...common, id, source: 'loc', title, year, runtime, genres, creator, overview, edition,
  providerName: 'Library of Congress', form: year === 1920 || year >= 1938 ? 'Feature film' : 'Short film', sourceUrl: evidenceUrl, rightsEvidence: locCollection,
  license: { label: 'Public-domain original', short: 'Public domain', url: locCollection, kind: 'pd' },
  rightsNote: 'The Library of Congress includes the original work in its public-domain registry collection. The source page supplies item-level rights details; restoration, newly composed soundtracks, and local rights are not presumed cleared for embedding.',
});
export const VERIFIED_FILMS = [
  loc('loc-within-our-gates', 'Within Our Gates', 1920, 78, ['Drama', 'Silent'], 'Oscar Micheaux', 'https://www.loc.gov/item/2024600507/', 'A historical silent feature about a teacher seeking support for a school.', '1993 restored silent viewing copy (reconstructed intertitles); external only.'),
  loc('loc-great-train-robbery','The Great Train Robbery',1903, null,['Western','Silent','Crime'],'Edwin S. Porter / Edison Manufacturing Company','https://www.loc.gov/item/00694220/','An early narrative Western from the Edison collection.','Original 1903 work; official Library viewing page; external only.'),
  loc('loc-may-irwin-kiss','May Irwin Kiss',1896,null,['Silent'],'Edison Manufacturing Company','https://www.loc.gov/item/00694131/','A short early motion picture preserved by the Library of Congress.','Original 1896 work; external only.'),
  loc('loc-the-hitch-hiker','The Hitch-Hiker',1953,null,['Crime','Film Noir'],'Ida Lupino','https://www.loc.gov/item/2023602025/','A film noir about two travelers whose journey takes a dangerous turn.','Official Library screening-room feature; external only.'),
  loc('loc-under-western-stars','Under Western Stars',1938,null,['Western'],'Republic Pictures','https://www.loc.gov/item/mbrs02023537/','A classic Western preserved in the National Film Registry.','Official Library screening-room feature; external only.'),
  { ...common, id:'youtube-big-buck-bunny', source:'youtube', title:'Big Buck Bunny',year:2008,runtime:10,genres:['Animation','Comedy'],creator:'Blender Foundation / Peach Project',language:null,providerName:'Blender (official YouTube channel)',form:'Short film',overview:'An animated short about a rabbit and three troublesome woodland neighbors.',edition:'Original 2008 official complete short film; external only.',sourceUrl:'https://www.youtube.com/watch?v=YE7VzlLtp-4', rightsEvidence:'https://studio.blender.org/projects/big-buck-bunny/', license:{label:'Creative Commons Attribution (publisher statement)',short:'CC BY',url:'https://www.youtube.com/watch?v=YE7VzlLtp-4',kind:'cc'},rightsNote:'The verified Blender channel identifies the original full film as Creative Commons Attribution. Playback stays on the rights holder’s official upload; no separate licence for embedded music is assumed.'},
  { ...common,id:'youtube-tears-of-steel',source:'youtube',title:'Tears of Steel',year:2012,runtime:12,genres:['Sci-Fi','Adventure'],creator:'Blender Institute / Ian Hubert',language:'English',providerName:'Blender (official YouTube channel)',form:'Short film',overview:'An open VFX science-fiction short.',edition:'Complete original 2012 Blender upload; external only.',sourceUrl:'https://www.youtube.com/watch?v=R6MlUcmOul8',rightsEvidence:'https://www.youtube.com/watch?v=R6MlUcmOul8',license:{label:'CC BY 3.0',short:'CC BY 3.0',url:'https://creativecommons.org/licenses/by/3.0/',kind:'cc'},rightsNote:'The verified Blender channel states that the film and raw production material were released under CC BY 3.0. Source-hosted external playback only.'},
  { ...common,id:'youtube-spring',source:'youtube',title:'Spring',year:2019,runtime:8,genres:['Animation','Adventure'],creator:'Blender Animation Studio / Andy Goralczyk',language:null,providerName:'Blender (official YouTube channel)',form:'Short film',overview:'A shepherd girl and her dog encounter ancient spirits.',edition:'Complete 2019 Blender open movie; external only.',sourceUrl:'https://www.youtube.com/watch?v=WhWc3b3KhnY',rightsEvidence:'https://studio.blender.org/projects/spring/pages/about/',license:{label:'CC BY 4.0',short:'CC BY 4.0',url:'https://creativecommons.org/licenses/by/4.0/',kind:'cc'},rightsNote:'Blender Studio identifies Spring as CC BY 4.0. Source-hosted external playback only.'},
];
const tags = {silent:'Silent','sci-fi':'Sci-Fi',noir:'Film Noir'};
const key = (v) => String(v??'').toLowerCase().replace(/[^a-z0-9]/g,'');
export function matchVerifiedFilm(title, year) {
  if (!title || !Number.isInteger(Number(year))) return null;
  return VERIFIED_FILMS.find(f => key(f.title)===key(title) && f.year===Number(year)) || null;
}
export function filterVerifiedFilms({q='',genre='',era='',sort='popular',page=1}={}) {
  const terms = String(q).trim().toLowerCase().split(/\s+/).filter(Boolean);
  let rows = VERIFIED_FILMS.filter(f => {
    const words = [f.title,f.creator,f.overview,f.providerName,...f.genres].join(' ').toLowerCase();
    return terms.every(t=>words.includes(t)) && (!genre || f.genres.some(g=>g.toLowerCase()===(tags[genre]||genre).toLowerCase())) &&
      (!era || (era==='classic' ? f.year<1978 : f.year>=1978));
  });
  if(sort==='newest') rows.sort((a,b)=>b.year-a.year);
  if(sort==='oldest') rows.sort((a,b)=>a.year-b.year);
  if(sort==='title') rows.sort((a,b)=>a.title.localeCompare(b.title));
  return { page, totalPages: Math.max(1,Math.ceil(rows.length/24)), totalResults: rows.length, results:rows.slice((page-1)*24,page*24) };
}
