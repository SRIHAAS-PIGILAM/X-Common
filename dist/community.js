import {avatarIds,validAvatar,avatarMarkup} from './avatar.js';
import {th as messageHTML,escapeHTML as escapeMessage,setText,html as localHTML,setMessage} from './i18n.js';
import { campusEvents, campusClubs, learningResources, roadmaps, editorialNotes } from './community-data.js';
import { catalogue as creatorCatalogue, httpsURL } from './discovery-data.js';

const messageSpan=(id,params={})=>`<span data-i18n="${escapeMessage(id)}" data-i18n-params="${escapeMessage(JSON.stringify(params))}">${messageHTML(id,params)}</span>`;
const ui = { campusTab:'discover', eventFilter:'All', clubFilter:'All', feed:'noticeboard', resourceFilter:'All', resourceSearch:'', savedFilter:'All', offline:null, showAllDrafts:false, deletedDraft:null, settingsOpen:false };
let uiIdentity='';
function resetUIForAccount(ctx){const identity=String(ctx.state.role||'')+':'+String(ctx.state.profile?.email||'');if(uiIdentity!==identity){Object.assign(ui,{campusTab:'discover',eventFilter:'All',clubFilter:'All',feed:'noticeboard',resourceFilter:'All',resourceSearch:'',savedFilter:'All',offline:null,showAllDrafts:false,deletedDraft:null,settingsOpen:false});uiIdentity=identity;}}
const list = (ctx,key) => {
  const value=ctx.read(key,[]),rows=Array.isArray(value)?value.filter(x=>x&&typeof x==='object'&&!Array.isArray(x)):[];
  if(key==='campus-drafts')return rows.filter(x=>typeof x.id==='string'&&typeof x.text==='string').map(x=>({...x,text:x.text.slice(0,1500),kind:typeof x.kind==='string'?x.kind.slice(0,80):'Campus note'}));
  if(key==='personal-goals')return rows.filter(x=>typeof x.id==='string'&&typeof x.title==='string').map(x=>({...x,title:x.title.slice(0,120),done:x.done===true}));
  return rows;
};
const routePart = value => String(value||'').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,100);
const campusTabs = ['discover','events','clubs','community','deals'];
const eventFilters = ['All','Arts','Social','Skills','Sports'];
const clubFilters = ['All','Creative','Social','Books','Skills','Arts','Ideas'];
const dataDefaults = {saved:[], 'personal-goals':[], 'roadmap-progress':{}, 'campus-drafts':[], 'followed-clubs':[], 'campus-vote':'', 'campus-reactions':[], 'report-drafts':[], activity:[], notes:'', tasks:[], 'focus-state':{duration:1500,remaining:1500,running:false,end:0}, 'stopwatch-state':{elapsed:0,started:0,running:false,laps:[]}, 'game-best-2048':0, 'game-best-snake':0, 'game-best-memory':0, 'game-best-sequence':0, 'creator-submissions':[], 'founder-contact':{}, 'support-draft':{}, partnerDraft:'', feedbackDraft:'', notifications:[]};
const h = (ctx, value) => ctx.esc(['string','number','boolean'].includes(typeof value)?value:'');
const ico = (ctx, name) => ctx.icon(name);
const checked = value => value ? 'checked' : '';
const selected = (value, actual) => value === actual ? 'selected' : '';
const badge = (ctx, text, tone='') => `<span class="cm-badge ${tone}">${h(ctx,text)}</span>`;
const savedIcon = (ctx, type, id) => ico(ctx,ctx.isSaved(type,id)?'check':'bookmark');
const progress = (ctx, map) => {
  const all=ctx.read('roadmap-progress',{});
  const values=Array.isArray(all[map.id])?all[map.id]:[];
  const count=map.steps.filter((_,i)=>values.includes(i)).length;
  return { count, total:map.steps.length, percent:Math.round(count/map.steps.length*100), values };
};
const sectionHead = (ctx, eyebrow, title, action='') => `<div class="cm-section-head"><div>${eyebrow?`<p class="eyebrow">${h(ctx,eyebrow)}</p>`:''}<h2>${h(ctx,title)}</h2></div>${action}</div>`;
const chips = (values,current,action) => `<div class="cm-chips">${values.map(value=>`<button type="button" class="chip ${current===value?'active':''}" data-cm-action="${action}" data-value="${value}" aria-pressed="${current===value}">${value}</button>`).join('')}</div>`;

function eventCard(ctx, event, featured=false) {
  return `<article class="cm-event-card ${featured?'cm-feature-event':''}"><button type="button" class="cm-event-art cm-tone-${h(ctx,event.color||'lilac')}" data-cm-action="event-detail" data-id="${h(ctx,event.id)}" aria-label="View ${h(ctx,event.title)}"><span class="cm-art-top">${h(ctx,event.category)}</span><span class="cm-event-art-title">${h(ctx,event.title)}</span><span class="cm-art-icon">${ico(ctx,event.icon||'calendar')}</span><span class="cm-art-footer">${h(ctx,event.dateLabel||event.duration||'Details from the organiser')}</span></button><div class="cm-event-copy"><div><h3><button data-cm-action="event-detail" data-id="${h(ctx,event.id)}">${h(ctx,event.title)}</button></h3><p>${h(ctx,event.description)}</p></div><button type="button" class="cm-icon-button ${ctx.isSaved('event',event.id)?'is-saved':''}" data-cm-action="save-event" data-id="${h(ctx,event.id)}" aria-label="${ctx.isSaved('event',event.id)?'Unsave':'Save'} ${h(ctx,event.title)}" aria-pressed="${ctx.isSaved('event',event.id)}">${savedIcon(ctx,'event',event.id)}</button></div><div class="cm-event-meta"><span>${h(ctx,event.host)}</span><span>${h(ctx,event.location||'')}</span></div></article>`;
}

function clubCard(ctx, club) {
  const following=ctx.read('followed-clubs',[]).includes(club.id);
  return `<article class="cm-club-card"><div class="cm-club-icon cm-tone-${h(ctx,club.color||'lilac')}">${ico(ctx,club.icon||'campus')}</div><span class="cm-club-topic">${h(ctx,club.topic)}</span><h3>${h(ctx,club.title)}</h3><p>${h(ctx,club.description)}</p><button class="button secondary small" data-cm-action="follow-club" data-id="${h(ctx,club.id)}" aria-pressed="${following}">${following?'Following':'Follow club'}</button></article>`;
}

function campusHero(ctx) {
  return `<header class="cm-campus-heading"><div><p class="eyebrow">YOUR CAMPUS</p><h1>${h(ctx,ctx.browseCampus || ctx.state.campus || 'Your campus')}.<br><span>Better together.</span></h1><p>Plans, people and possibilities.</p></div><button class="cm-campus-emblem" data-cm-action="campus-tab" data-value="clubs" aria-label="Find your campus circle"><span>c.</span><i>${ico(ctx,'sparkles')}</i><b data-i18n="campus.emblem">Find your people</b></button></header><nav class="cm-subnav" aria-label="Campus sections">${[['discover','Discover'],['events','Events'],['clubs','Clubs'],['community','Community'],['deals','Student offers']].map(([id,label])=>`<button type="button" class="${ui.campusTab===id?'active':''}" data-cm-action="campus-tab" data-value="${id}" aria-pressed="${ui.campusTab===id}">${label}</button>`).join('')}</nav>`;
}

function campusDiscover(ctx) {
  const vote=ctx.read('campus-vote','');
  const featured=campusEvents[0];
  return `<div class="cm-campus-feature-grid"><div>${featured?eventCard(ctx,featured,true):`<article class="cm-campus-welcome cm-tone-coral"><span class="cm-welcome-icon">${ico(ctx,'calendar')}</span><h2 data-i18n="campus.intro">Your next campus moment starts with an idea.</h2><p>No upcoming events have been added yet.</p><button class="button" data-cm-action="compose" data-kind="Event idea">Draft an event idea</button><span class="cm-welcome-art" aria-hidden="true">✳</span></article>`}</div><aside class="cm-discovery-stack"><div class="cm-find-people cm-tone-lilac"><span class="cm-circle-art" aria-hidden="true"><i></i><i></i><i></i></span><h2 data-i18n="campus.clubs">Find your kind of people.</h2><p>Start with something you love.</p><button class="button" data-cm-action="campus-tab" data-value="clubs">Explore clubs</button></div><div class="cm-quick-campus"><span class="cm-small-icon">${ico(ctx,'message')}</span><div><h3>A thought worth keeping?</h3><p>Your private draft desk.</p></div><button class="cm-icon-button" data-cm-action="compose" aria-label="Write a campus draft">${ico(ctx,'plus')}</button></div></aside></div>
  ${campusEvents.length>1?`<section class="cm-section">${sectionHead(ctx,'','Around campus',`<button class="button ghost small" data-cm-action="campus-tab" data-value="events">All events</button>`)}<div class="cm-event-grid">${campusEvents.slice(1,4).map(x=>eventCard(ctx,x)).join('')}</div></section>`:''}
  ${ctx.sponsor('banner')}
  <section class="cm-section">${sectionHead(ctx,'','Your next circle',`<button class="button ghost small" data-cm-action="campus-tab" data-value="clubs">Explore clubs</button>`)}${campusClubs.length?`<div class="cm-club-grid">${campusClubs.slice(0,4).map(x=>clubCard(ctx,x)).join('')}</div>`:`<div class="cm-interests-grid">${[['Creative','image','lilac'],['Social','play','lime'],['Skills','tools','blue'],['Arts','music','coral']].map(([topic,ic,tone])=>`<button class="cm-interest-link" data-cm-action="club-filter" data-value="${topic}"><span class="cm-tone-${tone}">${ico(ctx,ic)}</span><strong>${topic}</strong></button>`).join('')}</div><p class="cm-muted-note">Club listings will appear as your campus joins.</p>`}</section>
  <section class="cm-campus-bottom"><article class="cm-poll-card"><p class="eyebrow">YOUR WISHLIST</p><h2>What sounds like a good evening?</h2><div class="cm-poll-options">${['A game night','An open mic','A maker meetup'].map(x=>`<button class="${vote===x?'selected':''}" data-cm-action="campus-vote" data-value="${x}" aria-pressed="${vote===x}"><span>${x}</span>${ico(ctx,vote===x?'check':'plus')}</button>`).join('')}</div><small>Your choice is saved privately.</small></article><article class="cm-community-invite"><span class="cm-small-icon">${ico(ctx,'message')}</span><h2>The common room.</h2><p>A space for campus conversations.</p><button class="button lime" data-cm-action="campus-tab" data-value="community">Open community</button></article></section>`;
}

function campusEventsPage(ctx) {
  const events=campusEvents.filter(x=>ui.eventFilter==='All'||x.category===ui.eventFilter);
  return `<section class="cm-section cm-section-first">${sectionHead(ctx,'','Find your next plan',`<button class="button secondary" data-cm-action="compose" data-kind="Event idea">Draft an idea</button>`)}${chips(eventFilters,ui.eventFilter,'event-filter')}${events.length?`<div class="cm-event-grid">${events.map(x=>eventCard(ctx,x)).join('')}</div>`:`<div class="cm-list-empty"><span>${ico(ctx,'calendar')}</span><h3>${ui.eventFilter==='All'?'No events announced yet.':'No '+h(ctx,ui.eventFilter.toLowerCase())+' events yet.'}</h3><p>Keep an idea ready for your next free evening.</p><button class="button secondary" data-cm-action="compose" data-kind="Event idea">Start a private draft</button></div>`}</section>${ctx.sponsor('banner')}`;
}

function campusClubsPage(ctx) {
  const clubs=campusClubs.filter(x=>ui.clubFilter==='All'||x.topic===ui.clubFilter);
  return `<section class="cm-section cm-section-first">${sectionHead(ctx,'','Find a circle that fits',`<button class="button secondary" data-cm-action="compose" data-kind="Club idea">Draft a club idea</button>`)}${chips(clubFilters,ui.clubFilter,'club-filter')}${clubs.length?`<div class="cm-club-grid cm-club-grid-wide">${clubs.map(x=>clubCard(ctx,x)).join('')}</div>`:`<div class="cm-list-empty"><span>${ico(ctx,'campus')}</span><h3>${ui.clubFilter==='All'?'Your campus circles are taking shape.':'A '+h(ctx,ui.clubFilter.toLowerCase())+' circle could start here.'}</h3><p>No club listings have been added in this category.</p><button class="button secondary" data-cm-action="compose" data-kind="Club idea">Keep a club idea</button></div>`}</section>${ctx.sponsor('banner')}`;
}

function communityFeed(ctx) {
  const privateView=ui.feed==='confessions';
  return `<section class="cm-section cm-section-first" ${privateView?'data-private-view="true"':''}>${sectionHead(ctx,'','The common room',`<button class="button" data-cm-action="compose" data-kind="${privateView?'Confession':'Campus note'}">Write a draft</button>`)}<div class="cm-chips"><button class="chip ${!privateView?'active':''}" data-cm-action="feed-tab" data-value="noticeboard" aria-pressed="${!privateView}">Noticeboard</button><button class="chip ${privateView?'active':''}" data-cm-action="feed-tab" data-value="confessions" aria-pressed="${privateView}">Confessions ${ico(ctx,'lock')}</button></div><div class="cm-feed-layout"><div class="cm-list-empty"><span>${ico(ctx,privateView?'lock':'message')}</span><h3>${privateView?'A little room for your thoughts.':'No campus posts yet.'}</h3><p>${privateView?'Confessions are not open for publishing yet. You can keep a private draft.':'Keep your ideas ready while your campus community takes shape.'}</p><button class="button secondary" data-cm-action="compose" data-kind="${privateView?'Confession':'Campus note'}">Start a private draft</button></div><aside class="cm-feed-aside"><div class="cm-community-guidelines"><h3>Make room for each other.</h3><ul><li>Keep private information private.</li><li>Share ideas without targeting people.</li><li>Respect the people behind every post.</li></ul><a class="button secondary small" href="#legal/community" data-nav="legal/community">Community guidelines</a></div><div class="cm-draft-card"><span>${ico(ctx,'book')}</span><h3>Your draft desk.</h3><p>Private notes, ready when you are.</p><a href="#you/drafts" data-nav="you/drafts" class="button ghost small">Open drafts</a></div></aside></div></section>`;
}

function campusDeals(ctx) {
  return `<section class="cm-section cm-section-first">${sectionHead(ctx,'','Student offers')}<div class="cm-list-empty cm-offers-empty"><span>${ico(ctx,'sparkles')}</span><h3>A good deal is worth waiting for.</h3><p>No student offers are available for this campus yet.</p><a class="button secondary" href="#partner" data-nav="partner">Partner with COMMON</a></div></section>`;
}

function renderCampus(ctx) {
  const parts=String(ctx.id||'discover').split('_');
  if(parts[0]==='confessions'){ui.campusTab='community';ui.feed='confessions';}
  else if(campusTabs.includes(parts[0])){ui.campusTab=parts[0];if(parts[0]==='community')ui.feed='noticeboard';}
  if(ui.campusTab==='events')ui.eventFilter=eventFilters.find(x=>x.toLowerCase()===parts[1])||'All';
  if(ui.campusTab==='clubs')ui.clubFilter=clubFilters.find(x=>x.toLowerCase()===parts[1])||'All';
  const content={discover:campusDiscover,events:campusEventsPage,clubs:campusClubsPage,community:communityFeed,deals:campusDeals}[ui.campusTab]||campusDiscover;
  return `<div class="cm-page cm-campus">${campusHero(ctx)}${content(ctx)}</div>`;
}

function roadmapCard(ctx,map) {
  const p=progress(ctx,map);
  return `<article class="cm-roadmap-card"><a href="#roadmap/${map.id}" data-nav="roadmap/${map.id}" class="cm-map-art cm-tone-${map.color}" aria-label="Explore ${h(ctx,map.short)}"><span class="cm-map-symbol">${ico(ctx,map.icon)}</span><span class="cm-map-line" aria-hidden="true"><i></i><i></i><i></i></span><span class="cm-map-art-label">MAKE A START</span></a><div class="cm-map-body"><div class="cm-map-meta"><span>${h(ctx,map.category)}</span><button class="cm-icon-button ${ctx.isSaved('roadmap',map.id)?'is-saved':''}" data-cm-action="save-roadmap" data-id="${map.id}" aria-label="${ctx.isSaved('roadmap',map.id)?'Unsave':'Save'} ${h(ctx,map.short)}" aria-pressed="${ctx.isSaved('roadmap',map.id)}">${savedIcon(ctx,'roadmap',map.id)}</button></div><h3><a href="#roadmap/${map.id}" data-nav="roadmap/${map.id}">${h(ctx,map.title)}</a></h3><p>${h(ctx,map.description)}</p><div class="cm-map-progress"><div>${messageSpan('community.roadmapProgress',{done:p.count,total:p.total})}<strong>${p.percent}%</strong></div><progress max="${p.total}" value="${p.count}" aria-label="Progress in ${h(ctx,map.short)}"></progress></div><a href="#roadmap/${map.id}" data-nav="roadmap/${map.id}" class="button secondary">${p.count?'Continue':'Explore roadmap'}</a><small>${h(ctx,map.pace)}</small></div></article>`;
}

function resourceList(ctx) {
  const term=ui.resourceSearch.trim().toLocaleLowerCase();
  const list=learningResources.filter(r=>(ui.resourceFilter==='All'||r.category===ui.resourceFilter)&&(!term||`${r.title} ${r.provider} ${r.description} ${r.category}`.toLocaleLowerCase().includes(term)));
  return `<p class="cm-result-count" role="status">${messageSpan('community.resourceCount',{count:list.length})}</p><div class="cm-resource-grid">${list.length?list.map(r=>`<article class="cm-resource-card"><div class="cm-resource-top"><span class="cm-provider-mark cm-tone-${r.color}" aria-hidden="true">${h(ctx,r.provider.charAt(0))}</span><span>${h(ctx,r.provider)}<small>${h(ctx,r.format)}</small></span><button class="cm-icon-button ${ctx.isSaved('resource',r.id)?'is-saved':''}" data-cm-action="save-resource" data-id="${r.id}" aria-label="${ctx.isSaved('resource',r.id)?'Unsave':'Save'} ${h(ctx,r.title)}" aria-pressed="${ctx.isSaved('resource',r.id)}">${savedIcon(ctx,'resource',r.id)}</button></div><h3>${h(ctx,r.title)}</h3><p>${h(ctx,r.description)}</p><div class="cm-resource-bottom">${badge(ctx,r.category)}<a href="${r.url}" target="_blank" rel="noopener" data-cm-resource="${r.id}">Explore resource</a></div></article>`).join(''):`<div class="empty cm-empty"><h3>No resource matches yet.</h3><p>Try a different topic or clear the filters.</p><button class="button secondary" data-cm-action="clear-resources">Clear filters</button></div>`}</div>`;
}

function renderEducation(ctx) {
  const active=roadmaps.find(map=>{const p=progress(ctx,map);return p.count>0&&p.count<p.total;});
  return `<div class="cm-page cm-education"><header class="cm-education-hero"><div><p class="eyebrow">EDUCATION</p><h1><strong data-i18n="education.hero.lead">Big possibilities.</strong><br><span data-i18n="education.hero.tail">Small next steps.</span></h1><p>Find a direction. Make something. Keep going.</p><div class="cm-hero-actions"><button class="button lime" data-cm-action="scroll-roadmaps">Find your roadmap</button><button class="button secondary" data-cm-action="scroll-resources">Explore resources</button></div></div><button type="button" class="cm-route-art" data-cm-action="scroll-roadmaps" aria-label="Explore your next roadmap"><span class="cm-route-sticker" data-i18n="education.sticker">Make your move</span><svg viewBox="0 0 320 240"><path d="M35 180C35 50 135 50 135 110S225 190 225 80 285 45 285 45"/><circle cx="35" cy="180" r="11"/><circle cx="135" cy="110" r="11"/><circle cx="225" cy="80" r="11"/><circle cx="285" cy="45" r="11"/></svg><span class="cm-route-label start">Curious</span><span class="cm-route-label middle">Practising</span><span class="cm-route-label finish">Making progress</span></button></header>
  ${active?`<section class="cm-continue"><span class="cm-small-icon">${ico(ctx,'book')}</span><div><p class="eyebrow">PICK UP WHERE YOU LEFT OFF</p><h3>${h(ctx,active.short)}</h3></div><span>${progress(ctx,active).count} / ${active.steps.length} stages</span><a href="#roadmap/${active.id}" data-nav="roadmap/${active.id}" class="button secondary">Continue</a></section>`:''}
  <section class="cm-section" id="cm-roadmaps">${sectionHead(ctx,'','Find your next direction')}<div class="cm-roadmap-grid">${roadmaps.map((map,index)=>roadmapCard(ctx,map)+(index===2?ctx.sponsor('inline'):'')).join('')}</div></section>
  ${ctx.sponsor('banner')}
  <section class="cm-section" id="cm-resources">${sectionHead(ctx,'','Learning resources')}<div class="cm-resource-search">${ico(ctx,'search')}<input type="search" aria-label="Search learning resources" placeholder="Find a topic, skill or resource…" value="${h(ctx,ui.resourceSearch)}" data-cm-search></div>${chips(['All','Career','Design','Data','Study & writing','Entrepreneurship','Communication'],ui.resourceFilter,'resource-filter')}<div data-resource-results>${resourceList(ctx)}</div></section>
  <section class="cm-section">${sectionHead(ctx,'','Small habits that help')}<div class="cm-note-grid">${editorialNotes.map(note=>`<article class="cm-editorial-note"><p class="eyebrow">${note.category}</p><h3>${note.title}</h3><p>${note.body}</p><button class="button ghost small" data-cm-action="save-note" data-id="${note.id}">${ctx.isSaved('resource',note.id)?'Saved to your space':'Save this note'}</button></article>`).join('')}</div></section>
  <section class="cm-learning-bottom"><div><p class="eyebrow">ONE SMALL SESSION</p><h2>Make room for your next 25 minutes.</h2><p>Pick a stage, give it your attention, then keep what you learned.</p></div><a href="#tool/focus" data-nav="tool/focus" class="button lime">Open your focus space</a></section></div>`;
}

function renderRoadmap(ctx) {
  const map=roadmaps.find(x=>x.id===ctx.id);
  if(!map)return `<div class="cm-page"><section class="empty"><h1>That roadmap is not here.</h1><p>Choose one of the available starter guides.</p><a href="#education" data-nav="education" class="button">Browse roadmaps</a></section></div>`;
  const p=progress(ctx,map);
  const resource=learningResources.find(x=>x.id===map.resource);
  return `<div class="cm-page cm-roadmap-detail"><a href="#education" data-nav="education" class="cm-back">Back to Education</a><header class="cm-detail-heading"><div><p class="eyebrow">${h(ctx,map.category)}</p><h1>${h(ctx,map.title)}</h1><p>${h(ctx,map.description)}</p><div class="cm-detail-badges">${badge(ctx,map.level)}${badge(ctx,map.pace)}</div></div><span class="cm-detail-emblem cm-tone-${map.color}">${ico(ctx,map.icon)}</span></header><div class="cm-roadmap-layout"><div><section class="cm-output-card"><p class="eyebrow">YOUR OUTCOME</p><h2>${h(ctx,map.outcome)}</h2></section><div class="cm-stages">${map.steps.map((step,index)=>`<article class="cm-stage ${p.values.includes(index)?'is-complete':''}"><div class="cm-stage-marker" aria-hidden="true">${p.values.includes(index)?ico(ctx,'check'):String(index+1).padStart(2,'0')}</div><div class="cm-stage-content"><div class="cm-stage-heading"><h2>${h(ctx,step.title)}</h2><label class="cm-complete-control"><input type="checkbox" data-cm-stage="${index}" ${checked(p.values.includes(index))} aria-label="Mark ${h(ctx,step.title)} complete"><span>${p.values.includes(index)?'Completed':'Mark done'}</span></label></div><p>${h(ctx,step.description)}</p><ul>${step.actions.map(action=>`<li>${h(ctx,action)}</li>`).join('')}</ul><div class="cm-stage-output"><span>${ico(ctx,'checkSquare')}</span><p><strong>Outcome</strong>${h(ctx,step.output)}</p></div></div></article>`).join('')}</div></div><aside class="cm-roadmap-aside"><div class="cm-progress-card"><p class="eyebrow">YOUR PROGRESS</p><strong class="cm-progress-number">${p.percent}<span>%</span></strong><progress max="${p.total}" value="${p.count}" aria-label="Roadmap progress"></progress><p>${messageSpan('community.roadmapProgress',{done:p.count,total:p.total})}</p><button class="button full" data-cm-action="save-roadmap" data-id="${map.id}">${ctx.isSaved('roadmap',map.id)?'Saved in My space':'Save this roadmap'}</button><small>${ctx.can('member')?'Progress saved on this device':'Sign in to save progress'}</small></div><div class="cm-companion-resource"><p class="eyebrow">A USEFUL COMPANION</p><h3>${h(ctx,resource.title)}</h3><p>${h(ctx,resource.provider)} · ${h(ctx,resource.format)}</p><a href="${resource.url}" target="_blank" rel="noopener" data-cm-resource="${resource.id}" class="button secondary">Explore resource</a></div><div class="cm-roadmap-focus"><span>${ico(ctx,'timer')}</span><h3>Give one stage<br>your attention.</h3><a href="#tool/focus" data-nav="tool/focus">Open the focus timer</a></div></aside></div><section class="cm-map-next"><div><p class="eyebrow">THERE IS MORE THAN ONE DIRECTION</p><h2>Keep exploring what interests you.</h2></div><a href="#education" data-nav="education" class="button secondary">Explore other roadmaps</a></section></div>`;
}

function savedRows(ctx,options={}) {
  const all=list(ctx,'saved');
  const filters={All:null,Tools:['tool'],Games:['game'],Learning:['roadmap','resource'],Campus:['event'],Creators:['creator']};
  const filter=options.filter||ui.savedFilter,types=filters[filter];
  const items=all.filter(x=>!types||types.includes(x.type)).slice(0,options.limit||200),creators=creatorCatalogue(ctx);
  const destination={Tools:['tools','Explore tools'],Games:['play','Find a game'],Learning:['education','Find a roadmap'],Campus:['campus','Your campus'],Creators:['creators','Discover creators'],All:['tools','Explore tools']}[filter]||['tools','Explore tools'];
  if(!items.length)return `<div class="cm-saved-empty cm-compact-empty"><span>${ico(ctx,'bookmark')}</span><div><h3>${filter==='All'?'Keep the good stuff close.':'Nothing saved here yet.'}</h3><p>Save something useful and find it here.</p><a href="#${destination[0]}" data-nav="${destination[0]}" class="button secondary small">${destination[1]}</a></div></div>`;
  return `<div class="cm-saved-list">${items.map(x=>{const resource=x.type==='resource'?learningResources.find(r=>r.id===x.id):null,creator=x.type==='creator'?creators.find(r=>r.id===x.id):null,url=httpsURL(resource?.url||creator?.url||''),typeLabel={tool:'Tool',game:'Game',event:'Campus event',roadmap:'Roadmap',resource:'Learning resource',creator:'Creator'}[x.type]||'Saved item';return `<div class="cm-saved-row"><span class="cm-saved-icon">${ico(ctx,{tool:'tools',game:'play',event:'calendar',roadmap:'book',resource:'bookmark',creator:'sparkles'}[x.type]||'star')}</span><div><strong>${h(ctx,x.title)}</strong><small>${x.type==='creator'&&!creator?'Listing unavailable':typeLabel}</small></div>${url?`<a class="button ghost small" href="${h(ctx,url)}" target="_blank" rel="noopener noreferrer${creator?.paid?' sponsored':''}">Open${ico(ctx,'external')}</a>`:x.type==='creator'?'<a class="button ghost small" href="#creators" data-nav="creators">Find again</a>':`<button class="button ghost small" data-cm-action="open-saved" data-type="${h(ctx,x.type)}" data-id="${h(ctx,x.id)}">Open</button>`}<button class="cm-icon-button" data-cm-action="remove-saved" data-type="${h(ctx,x.type)}" data-id="${h(ctx,x.id)}" aria-label="Remove ${h(ctx,x.title)} from saved">${ico(ctx,'close')}</button></div>`;}).join('')}</div>`;
}

function goalsCard(ctx) {
  const goals=list(ctx,'personal-goals');
  return `<section class="cm-panel cm-goals" id="cm-your-goals"><div class="cm-panel-heading"><div><h2>Your next steps.</h2></div>${goals.length?`<span class="cm-count">${goals.filter(x=>x.done).length} / ${goals.length}</span>`:ico(ctx,'checkSquare')}</div><form data-cm-goal-form class="cm-goal-form"><label class="sr-only" for="cm-new-goal">New personal goal</label><input id="cm-new-goal" name="goal" maxlength="120" placeholder="One small thing to work towards…" required><button class="cm-icon-button" type="submit" aria-label="Add goal">${ico(ctx,'plus')}</button></form><div class="cm-goal-list">${goals.length?goals.map(goal=>`<div class="cm-goal-item ${goal.done?'done':''}"><label><input type="checkbox" data-cm-goal="${h(ctx,goal.id)}" ${checked(goal.done)}><span translate="no">${h(ctx,goal.title)}</span></label><button class="cm-icon-button" data-cm-action="delete-goal" data-id="${h(ctx,goal.id)}" aria-label="Delete goal ${h(ctx,goal.title)}">${ico(ctx,'close')}</button></div>`).join(''):`<p class="cm-empty-small">Start with one small goal.</p>`}</div></section>`;
}

function preferencesCard(ctx) {
  const prefs=ctx.state.prefs||{};
  return `<section class="cm-panel"><div class="cm-panel-heading"><div><h2>Your preferences.</h2></div>${ico(ctx,'settings')}</div><div class="cm-preference-label"><strong>Appearance</strong><span></span></div><div class="cm-theme-picker">${[['light','Light','sun'],['dark','Dark','moon'],['system','System','monitor']].map(([value,label,icon])=>`<button class="${(prefs.theme||'system')===value?'selected':''}" data-cm-action="theme" data-value="${value}" aria-pressed="${(prefs.theme||'system')===value}">${ico(ctx,icon)}${label}</button>`).join('')}</div>${[
    ['reduceMotion','Reduce motion','Reduce non-essential movement.',!!prefs.reduceMotion],
    ['pointer','Custom cursor','Dot and ring on mouse devices.',!!prefs.pointer],
    ['dataSaver','Data saver','Less motion and background loading.',!!prefs.dataSaver]
  ].map(([key,label,desc,value])=>`<label class="cm-toggle-row"><span><strong>${label}</strong><small>${desc}</small></span><input type="checkbox" role="switch" data-cm-pref="${key}" ${checked(value)}><i aria-hidden="true"></i></label>`).join('')}<label class="cm-toggle-row"><span><strong>Optional analytics</strong><small>Count public page visits on this device only.</small></span><input type="checkbox" role="switch" data-cm-analytics ${checked(ctx.read('analytics',false))}><i aria-hidden="true"></i></label></section>`;
}

function offlinePanel() {
  if(!ui.offline)return `<div class="cm-offline-status" role="status">Checking this browser’s offline support…</div>`;
  if(ui.offline.error)return `<div class="cm-offline-status" role="status">${ui.offline.error}</div><button class="button secondary" data-cm-action="offline-check">Check again</button>`;
  if(!ui.offline.supported)return `<div class="cm-offline-status">Offline downloads are unavailable in this browser context.</div>`;
  const size=Number(ui.offline.bytes)>0?messageSpan('community.offlineSize',{size:(ui.offline.bytes/1024).toFixed(0)}):'Stored size unavailable';
  return `<div class="cm-offline-status"><span class="cm-offline-dot ${ui.offline.installed?'ready':''}"></span><div><strong>${ui.offline.installed?'Offline pack installed':'Ready when you are'}</strong><small>${ui.offline.installed?size:'Install the available app assets for offline use.'}</small></div></div><button class="button ${ui.offline.installed?'secondary':'lime'}" data-cm-action="${ui.offline.installed?'offline-remove':'offline-install'}">${ui.offline.installed?'Remove offline pack':'Download offline pack'}</button>`;
}

function recentWorkspaceItems(ctx) {
  const seen=new Set();
  return list(ctx,'activity').filter(x=>{
    if(!['tool','game','roadmap','resource','creator','focus'].includes(x.type)||typeof x.id!=='string'||!x.title)return false;
    const key=x.type+':'+x.id;if(seen.has(key))return false;seen.add(key);return true;
  }).slice(0,6);
}
function savedFilters(ctx){
  const all=list(ctx,'saved'),groups={All:null,Tools:['tool'],Games:['game'],Learning:['roadmap','resource'],Campus:['event'],Creators:['creator']};
  return `<div class="cm-chips cm-saved-filters" role="group" aria-label="Saved item types">${Object.entries(groups).map(([label,types])=>`<button type="button" class="chip ${ui.savedFilter===label?'active':''}" data-cm-action="saved-filter" data-value="${label}" aria-pressed="${ui.savedFilter===label}"><span>${label}</span><small>${all.filter(x=>!types||types.includes(x.type)).length}</small></button>`).join('')}</div>`;
}
function recentPanel(ctx){
  const recent=recentWorkspaceItems(ctx),creators=creatorCatalogue(ctx);
  return `<section class="cm-panel cm-continue-panel" id="cm-continue"><div class="cm-panel-heading"><h2>Pick up where you left off.</h2>${ico(ctx,'clock')}</div>${recent.length?`<div class="cm-recent-grid">${recent.map(item=>{
    const resource=item.type==='resource'?learningResources.find(r=>r.id===item.id):null,creator=item.type==='creator'?creators.find(c=>c.id===item.id):null,url=httpsURL(resource?.url||creator?.url||''),body=`<span>${ico(ctx,{game:'play',roadmap:'book',resource:'bookmark',creator:'sparkles',focus:'timer'}[item.type]||'tools')}</span><strong>${h(ctx,item.title)}</strong><small>${h(ctx,item.type==='focus'?'Focus':item.type.charAt(0).toUpperCase()+item.type.slice(1))}</small>`;
    if(url)return `<a href="${h(ctx,url)}" target="_blank" rel="noopener noreferrer${creator?.paid?' sponsored':''}" class="cm-recent-item">${body}</a>`;
    if(item.type==='creator')return `<a href="#creators" data-nav="creators" class="cm-recent-item">${body}<small>Find again</small></a>`;
    return `<button class="cm-recent-item" data-cm-action="open-recent" data-type="${h(ctx,item.type)}" data-id="${h(ctx,item.id)}">${body}</button>`;
  }).join('')}</div>`:`<div class="cm-first-steps"><span>${ico(ctx,'sparkles')}</span><div><h3>A good place to start.</h3><p>Your recent tools, games and learning will live here.</p></div><a class="button secondary small" href="#tools" data-nav="tools">Find a useful tool</a></div>`}</section>`;
}
function learningPanel(ctx){
  const learning=roadmaps.map(map=>({map,p:progress(ctx,map)})).filter(x=>x.p.count>0).slice(0,3);
  return `<section class="cm-panel" id="cm-your-learning"><div class="cm-panel-heading"><h2>Keep learning.</h2><a href="#education" data-nav="education" class="cm-panel-link">Explore</a></div>${learning.length?`<div class="cm-learning-list">${learning.map(({map,p})=>`<a href="#roadmap/${map.id}" data-nav="roadmap/${map.id}"><span class="cm-learning-symbol cm-tone-${map.color}">${ico(ctx,map.icon)}</span><div><strong>${h(ctx,map.short)}</strong><progress max="${p.total}" value="${p.count}" aria-label="${h(ctx,map.short)} progress"></progress></div><span>${p.percent}%</span></a>`).join('')}</div>`:`<div class="cm-compact-empty"><span>${ico(ctx,'book')}</span><div><h3>Your next direction.</h3><p>Choose a roadmap and make a small start.</p><a class="button secondary small" href="#education" data-nav="education">Find a roadmap</a></div></div>`}</section>`;
}
function draftsPanel(ctx){
  const drafts=list(ctx,'campus-drafts').slice().reverse();
  return `<section class="cm-panel cm-draft-workspace" id="cm-your-drafts" data-private-view="true"><div class="cm-panel-heading"><div><h2>Draft desk.</h2><p class="cm-muted-note">Private drafts · Not published</p></div><button class="button secondary small" data-cm-action="compose">${ico(ctx,'plus')}New draft</button></div>${ui.deletedDraft?`<div class="cm-undo-notice" role="status"><span>Draft removed.</span><button class="button ghost small" data-cm-action="undo-draft">Undo</button></div>`:''}${drafts.length?`<div class="cm-drafts-list">${drafts.map(item=>`<article><div><span>${h(ctx,item.kind||'Campus note')}</span><button class="cm-icon-button" data-cm-action="delete-draft" data-id="${h(ctx,item.id)}" aria-label="Delete draft ${h(ctx,String(item.text||'').slice(0,45))}">${ico(ctx,'close')}</button></div><p class="cm-draft-excerpt" translate="no">${h(ctx,item.text)}</p><button class="button secondary small" data-cm-action="edit-draft" data-id="${h(ctx,item.id)}">Continue editing</button></article>`).join('')}</div>`:`<div class="cm-compact-empty"><span>${ico(ctx,'edit')}</span><div><h3>Space for a good idea.</h3><p>A campus plan, a note or a thought for later.</p><button class="button secondary small" data-cm-action="compose">Start a draft</button></div></div>`}<div class="cm-other-drafts"><a href="#partner" data-nav="partner">Promote a channel or business</a><a href="#legal/contact" data-nav="legal/contact">Contact note</a></div></section>`;
}
function settingsPanel(ctx){
  return `<section class="cm-settings-workspace" id="cm-your-preferences" data-private-view="true">${preferencesCard(ctx)}<div class="cm-settings-secondary"><section class="cm-panel cm-offline-panel"><div class="cm-panel-heading"><h2>Keep it offline.</h2>${ico(ctx,'download')}</div><div data-cm-offline>${offlinePanel()}</div><small>External links need internet. Browser storage may be cleared by your device.</small></section><section class="cm-panel cm-data-panel"><div class="cm-panel-heading"><h2>Your data.</h2>${ico(ctx,'lock')}</div><p>Download your saved work, notes, tasks, drafts, preferences and progress.</p><button class="button secondary" data-cm-action="export-data">${ico(ctx,'download')}Export my data</button><div class="cm-settings-links"><button class="cm-text-button" data-cm-action="reset-data">Clear saved work</button><button class="cm-text-button" data-cm-action="sign-out">Sign out</button></div></section></div></section>`;
}
function renderYou(ctx) {
  const saved=list(ctx,'saved'),name=String(ctx.state.profile?.name||'Student'),view=['continue','saved','drafts','preferences'].includes(ctx.id)?ctx.id:'continue';
  const role={owner:'Owner',admin:'Admin',team:'Team',vendor:'Partner',client:'Partner',student:'Student',member:'Student'}[ctx.state.role]||'Student';
  let content='';
  if(view==='saved')content=`<section class="cm-panel cm-saves-workspace" id="cm-your-saves"><div class="cm-panel-heading"><h2>Saved for later.</h2>${saved.length?`<span class="cm-count">${saved.length}</span>`:ico(ctx,'bookmark')}</div>${savedFilters(ctx)}${savedRows(ctx)}</section>`;
  else if(view==='drafts')content=draftsPanel(ctx);
  else if(view==='preferences')content=settingsPanel(ctx);
  else content=`<nav class="cm-space-shortcuts" aria-label="Personal shortcuts"><a href="#tool/focus" data-nav="tool/focus"><span class="cm-tone-lime">${ico(ctx,'timer')}</span><strong>Focus</strong></a><a href="#plan" data-nav="plan"><span class="cm-tone-lilac">${ico(ctx,'calendar')}</span><strong>Your day</strong></a><button type="button" data-cm-action="browse-campuses"><span class="cm-tone-coral">${ico(ctx,'campus')}</span><strong>More campuses</strong></button></nav><div class="cm-overview-grid">${recentPanel(ctx)}${goalsCard(ctx)}</div>${ctx.sponsor('inline')||''}<div class="cm-overview-secondary">${learningPanel(ctx)}<section class="cm-panel" id="cm-your-saves"><div class="cm-panel-heading"><h2>Saved for later.</h2><a class="cm-panel-link" href="#you/saved" data-nav="you/saved">View all${saved.length?' ('+saved.length+')':''}</a></div>${savedRows(ctx,{limit:3,filter:'All'})}</section></div><section class="cm-space-explore"><div><span class="eyebrow">A LITTLE OUTSIDE YOUR ROUTINE</span><h2>Find your next favourite.</h2></div><div><a class="button secondary" href="#play" data-nav="play">${ico(ctx,'play')}Take a break</a><a class="button secondary" href="#creators" data-nav="creators">${ico(ctx,'sparkles')}Discover creators</a></div></section>${ctx.sponsor('banner')||''}`;
  return `<div class="cm-page cm-you cm-you-v9" data-space-view="${view}" ${view!=='continue'?'data-private-view="true"':''}><header class="cm-space-identity"><button class="cm-profile-avatar" data-cm-action="edit-profile" aria-label="Change avatar">${avatarMarkup(ctx.state.profile,ctx.esc,true)}<span class="cm-avatar-edit">${ico(ctx,'edit')}</span></button><div class="cm-space-greeting"><p class="eyebrow">MY SPACE</p><h1><span>Hey,</span> <span translate="no">${h(ctx,name)}</span>.</h1><p>${h(ctx,ctx.state.campus||'Your campus')} <span>·</span> ${role}</p></div><div class="cm-account-controls"><button class="button secondary" data-cm-action="edit-profile">${ico(ctx,'user')}Edit profile</button><button class="cm-icon-button" data-cm-action="sign-out" aria-label="Sign out">${ico(ctx,'logout')}</button></div></header><nav class="cm-space-nav" aria-label="My space sections">${[['continue','Continue'],['saved','Saved'],['drafts','Drafts'],['preferences','Settings']].map(([id,label])=>`<a href="#you/${id}" data-nav="you/${id}" ${view===id?'aria-current="page"':''}>${label}</a>`).join('')}</nav><div class="cm-space-content">${content}</div></div>`;
}

export function render(ctx) {
  resetUIForAccount(ctx);
  if(ctx.route==='campus')return renderCampus(ctx);
  if(ctx.route==='education')return renderEducation(ctx);
  if(ctx.route==='roadmap')return renderRoadmap(ctx);
  return renderYou(ctx);
}

function saveItem(ctx,type,id,title) {
  ctx.requireAccess('member',()=>{const saved=ctx.toggleSaved(type,id,title);ctx.rerender();ctx.toast(saved?'Saved in My space.':'Removed from your saved things.');},'your saved collection');
}

function showEvent(ctx,id) {
  const event=campusEvents.find(x=>x.id===id);
  if(!event){ctx.modal('Event unavailable',`<p>This event is no longer listed.</p><a href="#campus/events" data-nav="campus/events" class="button secondary">Browse events</a>`);return;}
  ctx.modal(event.title,`<div class="cm-event-modal"><div class="cm-modal-poster cm-tone-${h(ctx,event.color||'lilac')}"><span>${ico(ctx,event.icon||'calendar')}</span><h2>${h(ctx,event.title)}</h2></div><p>${h(ctx,event.description)}</p><dl><div><dt>Host</dt><dd>${h(ctx,event.host)}</dd></div><div><dt>When</dt><dd>${h(ctx,event.dateLabel||event.duration)}</dd></div><div><dt>Where</dt><dd>${h(ctx,event.location||'Check with the organiser')}</dd></div></dl>${Array.isArray(event.details)?`<ul>${event.details.map(x=>`<li>${h(ctx,x)}</li>`).join('')}</ul>`:''}<div class="cm-modal-actions"><button class="button lime" data-event-save>${ctx.isSaved('event',id)?'Unsave event':'Save event'}</button><button class="button secondary" data-event-draft>Make a plan</button></div></div>`,dialog=>{dialog.querySelector('[data-event-save]').addEventListener('click',()=>{ctx.closeModal();saveItem(ctx,'event',event.id,event.title);});dialog.querySelector('[data-event-draft]').addEventListener('click',()=>{ctx.closeModal();compose(ctx,'Event idea',`A plan for “${event.title}”: `);});});
}

function compose(ctx,kind='Campus note',text='',editingId='') {
  const kinds=['Campus note','Event idea','Club idea','Reply','Confession'];
  if(!kinds.includes(kind))kind='Campus note';
  ctx.requireAccess('member',()=>ctx.modal(editingId?'Continue your draft':'Give your idea a little space.',`<form class="cm-compose-form"><p>Private draft · Not published</p><label class="field"><span class="field-label">Draft type</span><select name="kind" class="input">${kinds.map(x=>`<option ${selected(x,kind)}>${x}</option>`).join('')}</select></label><label class="field"><span class="field-label">Your words</span><textarea class="input" name="text" rows="6" maxlength="1500" required placeholder="Start with one thought…">${h(ctx,text)}</textarea></label><p data-draft-error role="alert"></p><div class="cm-compose-bottom"><small>Up to 1,500 characters</small><button class="button lime" type="submit">Save draft</button></div></form>`,dialog=>{dialog.querySelector('form').addEventListener('submit',event=>{event.preventDefault();const form=new FormData(event.currentTarget);const body=String(form.get('text')||'').trim().slice(0,1500);const nextKind=String(form.get('kind'));if(!body||!kinds.includes(nextKind))return;const drafts=list(ctx,'campus-drafts');const existing=drafts.find(x=>x.id===editingId);const error=dialog.querySelector('[data-draft-error]');if(!existing&&drafts.length>=30){setText(error,'Your draft desk holds 30 drafts. Export or remove one before adding another.',"community");return;}const next={id:existing?.id||crypto.randomUUID(),kind:nextKind,text:body,date:existing?.date||new Date().toISOString(),updatedAt:new Date().toISOString()};const items=existing?drafts.map(x=>x.id===existing.id?next:x):[...drafts,next];ctx.save('campus-drafts',items);if(JSON.stringify(ctx.read('campus-drafts',[]))!==JSON.stringify(items)){setText(error,'This browser could not save the draft. Keep a copy of your text and try again.',"community");return;}ctx.closeModal();ctx.rerender();ctx.toast('Draft saved.');});}),'your private draft desk');
}

function report(ctx,id) {
  ctx.modal('Keep a report note',`<form class="cm-compose-form"><p>This note is private and is not sent to moderators.</p><label class="field"><span class="field-label">Reason</span><select class="input" name="reason"><option>Personal information</option><option>Harassment or targeting</option><option>Spam or misleading content</option><option>Something else</option></select></label><label class="field"><span class="field-label">Context</span><textarea class="input" name="context" rows="3" maxlength="500" placeholder="What needs attention?"></textarea></label><button class="button" type="submit">Save note</button></form>`,dialog=>dialog.querySelector('form').addEventListener('submit',event=>{event.preventDefault();const data=new FormData(event.currentTarget);const notes=list(ctx,'report-drafts');notes.push({id,reason:String(data.get('reason')),context:String(data.get('context')||'').trim().slice(0,500),date:new Date().toISOString()});ctx.save('report-drafts',notes.slice(-20));ctx.closeModal();ctx.toast('Report note saved privately.');}));
}

const portraitNames=["Messy black hair, cream jacket", "Curly hair, glasses and lavender hoodie", "Side-parted hair, coral shirt", "Short curls, forest jacket", "Wavy hair, lime hoodie", "Glasses and neutral jacket", "Tied-back hair, charcoal jacket", "Thick curls, lavender shirt", "Light beard, headphones", "Asymmetrical fringe, coral jacket", "Dark bob, lime hair clips", "Curly hair, glasses and lavender hoodie", "Ponytail and coral shirt", "Short textured hair, forest jacket", "Long waves and lime bow", "Braided hair, neutral jacket", "Tied-back hair, charcoal jacket", "Short curls, lavender shirt", "Shoulder-length hair, headphones", "Side-swept hair, coral jacket"];
function editProfile(ctx) {
  const current=validAvatar(ctx.state.profile?.avatarId);
  const choices=avatarIds.map((id,i)=>`<label class="portrait-choice">
    <input type="radio" name="portrait" value="${id}" aria-label="${h(ctx,ctx.t('Avatar'))} ${i+1}, ${portraitNames[i]}" ${current===id?'checked':''}>
    <span class="portrait-tile" aria-hidden="true"><span>${i+1}</span><img class="portrait-img" src="./assets/avatars/${id}-128.webp" decoding="async" loading="lazy" alt=""></span>
    <span class="portrait-tick">${ico(ctx,'check')}</span>
  </label>`).join('');
  ctx.requireAccess('member',()=>ctx.modal('Your profile',`
  <form class="profile-editor">
    <div class="profile-id"><div class="profile-portrait" data-portrait-sample>${avatarMarkup(ctx.state.profile,ctx.esc,true)}</div>
    <label class="field"><span class="field-label">Display name</span>
    <input name="name" class="input" maxlength="40" value="${h(ctx,ctx.state.profile?.name||'')}" placeholder="What should we call you?" required pattern=".*\\S.*" autocomplete="nickname"></label></div>
    ${ctx.state.role==='student'?`<fieldset class="portrait-field"><legend>Choose an avatar</legend>
    <div class="portrait-choices">${choices}</div><label class="portrait-clear"><input type="radio" name="portrait" value="" ${current?'':'checked'}>Use initials</label></fieldset>`:''}
    <div class="profile-actions"><button class="button secondary" type="button" data-close-modal>Cancel</button><button class="button lime" type="submit">Save profile</button></div>
  </form>`,dialog=>{
    const form=dialog.querySelector('form'),sample=form.querySelector('[data-portrait-sample]');
    const preview=()=>{sample.innerHTML=avatarMarkup({name:form.elements.name.value,avatarId:form.elements.portrait?.value},ctx.esc,true)};
    form.addEventListener('input',preview);
    form.addEventListener('submit',event=>{
      event.preventDefault();
      const name=form.elements.name.value.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,40);
      if(!name){form.elements.name.focus();return}
      const updated={...ctx.state.profile,name,avatarId:validAvatar(form.elements.portrait?.value)};
      if(!ctx.save('profile',updated))return;
      ctx.state.profile=updated;ctx.closeModal();ctx.rerender();ctx.toast('Profile updated.');
    });
  }),'your personal space');
}

function showInfo(ctx) {
  ctx.modal('Your campus community',`<div class="cm-info-copy"><p>Campus publishing opens when verification and moderation are available. Your drafts stay private on this device.</p><a href="#legal/community" data-nav="legal/community" class="button secondary">Community guidelines</a></div>`);
}

function openSaved(ctx,type,id) {
  const safe=routePart(id);
  if(type==='tool')ctx.navigate(`tool/${safe}`);
  else if(type==='game')ctx.navigate(`game/${safe}`);
  else if(type==='creator')ctx.navigate('creators');
  else if(type==='roadmap')ctx.navigate(`roadmap/${safe}`);
  else if(type==='event')showEvent(ctx,id);
  else {const note=editorialNotes.find(x=>x.id===id);if(note)ctx.modal(note.title,`<div class="cm-info-copy"><p class="eyebrow">${h(ctx,note.category)}</p><p>${h(ctx,note.body)}</p><a href="#education" data-nav="education" class="button lime">Explore Education</a></div>`);else {const resource=learningResources.find(x=>x.id===id);if(resource)ctx.modal(resource.title,`<p>${h(ctx,resource.description)}</p><a class="button lime" href="${h(ctx,resource.url)}" target="_blank" rel="noopener noreferrer">Open resource</a>`);else ctx.navigate('education');}}
}

function exportData(ctx) {
  const keys=[...Object.keys(dataDefaults),'profile','campus','prefs','notification-prefs','analytics','local-metrics'];
  const payload={product:'COMMON',schema:2,scope:'Personal work and preferences on this device. Sessions and business configuration are excluded.',exportedAt:new Date().toISOString(),data:Object.fromEntries(keys.map(key=>[key,ctx.read(key,null)]))};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),anchor=document.createElement('a');anchor.href=url;anchor.download='common-my-space.json';anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);ctx.toast('Your data export is ready.');
}

function resetData(ctx) {
  ctx.modal('Clear your saved work?',`<div class="cm-info-copy"><p>This clears saved items, notes, tasks, personal goals, learning progress, game scores, timers, drafts, recent activity and notification history for this local space.</p><p>Your account, appearance, privacy choices and offline pack stay in place.</p><button class="button secondary" data-reset-export>${ico(ctx,'download')}Export a copy first</button><div class="cm-modal-actions"><button class="button secondary" data-reset-cancel>Keep my work</button><button class="button" data-reset-confirm>Clear saved work</button></div></div>`,dialog=>{dialog.querySelector('[data-reset-export]').addEventListener('click',()=>exportData(ctx));dialog.querySelector('[data-reset-cancel]').addEventListener('click',()=>ctx.closeModal());dialog.querySelector('[data-reset-confirm]').addEventListener('click',()=>{for(const [key,value] of Object.entries(dataDefaults))ctx.save(key,value);ui.deletedDraft=null;ui.showAllDrafts=false;window.dispatchEvent(new Event('common-notifications'));ctx.closeModal();ctx.rerender();ctx.toast('Saved work cleared.');});});
}

export function mount(ctx) {
  const abort=new AbortController();const options={signal:abort.signal};let live=true;
  const refreshOffline=async()=>{try {ui.offline=await ctx.getOfflineStatus();}catch{ui.offline={error:'Offline status is unavailable right now.'};}if(live){const el=ctx.root.querySelector('[data-cm-offline]');if(el)el.innerHTML=localHTML(offlinePanel(),"community");}};
  if(ctx.route==='you'&&ctx.id==='preferences')refreshOffline();
  if(ctx.route==='roadmap'){const map=roadmaps.find(x=>x.id===ctx.id);if(map)ctx.record('roadmap',map.id,map.short);}
  if(ctx.setAdMode)ctx.setAdMode(ctx.root.querySelector('[data-private-view]')?'private':'default');
  const anchor=ctx.route==='education'?{roadmaps:'cm-roadmaps',resources:'cm-resources'}[ctx.id]:null;
  if(anchor&&!ctx.preserveScroll)requestAnimationFrame(()=>requestAnimationFrame(()=>{if(live)ctx.root.querySelector('#'+anchor)?.scrollIntoView({behavior:'instant',block:'start'});}));
  ctx.root.addEventListener('click',async event=>{
    const external=event.target.closest('[data-cm-resource]');if(external){const item=learningResources.find(x=>x.id===external.dataset.cmResource);if(item)ctx.record('resource',item.id,item.title);}
    const button=event.target.closest('[data-cm-action]');if(!button)return;const {cmAction:action,id,value,type,kind}=button.dataset;
    if(action==='campus-tab'){if(campusTabs.includes(value))ctx.navigate('campus/'+value);}
    else if(action==='event-filter'){if(eventFilters.includes(value))ctx.navigate('campus/events'+(value==='All'?'':'_'+value.toLowerCase()));}
    else if(action==='club-filter'){if(clubFilters.includes(value))ctx.navigate('campus/clubs'+(value==='All'?'':'_'+value.toLowerCase()));}
    else if(action==='feed-tab'){if(['noticeboard','confessions'].includes(value))ctx.navigate('campus/'+(value==='confessions'?'confessions':'community'));}
    else if(action==='resource-filter'){ui.resourceFilter=value;ctx.rerender();}
    else if(action==='saved-filter'){if(['All','Tools','Games','Learning','Campus','Creators'].includes(value)){ui.savedFilter=value;ctx.rerender();}}
    else if(action==='event-detail')showEvent(ctx,id);
    else if(action==='save-event'){const item=campusEvents.find(x=>x.id===id);if(item)saveItem(ctx,'event',id,item.title);}
    else if(action==='save-roadmap'){const item=roadmaps.find(x=>x.id===id);if(item)saveItem(ctx,'roadmap',id,item.short);}
    else if(action==='save-resource'){const item=learningResources.find(x=>x.id===id);if(item)saveItem(ctx,'resource',id,item.title);}
    else if(action==='save-note'){const item=editorialNotes.find(x=>x.id===id);if(item)saveItem(ctx,'resource',id,item.title);}
    else if(action==='follow-club')ctx.requireAccess('member',()=>{const list=ctx.read('followed-clubs',[]);const exists=list.includes(id);ctx.save('followed-clubs',exists?list.filter(x=>x!==id):[...list,id]);ctx.rerender();ctx.toast(exists?'Removed from your followed clubs.':'Club preference saved on this device.');},'your campus interests');
    else if(action==='campus-vote')ctx.requireAccess('member',()=>{ctx.save('campus-vote',value);ctx.rerender();ctx.toast('Your preference is saved on this device.');},'your campus wishlist');
    else if(action==='compose')compose(ctx,kind||'Campus note');
    else if(action==='reply')ctx.requireAccess('verified',()=>compose(ctx,'Reply'),'campus participation');
    else if(action==='react')ctx.requireAccess('verified',()=>{const list=ctx.read('campus-reactions',[]);ctx.save('campus-reactions',list.includes(id)?list.filter(x=>x!==id):[...list,id]);ctx.rerender();},'campus participation');
    else if(action==='report')report(ctx,id);
    else if(action==='verify')showInfo(ctx);
    else if(action==='member')ctx.requireAccess('member',()=>ctx.rerender(),'your personal space');
    else if(action==='community-info')showInfo(ctx);

    else if(action==='scroll-roadmaps'||action==='scroll-resources'){const el=ctx.root.querySelector(action==='scroll-roadmaps'?'#cm-roadmaps':'#cm-resources');el?.scrollIntoView({behavior:ctx.state.prefs?.reduceMotion||ctx.state.prefs?.dataSaver?'instant':'smooth',block:'start'});}
    else if(action==='clear-resources'){ui.resourceFilter='All';ui.resourceSearch='';ctx.rerender();}
    else if(action==='edit-profile')editProfile(ctx);
    else if(action==='browse-campuses'){if(ctx.openPremiumCampus)ctx.openPremiumCampus();else ctx.toast('Campus browsing will be available with Premium.');}
    else if(action==='jump-section'){const target=ctx.root.querySelector('#'+value);target?.scrollIntoView({behavior:ctx.state.prefs?.reduceMotion||ctx.state.prefs?.dataSaver?'instant':'smooth',block:'start'});}
    else if(action==='theme'){ctx.setPrefs({theme:value});ctx.rerender();}
    else if(action==='delete-goal'){ctx.save('personal-goals',ctx.read('personal-goals',[]).filter(x=>x.id!==id));ctx.rerender();}
    else if(action==='delete-draft'){const drafts=list(ctx,'campus-drafts');const index=drafts.findIndex(x=>x.id===id);if(index>=0){ui.deletedDraft={item:drafts[index],index};ctx.save('campus-drafts',drafts.filter(x=>x.id!==id));ctx.rerender();}}
    else if(action==='undo-draft'){if(ui.deletedDraft){const drafts=list(ctx,'campus-drafts');if(!drafts.some(x=>x.id===ui.deletedDraft.item.id)){drafts.splice(Math.min(ui.deletedDraft.index,drafts.length),0,ui.deletedDraft.item);ctx.save('campus-drafts',drafts);}ui.deletedDraft=null;ctx.rerender();}}
    else if(action==='edit-draft'){const draft=list(ctx,'campus-drafts').find(x=>x.id===id);if(draft)compose(ctx,draft.kind,draft.text,draft.id);}
    else if(action==='all-drafts'){ui.showAllDrafts=true;ctx.rerender();}
    else if(action==='open-recent'){if(type==='page'&&/^[a-z]+(?:\/[a-zA-Z0-9_-]+)?$/.test(id||''))ctx.navigate(id);else if(type==='focus')ctx.navigate('tool/focus');else openSaved(ctx,type,id);}
    else if(action==='remove-saved'){const item=ctx.read('saved',[]).find(x=>x.id===id&&x.type===type);if(item){ctx.toggleSaved(type,id,item.title);ctx.rerender();}}
    else if(action==='open-saved')openSaved(ctx,type,id);
    else if(action==='offline-check')refreshOffline();
    else if(action==='offline-install'||action==='offline-remove'){
      button.disabled=true;setText(button,action==='offline-install'?'Downloading available assets…':'Removing offline pack…',"community");
      try{if(action==='offline-install')await ctx.installOffline();else await ctx.clearOffline();if(live)await refreshOffline();ctx.toast(action==='offline-install'?'Offline pack status updated.':'Offline pack removed.');}catch(error){if(live){ui.offline={error:'The offline operation could not finish. Check your connection and try again.'};const el=ctx.root.querySelector('[data-cm-offline]');if(el)el.innerHTML=localHTML(offlinePanel(),"community");}}
    }
    else if(action==='export-data')exportData(ctx);
    else if(action==='reset-data')resetData(ctx);
    else if(action==='sign-out')ctx.signOut();
  },options);
  ctx.root.addEventListener('input',event=>{if(event.target.matches('[data-cm-search]')){ui.resourceSearch=event.target.value;const result=ctx.root.querySelector('[data-resource-results]');if(result)result.innerHTML=localHTML(resourceList(ctx),"community");}},options);
  ctx.root.addEventListener('change',event=>{
    const el=event.target;
    if(el.matches('[data-cm-stage]')){
      const index=Number(el.dataset.cmStage),map=roadmaps.find(x=>x.id===ctx.id),value=el.checked;if(!map)return;
      if(!ctx.can('member'))el.checked=false;
      ctx.requireAccess('member',()=>{const all=ctx.read('roadmap-progress',{}),list=Array.isArray(all[map.id])?all[map.id]:[];all[map.id]=value?[...new Set([...list,index])]:list.filter(x=>x!==index);ctx.save('roadmap-progress',all);const p=progress(ctx,map),stage=el.closest('.cm-stage');stage?.classList.toggle('is-complete',value);const marker=stage?.querySelector('.cm-stage-marker');if(marker)marker.innerHTML=value?ico(ctx,'check'):String(index+1).padStart(2,'0');const label=el.parentElement.querySelector('span');if(label)setText(label,value?'Completed':'Mark done',"community");const number=ctx.root.querySelector('.cm-progress-number');if(number)number.innerHTML=p.percent+'<span>%</span>';const bar=ctx.root.querySelector('.cm-progress-card progress');if(bar)bar.value=p.count;const caption=ctx.root.querySelector('.cm-progress-card>p:not(.eyebrow)');if(caption)setMessage(caption,"community.roadmapProgress",{done:p.count,total:p.total});},'your learning progress');
    }else if(el.matches('[data-cm-goal]')){const list=ctx.read('personal-goals',[]);const item=list.find(x=>x.id===el.dataset.cmGoal);if(item){item.done=el.checked;ctx.save('personal-goals',list);ctx.rerender();}}
    else if(el.matches('[data-cm-pref]')){ctx.setPrefs({[el.dataset.cmPref]:el.checked});ctx.rerender();}
    else if(el.matches('[data-cm-analytics]')){ctx.saveConsent({...ctx.readConsent(),analytics:el.checked});ctx.toast('Local page counting preference saved. Nothing is sent to an analytics service.');}
  },options);
  ctx.root.addEventListener('submit',event=>{if(event.target.matches('[data-cm-goal-form]')){event.preventDefault();const input=event.target.elements.goal,value=input.value.trim();if(!value)return;ctx.requireAccess('member',()=>{const list=ctx.read('personal-goals',[]);if(list.length>=30){ctx.toast('Keep up to 30 personal goals. Finish or remove one to add another.');return;}list.push({id:crypto.randomUUID(),title:value,done:false});ctx.save('personal-goals',list);ctx.rerender();ctx.toast('One small goal added.');},'your personal goals');}},options);
  return ()=>{live=false;abort.abort();};
}
