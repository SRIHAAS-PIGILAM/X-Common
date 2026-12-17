import {tr as localText,t as messageText,th as messageHTML,escapeHTML as escapeMessage,html as localHTML,setText} from './i18n.js';
import { gameCatalog } from './games-data.js';
import { extraGameIds,createExtraGame,renderExtraGame,mountExtraGame,extraRules,extraArt } from './game-engine-ui.js';

const messageSpan=(id,params={})=>`<span data-i18n="${escapeMessage(id)}" data-i18n-params="${escapeMessage(JSON.stringify(params))}">${messageHTML(id,params)}</span>`;
const sessions = new Map();
const browse = {query:'',filter:'All games'};
const symbols = ['✦','☾','◎','✿','△','◇','☀','♬'];
const packs = {
  Campus:['Library','Canteen','Notebook','Bus stop','Project','Hostel','Seminar','Lecture','Backpack','Whiteboard','Lab','Auditorium'],
  Everyday:['Wallet','Camera','Umbrella','Coffee','Key','Window','Ticket','Bicycle','Headphones','Calendar','Clock','Elevator'],
  Food:['Pizza','Dosa','Idli','Biryani','Pasta','Sandwich','Popcorn','Noodles','Pancake','Mango','Soup','Chocolate']
};
const choice = xs => xs[Math.floor(Math.random()*xs.length)];
const shuffle = xs => { const out=[...xs]; for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];} return out; };
const number = n => new Intl.NumberFormat('en-IN').format(n);

export function mergeLine(values){
  const compact=values.filter(Boolean), result=[]; let gain=0;
  for(let i=0;i<compact.length;i++){
    if(compact[i]===compact[i+1]){const v=compact[i]*2;result.push(v);gain+=v;i++;}
    else result.push(compact[i]);
  }
  while(result.length<values.length)result.push(0);
  return {values:result,gain};
}
export function xoWinner(board){
  for(const line of [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]){
    if(board[line[0]]&&line.every(i=>board[i]===board[line[0]]))return {winner:board[line[0]],line};
  }
  return {winner:board.every(Boolean)?'draw':null,line:[]};
}
export function fourWinner(board,row,col){
  const value=board[row]?.[col];if(!value)return [];
  for(const [dy,dx] of [[0,1],[1,0],[1,1],[1,-1]]){
    const line=[[row,col]];
    for(const sign of [-1,1]){
      let y=row+dy*sign,x=col+dx*sign;
      while(y>=0&&y<6&&x>=0&&x<7&&board[y][x]===value){line.push([y,x]);y+=dy*sign;x+=dx*sign;}
    }
    if(line.length>=4)return line;
  }
  return [];
}
function addTile(g){const empty=g.board.flatMap((v,i)=>v?[]:[i]);if(empty.length)g.board[choice(empty)]=Math.random()<.9?2:4;}
function movable2048(board){return board.some(v=>!v)||board.some((v,i)=>(i%4<3&&v===board[i+1])||(i<12&&v===board[i+4]));}
function initial(id){
  if(extraGameIds.includes(id))return createExtraGame(id);
  if(id==='tictactoe')return {board:Array(9).fill(''),turn:'X',winner:null,line:[],round:1,wins:{X:0,O:0,draw:0}};
  if(id==='2048'){const g={board:Array(16).fill(0),score:0,undo:null,won:false,continue:false,over:false};addTile(g);addTile(g);return g;}
  if(id==='snake')return {body:[{x:5,y:8},{x:4,y:8},{x:3,y:8}],dir:{x:1,y:0},next:{x:1,y:0},food:{x:11,y:8},score:0,running:false,started:false,over:false,speed:170,message:'Ready when you are.'};
  if(id==='memory')return {cards:shuffle([...symbols,...symbols]),open:[],matched:[],moves:0,waiting:false};
  if(id==='connect4')return {board:Array.from({length:6},()=>Array(7).fill(0)),turn:1,winner:0,line:[],moves:0};
  return {phase:'setup',count:4,names:[],pack:'Campus',index:0,revealed:false,ballotOpen:false,votes:[],seconds:90,running:false,error:''};
}
function getGame(id){if(!sessions.has(id))sessions.set(id,initial(id));return sessions.get(id);}
function accessLabel(game){return game.access==='guest'?'Open access':'Free account';}
function modeLabel(game){return game.mode==='local'?'Same device':'Solo play';}
function art(id){
  if(extraGameIds.includes(id))return extraArt(id);
  if(id==='imposter')return '<div class="arc-art arc-art-imposter" aria-hidden="true"><i class="arc-person arc-person-a"><b></b></i><i class="arc-person arc-person-b"><b></b></i><i class="arc-person arc-person-c"><b></b></i><span class="arc-question">?</span></div>';
  if(id==='2048')return '<div class="arc-art arc-art-tiles" aria-hidden="true"><i>2</i><i>4</i><i>8</i><i>16</i></div>';
  if(id==='snake')return '<div class="arc-art arc-art-snake" aria-hidden="true"><i></i><b></b><span>✦</span></div>';
  if(id==='memory')return '<div class="arc-art arc-art-memory" aria-hidden="true"><i>✦</i><i>✦</i><i>?</i></div>';
  if(id==='connect4')return '<div class="arc-art arc-art-four" aria-hidden="true">'+[0,1,2,3,4,5,6,7,8].map(i=>`<i class="${[0,4,8].includes(i)?'lit':''}"></i>`).join('')+'</div>';
  return '<div class="arc-art arc-art-xo" aria-hidden="true"><i>×</i><i>○</i><i>×</i><i>○</i></div>';
}
function card(ctx,g){return `<article class="arc-card">
  <button class="arc-cover arc-${g.color}" data-open-game="${g.id}" aria-label="Play ${ctx.esc(g.title)}"><span class="arc-cover-label">${modeLabel(g)}</span>${art(g.id)}<span class="arc-card-play">${ctx.icon('play')}<span>Play now</span></span></button>
  <div class="arc-card-copy"><div class="arc-card-title"><h3><button data-open-game="${g.id}">${g.title}</button></h3><button class="arc-save ${ctx.isSaved('game',g.id)?'is-saved':''}" data-save-game="${g.id}" aria-label="${ctx.isSaved('game',g.id)?'Unsave':'Save'} ${g.title}" aria-pressed="${ctx.isSaved('game',g.id)}">${ctx.icon('star')}</button></div><p>${g.description}</p><div class="arc-card-meta"><span>${g.players}</span></div></div>
</article>`;}
function matches(g){const search=(g.title+' '+g.description+' '+g.tags.join(' ')).toLowerCase().includes(browse.query.toLowerCase());return search&&(browse.filter==='All games'||browse.filter==='Solo reset'&&g.mode==='solo'||browse.filter==='With friends'&&g.mode==='local'||browse.filter==='Brain games'&&g.tags.includes('Brain games'));}
function catalog(ctx){const list=gameCatalog.filter(matches);return list.length?list.map((g,i)=>card(ctx,g)+(i===3&&list.length>4?`<div class="arc-grid-sponsor">${ctx.sponsor('inline')}</div>`:'')).join(''):'<div class="empty arc-empty"><h3>No games found.</h3><p>Try another search or collection.</p><button class="button secondary" data-clear-games>Clear filters</button></div>';}
function browsePage(ctx){
  return `<div class="arcade-page">
    <section class="arc-hero"><div><span class="eyebrow">THE BREAK ROOM</span><h1><span data-i18n="play.hero.lead">Make room</span><br><em data-i18n="play.hero.tail">for play.</em></h1><p data-i18n="play.hero.body">A five-minute reset. Or something for the whole gang.</p><div class="arc-hero-actions"><button class="button lime" data-open-game="imposter">Start a party</button><a class="button arc-outline" href="#arc-library" data-arc-scroll>Find your game</a></div></div><div class="arc-hero-poster" role="group" aria-label="Quick play"><button type="button" class="arc-poster-sticker" data-arc-surprise aria-label="Choose a surprise game" data-i18n="play.surprise">Surprise me</button><button type="button" class="arc-hero-xo" data-open-game="tictactoe" aria-label="Play Tic Tac Toe">×<span aria-hidden="true">○</span></button><button type="button" class="arc-hero-spark" data-open-game="imposter" aria-label="Play Imposter"><span aria-hidden="true">✦</span></button><button type="button" class="arc-hero-tile" data-open-game="2048" aria-label="Play 2048">2048</button></div></section>
    <section class="section arc-party-section"><div class="section-heading"><div><span class="eyebrow">ONE PHONE. EVERYONE IN.</span><h2>Friends make it better.</h2></div><span class="muted arc-section-note">Pass & play</span></div><div class="arc-party-feature"><button type="button" class="arc-party-picture arc-coral" data-open-game="imposter" aria-label="Play Imposter">${art('imposter')}<span class="arc-party-caption">KEEP A STRAIGHT FACE.</span></button><div class="arc-party-copy"><div class="arc-inline-meta"><span class="badge">3–10 players</span><span class="badge">Same device</span></div><h3 data-i18n="play.imposter.pitch">Someone doesn’t know the word.</h3><p>Pass the phone. Give a clue. Find the friend who’s bluffing.</p><div class="arc-party-actions"><button class="button" data-open-game="imposter">Play Imposter</button><button class="button ghost" data-rules="imposter">How to play</button></div></div></div></section>
    <div class="arc-discovery-ad">${ctx.sponsor('banner')}</div>
    <section class="section arc-library" id="arc-library"><div class="section-heading"><div><span class="eyebrow">YOUR NEXT LITTLE RESET</span><h2>Pick your kind of break.</h2></div></div><div class="arc-toolbar"><div class="arc-filters" role="group" aria-label="Game collections">${['All games','Solo reset','With friends','Brain games'].map(tag=>`<button class="chip ${browse.filter===tag?'active':''}" data-game-filter="${tag}" aria-pressed="${browse.filter===tag}">${tag}</button>`).join('')}</div><label class="arc-search">${ctx.icon('search')}<input type="search" aria-label="Search games" placeholder="Find a game…" value="${ctx.esc(browse.query)}" data-game-search></label></div><div class="arc-card-grid" data-game-catalog>${catalog(ctx)}</div></section>
    <section class="section arc-bottom-grid"><div class="arc-offline-card"><div class="arc-icon-disc">${ctx.icon('download')}</div><span class="eyebrow">TAKE IT OFFLINE</span><h2>Less signal.<br>Still a good time.</h2><p>Save the games for your next network break.</p><button class="button secondary" data-game-offline>Check offline pack</button><p class="arc-small" data-offline-message role="status"></p></div><div class="arc-online-card"><h2>One device.<br>Everyone in.</h2><p>A party round, a quick rivalry or a little strategy. Share a screen and play together.</p><button class="button ghost" data-online-info>Multiplayer options</button><span class="arc-small">Same device. Good company.</span></div></section>
  </div>`;
}
const rules={
  ...extraRules,
  tictactoe:{title:'Three in a row.',steps:['Player X begins. Take turns choosing an empty square.','Make a straight line of three: across, down or diagonally.','A full board without a line is a draw. Start another round for a friendly rematch.'],controls:'Tap a square or use Tab and Enter. Two players share this device.'},
  '2048':{title:'Make the numbers meet.',steps:['Move every tile in one direction using the controls, a swipe or arrow keys while the board is focused.','Equal neighbours merge once per move. Every successful move adds a new tile.','Reach 2048, then keep going if you like. Undo is available for the last move.'],controls:'Tap the board to focus keyboard input. Swipe within the board on touchscreens.'},
  snake:{title:'A snack-sized classic.',steps:['Choose a pace and start the game. Steer the snake towards the coral food.','Each snack makes the snake longer and adds 10 points.','Avoid the edges and your own tail. Pause whenever you need a breather.'],controls:'Arrow keys or WASD when the board is focused. Touch direction buttons and swipes also work. Space pauses.'},
  memory:{title:'A match for your memory.',steps:['Turn over two cards and look for the same symbol.','Matched pairs stay visible. Different cards turn back over.','Find all eight pairs in as few moves as you can.'],controls:'Tap a card or use Tab and Enter. A move is a pair of revealed cards.'},
  connect4:{title:'Four makes a line.',steps:['Lime and Coral take turns choosing a column.','The disc falls to the lowest available space.','Connect four of your discs horizontally, vertically or diagonally to win.'],controls:'Tap a numbered column. Two players share the device; the current turn stays visible.'},
  imposter:{title:'Keep a straight face.',steps:['Choose 3–10 players and a word pack. Everyone uses the same phone.','Pass the phone privately. Everyone except one imposter sees the same secret word.','Take turns giving one related clue, then discuss who might be bluffing.','Pass the phone again for private votes. A unique highest vote count naming the imposter wins for the group; a tie lets the imposter escape.'],controls:'No rooms or accounts are created by the game. Roles and names live only in this tab.'}
};
function instructions(ctx,id){const r=rules[id];return `<div class="arc-instructions"><span class="eyebrow">HOW TO PLAY</span><h3>${r.title}</h3><ol>${r.steps.map(s=>`<li>${s}</li>`).join('')}</ol><p class="arc-small">${r.controls}</p></div>`;}
function stage(ctx,id){
  const g=getGame(id);
  if(extraGameIds.includes(id))return renderExtraGame(ctx,id,g);
  if(id==='tictactoe'){
    const status=g.winner==='draw'?'A friendly draw. Rematch?':g.winner?messageSpan('games.roundWinner',{player:g.winner}):messageSpan('games.playerTurn',{player:g.turn});
    return `<div class="arc-stage-top"><span class="badge">${messageSpan('games.round',{number:g.round})}</span><span class="arc-small">X ${g.wins.X} · O ${g.wins.O} · Draws ${g.wins.draw}</span></div><p class="arc-game-status" role="status" aria-live="polite">${status}</p><div class="arc-xo-board" role="group" aria-label="Tic Tac Toe board">${g.board.map((v,i)=>`<button class="arc-xo-cell ${v==='X'?'xo-x':v==='O'?'xo-o':''} ${g.line.includes(i)?'winning':''}" data-xo-cell="${i}" aria-label="${ctx.esc(messageText('grid.cell',{row:Math.floor(i/3)+1,column:i%3+1}))}, ${v||localText('Empty','games')}" ${v||g.winner?'disabled':''}>${v==='X'?'×':v==='O'?'○':''}</button>`).join('')}</div><div class="arc-stage-actions"><button class="button" data-game-action="new-round">New round</button><button class="button secondary" data-game-action="reset-scores">Reset score</button></div>`;
  }
  if(id==='2048'){
    const best=Math.max(g.score,ctx.read('game-best-2048',0));
    return `<div class="arc-stage-top"><div class="arc-score"><span>Score</span><strong>${number(g.score)}</strong></div><div class="arc-score"><span>Best on this device</span><strong>${number(best)}</strong></div></div><div class="arc-number-board" data-key-board tabindex="0" role="group" aria-label="2048 board. Use arrow keys or swipe to move.">${g.board.map(v=>`<div class="arc-number-tile tile-${v||0} ${v>=1024?'tile-small':''}">${v||''}</div>`).join('')}</div><p class="arc-game-status" role="status">${g.over?'No moves left. A fresh board is waiting.':g.won&&!g.continue?'2048! You made it. Keep the good thing going?':'Small moves. Clever combinations.'}</p>${g.won&&!g.continue?'<button class="button lime" data-game-action="keep-going">Keep playing</button>':''}<div class="arc-directions" aria-label="2048 move controls"><button data-direction="up" class="arc-dir-up" aria-label="Move up">Up</button><button data-direction="left" class="arc-dir-left" aria-label="Move left">Left</button><button data-direction="down" class="arc-dir-down" aria-label="Move down">Down</button><button data-direction="right" class="arc-dir-right" aria-label="Move right">Right</button></div><div class="arc-stage-actions"><button class="button secondary" data-game-action="undo" ${!g.undo?'disabled':''}>Undo move</button><button class="button" data-game-action="restart">New game</button></div>`;
  }
  if(id==='snake')return `<div class="arc-stage-top"><div class="arc-score"><span>Score</span><strong data-snake-score>${g.score}</strong></div><div class="arc-score"><span>Best on this device</span><strong data-snake-best>${Math.max(g.score,ctx.read('game-best-snake',0))}</strong></div><label class="arc-speed-label">Pace<select data-snake-speed aria-label="Snake pace" ${g.running?'disabled':''}><option value="230" ${g.speed===230?'selected':''}>Chill</option><option value="170" ${g.speed===170?'selected':''}>Classic</option><option value="110" ${g.speed===110?'selected':''}>Quick</option></select></label></div><div class="arc-snake-frame"><canvas class="arc-snake-canvas" data-key-board width="512" height="512" tabindex="0" role="img" aria-label="Snake game board. Use arrow keys, WASD, swipes or the direction controls."></canvas>${!g.running?`<div class="arc-snake-overlay"><strong>${g.over?'That was a good run.':g.started?'A little breather.':'Ready for a little nostalgia?'}</strong><button class="button lime" data-game-action="snake-toggle">${g.over?'Play again':g.started?'Resume':'Start game'}</button></div>`:''}</div><p class="arc-game-status" data-snake-status role="status">${g.message}</p><div class="arc-directions" aria-label="Snake controls"><button data-direction="up" class="arc-dir-up">Up</button><button data-direction="left" class="arc-dir-left">Left</button><button data-direction="down" class="arc-dir-down">Down</button><button data-direction="right" class="arc-dir-right">Right</button></div><div class="arc-stage-actions"><button class="button" data-game-action="snake-toggle">${g.over?'Play again':g.running?'Pause game':g.started?'Resume game':'Start game'}</button><button class="button secondary" data-game-action="restart">New game</button></div>`;
  if(id==='memory')return `<div class="arc-stage-top"><div class="arc-score"><span>Moves</span><strong>${g.moves}</strong></div><div class="arc-score"><span>Pairs</span><strong>${g.matched.length/2} / 8</strong></div><div class="arc-score"><span>Best</span><strong>${ctx.read('game-best-memory',0)||'—'}</strong></div></div><div class="arc-memory-board" role="group" aria-label="Memory cards">${g.cards.map((v,i)=>{const show=g.open.includes(i)||g.matched.includes(i);return `<button class="arc-memory-card ${show?'revealed':''} ${g.matched.includes(i)?'matched':''}" data-memory-cell="${i}" aria-label="Card ${i+1}${show?', '+v:', hidden'}${g.matched.includes(i)?', matched':''}" ${g.matched.includes(i)?'disabled':''}><span aria-hidden="true">${show?v:'✳'}</span></button>`;}).join('')}</div><p class="arc-game-status" role="status">${g.matched.length===16?messageSpan('games.memoryWin',{moves:g.moves}):'A little focus. One pair at a time.'}</p><div class="arc-stage-actions"><button class="button" data-game-action="restart">Shuffle & play again</button></div>`;
  if(id==='connect4')return `<div class="arc-stage-top"><span class="arc-player-label" data-no-translate><i class="disc-1"></i>Lime</span><span class="badge">Same device · 2 players</span><span class="arc-player-label" data-no-translate><i class="disc-2"></i>Coral</span></div><p class="arc-game-status" role="status">${g.winner===3?'A full board. A very good draw.':g.winner?messageSpan('games.fourWinner',{player:g.winner===1?'Lime':'Coral'}):messageSpan('games.fourTurn',{player:g.turn===1?'Lime':'Coral'})}</p><div class="arc-four-columns" aria-label="Choose a column">${Array.from({length:7},(_,i)=>`<button data-four-col="${i}" aria-label="Drop in column ${i+1}" ${g.board[0][i]||g.winner?'disabled':''}>${i+1}</button>`).join('')}</div><div class="arc-four-board" role="img" aria-label="Four in a Row board">${g.board.map((row,y)=>row.map((v,x)=>`<span class="arc-four-cell disc-${v} ${g.line.some(([r,c])=>r===y&&c===x)?'winning':''}" aria-label="${ctx.esc(messageText('grid.cell',{row:y+1,column:x+1}))}: ${v===1?'Lime':v===2?'Coral':localText('Empty','games')}"></span>`).join('')).join('')}</div><div class="arc-stage-actions"><button class="button" data-game-action="restart">New round</button></div>`;
  return imposterStage(ctx,g);
}
function imposterStage(ctx,g){
  const esc=ctx.esc;
  if(g.phase==='setup')return `<div class="arc-imposter-intro"><span class="arc-mystery-face" aria-hidden="true">?</span><h2>Get the gang together.</h2><p>One phone. A secret word. Someone’s bluffing.</p></div><form data-imposter-setup class="arc-imposter-form"><div class="grid-2"><label class="field"><span class="field-label">Number of players</span><input class="input" type="number" min="3" max="10" step="1" name="count" value="${g.count}" required></label><label class="field"><span class="field-label">Word pack</span><select class="input" name="pack">${Object.keys(packs).map(p=>`<option ${g.pack===p?'selected':''}>${p}</option>`).join('')}</select></label></div><label class="field"><span class="field-label">Player names <span class="muted">(optional)</span></span><textarea class="input" name="names" rows="2" placeholder="Aarav, Diya, Riya, Kabir">${esc(g.names.join(', '))}</textarea><span class="arc-small">Separate names with commas. Leave blank to use Player 1, Player 2…</span></label>${g.error?`<p class="arc-error" role="alert">${esc(g.error)}</p>`:''}<button class="button lime" type="submit">Deal the secret roles</button><p class="arc-small">Same-device party game. Player names and roles stay in this tab.</p></form>`;
  if(g.phase==='reveal'){
    const current=g.names[g.index],imposter=g.index===g.imposter;
    return `<div class="arc-secret-card ${g.revealed?'is-revealed':''}"><span class="eyebrow">${messageSpan('games.playerPosition',{number:g.index+1,total:g.count})}</span><h2>${g.revealed?messageSpan('games.roleFor',{player:current}):messageSpan('games.passTo',{player:current})}</h2>${g.revealed?`<div class="arc-role-symbol" aria-hidden="true">${imposter?'?':'✦'}</div><span class="arc-secret-label">${imposter?'YOUR ROLE':'YOUR SECRET WORD'}</span><strong class="arc-secret-word" ${imposter?'':'data-no-translate'}>${imposter?'The imposter':esc(g.word)}</strong><p>${imposter?'Listen carefully. Blend in. Your clue should sound like you know the word.':'Give a related clue when it’s your turn. Keep the actual word to yourself.'}</p><button class="button lime" data-game-action="hide-role">${g.index===g.count-1?'Hide & gather the group':'Hide & pass the phone'}</button>`:`<div class="arc-role-symbol" aria-hidden="true">✳</div><p>Make sure only you can see the screen. Your role will appear when you’re ready.</p><button class="button lime" data-game-action="reveal-role">Reveal my role</button>`}</div>`;
  }
  if(g.phase==='clues')return `<div class="arc-clue-card"><span class="eyebrow">EVERYONE’S IN</span><h2>One clue each.<br>Keep it casual.</h2><p>Go around the group in the order below. Say one word related to the secret. The imposter should try to blend in.</p><ol class="arc-player-order">${g.order.map(i=>`<li data-no-translate>${esc(g.names[i])}</li>`).join('')}</ol><div class="arc-discussion-clock"><strong data-imposter-clock>${Math.floor(g.seconds/60)}:${String(g.seconds%60).padStart(2,'0')}</strong><span>Optional discussion timer</span></div><div class="arc-stage-actions"><button class="button secondary" data-game-action="discussion-timer">${g.running?'Pause timer':g.seconds===0?'Restart timer':'Start timer'}</button><button class="button" data-game-action="begin-vote">Ready to vote</button></div><p class="arc-small">Discuss together. Votes will be private on this device.</p></div>`;
  if(g.phase==='vote')return `<div class="arc-vote-card"><span class="eyebrow">${messageSpan('games.privateVote',{number:g.index+1,total:g.count})}</span><h2>${g.ballotOpen?messageSpan('games.voteFor',{player:g.names[g.index]}):messageSpan('games.passTo',{player:g.names[g.index]})}</h2>${g.ballotOpen?`<form data-imposter-vote><fieldset><legend>Choose the player you suspect.</legend><div class="arc-ballot-options">${g.names.map((n,i)=>i===g.index?'':`<label class="arc-ballot-option"><input type="radio" name="suspect" value="${i}" required><span data-no-translate>${esc(n)}</span></label>`).join('')}</div></fieldset><button class="button lime" type="submit">Lock my vote & hide</button></form>`:'<p>Only the named player should look at this screen. Your vote stays hidden until everyone has chosen.</p><button class="button lime" data-game-action="open-ballot">Open my ballot</button>'}</div>`;
  const counts=g.names.map((_,i)=>g.votes.filter(v=>v===i).length),max=Math.max(...counts),leaders=counts.flatMap((v,i)=>v===max?[i]:[]),found=leaders.length===1&&leaders[0]===g.imposter;
  return `<div class="arc-imposter-result"><span class="eyebrow">THE REVEAL</span><div class="arc-result-symbol" aria-hidden="true">${found?'✦':'?'}</div><h2>${found?'Caught in the act.':'A very convincing performance.'}</h2><p>${messageSpan('games.imposterReveal',{player:g.names[g.imposter]})}</p><div class="arc-word-reveal"><span>The secret word</span><strong data-no-translate>${esc(g.word)}</strong></div><p>${found?'The group found the imposter. Teamwork looks good on you.':leaders.length>1?'The vote was tied. The imposter slips away this round.':'The group picked someone else. The imposter wins this round.'}</p><div class="arc-vote-results">${g.names.map((n,i)=>`<div><span><span data-no-translate>${esc(n)}</span>${i===g.imposter?' · '+localText('Imposter','games'):''}</span><b>${messageSpan('games.votes',{count:counts[i]})}</b></div>`).join('')}</div><div class="arc-stage-actions"><button class="button lime" data-game-action="another-party-round">Another round</button><button class="button secondary" data-game-action="new-group">Change players</button></div></div>`;
}
function gamePage(ctx,id){
  const game=gameCatalog.find(g=>g.id===id);
  if(!game)return `<section class="empty"><h1>Game not found.</h1><p>Find your next little break in the arcade.</p><a class="button" data-nav="play" href="#play">Explore games</a></section>`;
  if(!ctx.can(game.access))return `<section class="arc-access card"><span class="eyebrow">A LITTLE MORE WITH COMMON</span>${art(id)}<h1>${game.title}</h1><p>${game.description}</p><p class="muted">A free account opens this game.</p><button class="button lime" data-open-game="${id}">Continue with a free account</button><a class="button ghost" data-nav="play" href="#play">Back to games</a></section>`;
  const related=gameCatalog.filter(g=>g.id!==id).slice(0,3);
  return `<div class="arc-game-page"><div class="arc-game-breadcrumb"><a href="#play" data-nav="play">All games</a><span>/</span><span>${game.title}</span></div><header class="arc-game-heading"><div><span class="eyebrow">YOUR LITTLE BREAK</span><h1>${game.title}</h1><p>${game.description}</p><div class="arc-inline-meta"><span class="badge">${game.players}</span><span class="badge">${modeLabel(game)}</span></div></div><button class="button secondary arc-save-label" data-save-game="${id}" aria-pressed="${ctx.isSaved('game',id)}">${ctx.icon('star')}${ctx.isSaved('game',id)?'Saved':'Save game'}</button></header><div class="arc-game-layout"><section class="arc-stage" data-game-stage aria-label="${ctx.esc(game.title)} play area">${stage(ctx,id)}</section><aside class="arc-game-aside">${instructions(ctx,id)}${id==='imposter'?'<div class="arc-privacy-note"><strong>A little party etiquette.</strong><p>Hide your role before passing the phone. A player can always inspect a shared device, so play with people you trust.</p></div>':''}</aside></div><section class="section arc-related"><div class="section-heading"><div><span class="eyebrow">WHEN YOU’RE READY FOR ANOTHER</span><h2>Keep the good break going.</h2></div><a class="button ghost" href="#play" data-nav="play">All games</a></div><div class="arc-card-grid">${related.map(g=>card(ctx,g)).join('')}</div></section><div class="arc-after-play-sponsor">${ctx.sponsor('inline')}</div></div>`;
}
export function render(ctx){return ctx.route==='game'?gamePage(ctx,ctx.id==='game'?'tictactoe':ctx.id):browsePage(ctx);}

export function mount(ctx){
  const root=ctx.root,id=ctx.id==='game'?'tictactoe':ctx.id;
  const allTimers=new Set();let snakeTimer=null,discussionTimer=null,disposed=false,touchStart=null;
  const later=(fn,ms)=>{const token=setTimeout(()=>{allTimers.delete(token);if(!disposed)fn();},ms);allTimers.add(token);return token;};
  const stageRoot=()=>root.querySelector('[data-game-stage]');
  const g=ctx.route==='game'&&gameCatalog.some(x=>x.id===id)&&ctx.can(gameCatalog.find(x=>x.id===id).access)?getGame(id):null;
  const disposeExtra=g&&extraGameIds.includes(id)?mountExtraGame(ctx,id,g):null;
  if(g&&id==='snake'){g.running=false;if(g.started&&!g.over)g.message='Paused. Resume when you’re ready.';}
  const focusBoard=()=>stageRoot()?.querySelector('[data-key-board]')?.focus({preventScroll:true});
  function update(focus=false){const node=stageRoot();if(!node||!g)return;node.innerHTML=localHTML(stage(ctx,id),"games");if(id==='snake')drawSnake();if(focus)focusBoard();}
  function saveBest(kind,score,low=false){const old=ctx.read('game-best-'+kind,0);if(low?(!old||score<old):score>old)ctx.save('game-best-'+kind,score);}
  function addPlay(){ctx.record('game',id,gameCatalog.find(x=>x.id===id)?.title||id);}
  function openGame(gameId){const game=gameCatalog.find(x=>x.id===gameId);if(!game)return;ctx.requireAccess(game.access,()=>{ctx.record('game',gameId,game.title);ctx.navigate('game/'+gameId);},game.title);}
  function move2048(direction){
    if(!g||g.over||g.won&&!g.continue)return;
    const before=[...g.board],oldScore=g.score;let gain=0;
    for(let line=0;line<4;line++){
      const indices=Array.from({length:4},(_,i)=>direction==='left'?line*4+i:direction==='right'?line*4+3-i:direction==='up'?i*4+line:(3-i)*4+line);
      const merged=mergeLine(indices.map(i=>g.board[i]));gain+=merged.gain;
      indices.forEach((index,i)=>g.board[index]=merged.values[i]);
    }
    if(before.every((v,i)=>v===g.board[i]))return;
    g.undo={board:before,score:oldScore,won:g.won,continue:g.continue};g.score+=gain;addTile(g);g.over=!movable2048(g.board);
    if(g.board.some(v=>v>=2048))g.won=true;saveBest('2048',g.score);update(true);
  }
  function drawSnake(){
    const canvas=root.querySelector('.arc-snake-canvas');if(!canvas||!g)return;
    const c=canvas.getContext('2d');if(!c)return;const size=512/16;
    c.fillStyle='#142326';c.fillRect(0,0,512,512);
    c.strokeStyle='#243638';c.lineWidth=1;for(let i=0;i<=16;i++){c.beginPath();c.moveTo(i*size,0);c.lineTo(i*size,512);c.stroke();c.beginPath();c.moveTo(0,i*size);c.lineTo(512,i*size);c.stroke();}
    g.body.forEach((p,i)=>{c.fillStyle=i===0?'#DEFF7A':'#9FBA62';c.beginPath();c.roundRect(p.x*size+3,p.y*size+3,size-6,size-6,i===0?9:5);c.fill();});
    const head=g.body[0];c.fillStyle='#111D21';const eyeX=g.dir.x?head.x*size+size/2+g.dir.x*6:head.x*size+10,eyeY=g.dir.y?head.y*size+size/2+g.dir.y*6:head.y*size+10;c.beginPath();c.arc(eyeX,eyeY,2.5,0,Math.PI*2);c.fill();c.beginPath();c.arc(g.dir.x?eyeX:eyeX+12,g.dir.y?eyeY:eyeY+12,2.5,0,Math.PI*2);c.fill();
    c.fillStyle='#FF795F';c.beginPath();c.arc(g.food.x*size+size/2,g.food.y*size+size/2,10,0,Math.PI*2);c.fill();
    const score=root.querySelector('[data-snake-score]');if(score)score.textContent=g.score;
    const best=root.querySelector('[data-snake-best]');if(best)best.textContent=Math.max(g.score,ctx.read('game-best-snake',0));
  }
  function stopSnake(){clearInterval(snakeTimer);snakeTimer=null;}
  function tickSnake(){
    if(!g.running||disposed)return;g.dir={...g.next};const head={x:g.body[0].x+g.dir.x,y:g.body[0].y+g.dir.y},eating=head.x===g.food.x&&head.y===g.food.y;
    const body=eating?g.body:g.body.slice(0,-1);
    if(head.x<0||head.x>=16||head.y<0||head.y>=16||body.some(p=>p.x===head.x&&p.y===head.y)){g.over=true;g.running=false;g.message='A good run. Fancy another?';stopSnake();saveBest('snake',g.score);update();return;}
    g.body.unshift(head);
    if(eating){g.score+=10;saveBest('snake',g.score);const empty=[];for(let y=0;y<16;y++)for(let x=0;x<16;x++)if(!g.body.some(p=>p.x===x&&p.y===y))empty.push({x,y});if(!empty.length){g.running=false;g.over=true;g.message='The whole board is yours. Incredible!';stopSnake();update();return;}g.food=choice(empty);}
    else g.body.pop();drawSnake();
  }
  function toggleSnake(){
    if(g.over){const speed=g.speed;Object.assign(g,initial('snake'),{speed});}
    g.running=!g.running;g.started=true;g.message=g.running?'Find the coral snack. Keep your cool.':'Paused. Your snake can wait.';
    stopSnake();if(g.running)snakeTimer=setInterval(tickSnake,g.speed);update(true);
  }
  function steer(direction){
    if(id==='2048'){move2048(direction);return;}
    if(id!=='snake'||g.over)return;const next={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}}[direction];if(!next)return;
    if(next.x===-g.dir.x&&next.y===-g.dir.y)return;g.next=next;focusBoard();
  }
  function dealParty(){g.phase='reveal';g.index=0;g.revealed=false;g.ballotOpen=false;g.imposter=Math.floor(Math.random()*g.count);g.word=choice(packs[g.pack]);g.order=shuffle(Array.from({length:g.count},(_,i)=>i));g.votes=[];g.seconds=90;g.running=false;g.error='';update();}
  function stopDiscussion(){clearInterval(discussionTimer);discussionTimer=null;g.running=false;}
  function discussion(){
    if(g.running){stopDiscussion();update();return;}
    if(g.seconds<=0)g.seconds=90;g.running=true;const deadline=Date.now()+g.seconds*1000;
    discussionTimer=setInterval(()=>{g.seconds=Math.max(0,Math.ceil((deadline-Date.now())/1000));const clock=root.querySelector('[data-imposter-clock]');if(clock)clock.textContent=Math.floor(g.seconds/60)+':'+String(g.seconds%60).padStart(2,'0');if(!g.seconds){stopDiscussion();update();}},250);update();
  }
  function confirmRestart(title,run){ctx.modal(title,`<p>This will clear the current ${id==='tictactoe'?'round':'game'}.</p><div class="t-actions"><button class="button secondary" data-close-modal>Keep playing</button><button class="button" data-confirm-restart>Start again</button></div>`,dialog=>dialog.querySelector('[data-confirm-restart]').addEventListener('click',()=>{ctx.closeModal();run()}));}
  function click(e){
    const button=e.target.closest('button,[data-arc-scroll]');if(!button||!root.contains(button))return;
    if(button.dataset.openGame){openGame(button.dataset.openGame);return;}
    if(button.hasAttribute('data-arc-surprise')){openGame(choice(gameCatalog.filter(game=>ctx.can(game.access))).id);return;}
    if(button.dataset.saveGame){const game=gameCatalog.find(x=>x.id===button.dataset.saveGame);if(!game)return;ctx.requireAccess('member',()=>{const saved=ctx.toggleSaved('game',game.id,game.title);button.setAttribute('aria-pressed',String(saved));button.classList.toggle('is-saved',saved);button.setAttribute('aria-label',localText(saved?'Unsave':'Save','games')+' '+localText(game.title,'games'));if(button.classList.contains('arc-save-label'))button.innerHTML=localHTML(ctx.icon('star')+(saved?'Saved':'Save game'),"games");ctx.toast(saved?'Saved to your space.':'Removed from saved games.');},'Saved games');return;}
    if(button.dataset.gameFilter){browse.filter=button.dataset.gameFilter;root.querySelectorAll('[data-game-filter]').forEach(x=>{const active=x.dataset.gameFilter===browse.filter;x.classList.toggle('active',active);x.setAttribute('aria-pressed',String(active));});root.querySelector('[data-game-catalog]').innerHTML=localHTML(catalog(ctx),"games");return;}
    if(button.hasAttribute('data-clear-games')){browse.filter='All games';browse.query='';ctx.rerender();return;}
    if(button.hasAttribute('data-arc-scroll')){e.preventDefault();root.querySelector('#arc-library')?.scrollIntoView({behavior:ctx.state.prefs.reduceMotion||ctx.state.prefs.dataSaver?'auto':'smooth',block:'start'});return;}
    if(button.dataset.rules){ctx.modal('How to play '+gameCatalog.find(x=>x.id===button.dataset.rules).title,instructions(ctx,button.dataset.rules));return;}
    if(button.hasAttribute('data-online-info')){ctx.modal('Play together','<div class="arc-online-explainer"><h3>One phone. Everyone in.</h3><p>Play Imposter with 3–10 people. For two players, try Four in a Row, Tic Tac Toe, Dots &amp; Boxes, Reversi or Mancala.</p><p>Share one device and take turns together.</p></div>');return;}
    if(button.hasAttribute('data-game-offline')){checkOffline(button);return;}
    if(!g)return;
    if(button.dataset.direction){steer(button.dataset.direction);return;}
    if(button.dataset.xoCell!==undefined){const i=Number(button.dataset.xoCell);if(g.board[i]||g.winner)return;g.board[i]=g.turn;Object.assign(g,xoWinner(g.board));if(g.winner){g.wins[g.winner]++;addPlay();}else g.turn=g.turn==='X'?'O':'X';update();stageRoot()?.querySelector('[data-xo-cell]:not(:disabled)')?.focus({preventScroll:true});return;}
    if(button.dataset.memoryCell!==undefined){const i=Number(button.dataset.memoryCell);if(g.waiting||g.open.includes(i)||g.matched.includes(i))return;g.open.push(i);if(g.open.length===2){g.moves++;const [a,b]=g.open;if(g.cards[a]===g.cards[b]){g.matched.push(a,b);g.open=[];if(g.matched.length===16){saveBest('memory',g.moves,true);addPlay();}}else{g.waiting=true;later(()=>{g.open=[];g.waiting=false;update();},850);}}update();stageRoot()?.querySelector(`[data-memory-cell="${i}"]`)?.focus({preventScroll:true});return;}
    if(button.dataset.fourCol!==undefined){const col=Number(button.dataset.fourCol);if(g.winner||g.board[0][col])return;let row=5;while(g.board[row][col])row--;g.board[row][col]=g.turn;g.moves++;g.line=fourWinner(g.board,row,col);if(g.line.length){g.winner=g.turn;addPlay();}else if(g.moves===42)g.winner=3;else g.turn=g.turn===1?2:1;update();stageRoot()?.querySelector(`[data-four-col="${col}"]:not(:disabled)`)?.focus({preventScroll:true});return;}
    const action=button.dataset.gameAction;
    if(action==='restart'){const run=()=>{if(id==='snake')stopSnake();if(id==='memory'){for(const token of allTimers)clearTimeout(token);allTimers.clear();}const fresh=initial(id);Object.keys(g).forEach(k=>delete g[k]);Object.assign(g,fresh);update(id==='2048')};const active=id==='2048'&&g.score>0&&!g.over||id==='snake'&&g.started&&!g.over||id==='memory'&&g.moves>0&&g.matched.length<16||id==='connect4'&&g.moves>0&&!g.winner;active?confirmRestart('Start a new game?',run):run();return;}
    if(action==='new-round'){const run=()=>{const wins=g.wins,round=g.round+1;Object.assign(g,initial('tictactoe'),{wins,round,turn:round%2===0?'O':'X'});update()};g.board.some(Boolean)&&!g.winner?confirmRestart('Start a new round?',run):run();return;}
    if(action==='reset-scores'){const run=()=>{Object.assign(g,initial('tictactoe'));update()};Object.values(g.wins).some(Boolean)?confirmRestart('Reset the scores?',run):run();return;}
    if(action==='undo'&&g.undo){const previous=g.undo;Object.assign(g,previous,{undo:null,over:false});update(true);return;}
    if(action==='keep-going'){g.continue=true;update(true);return;}
    if(action==='snake-toggle'){toggleSnake();return;}
    if(action==='reveal-role'){g.revealed=true;update();return;}
    if(action==='hide-role'){g.revealed=false;if(g.index<g.count-1)g.index++;else g.phase='clues';update();return;}
    if(action==='discussion-timer'){discussion();return;}
    if(action==='begin-vote'){stopDiscussion();g.phase='vote';g.index=0;g.ballotOpen=false;update();return;}
    if(action==='open-ballot'){g.ballotOpen=true;update();return;}
    if(action==='another-party-round'){dealParty();return;}
    if(action==='new-group'){stopDiscussion();g.phase='setup';g.error='';update();return;}
  }
  async function checkOffline(button){
    const message=root.querySelector('[data-offline-message]');button.disabled=true;setText(button,'Checking…',"games");
    try{const status=await ctx.getOfflineStatus();if(disposed)return;if(status.installed){setText(message,'Ready for offline play on this device.',"games");setText(button,'Offline pack ready',"games");button.disabled=false;}
      else if(!status.supported){setText(message,'Offline installation is unavailable in this browser. You can still play in this open tab.',"games");setText(button,'Offline unavailable',"games");}
      else{setText(message,'Save the pack in My space to play offline.',"games");setText(button,'Open offline settings',"games");button.disabled=false;button.removeAttribute('data-game-offline');button.setAttribute('data-nav','you/preferences');}}
    catch{if(!disposed){setText(message,'Could not check the pack. Try again with a connection.',"games");setText(button,'Try again',"games");button.disabled=false;}}
  }
  function input(e){if(e.target.matches('[data-game-search]')){browse.query=e.target.value;root.querySelector('[data-game-catalog]').innerHTML=localHTML(catalog(ctx),"games");}if(g&&id==='snake'&&e.target.matches('[data-snake-speed]')){g.speed=Number(e.target.value);}}
  function submit(e){
    if(!g||id!=='imposter')return;
    if(e.target.matches('[data-imposter-setup]')){e.preventDefault();const form=new FormData(e.target),count=Number(form.get('count')),names=String(form.get('names')||'').split(/[,\n]/).map(n=>n.trim().slice(0,24)).filter(Boolean),pack=String(form.get('pack'));
      if(!Number.isInteger(count)||count<3||count>10){g.error='Choose a whole number between 3 and 10.';update();return;}
      g.count=count;g.pack=Object.keys(packs).includes(pack)?pack:'Campus';g.names=names;
      if(names.length&&names.length!==count){g.error=`Add ${count} names, or leave the name field empty.`;update();return;}
      if(names.length&&new Set(names.map(n=>n.toLowerCase())).size!==names.length){g.error='Give each player a different name so votes are clear.';update();return;}
      if(!names.length)g.names=Array.from({length:count},(_,i)=>'Player '+(i+1));dealParty();addPlay();
    }
    if(e.target.matches('[data-imposter-vote]')){e.preventDefault();const raw=new FormData(e.target).get('suspect');if(raw===null)return;const vote=Number(raw);if(!Number.isInteger(vote)||vote<0||vote>=g.count||vote===g.index)return;g.votes.push(vote);g.ballotOpen=false;if(g.index<g.count-1)g.index++;else g.phase='result';update();}
  }
  function key(e){if(!g||!['2048','snake'].includes(id)||!stageRoot()?.contains(e.target)||e.target.matches('input,textarea,select'))return;const direction={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'}[e.key];if(direction){e.preventDefault();steer(direction);}else if(id==='snake'&&e.code==='Space'){e.preventDefault();toggleSnake();}}
  function pointerDown(e){if(!g||!['2048','snake'].includes(id)||!e.target.closest('[data-key-board]'))return;touchStart={x:e.clientX,y:e.clientY};}
  function pointerUp(e){if(!touchStart||!g)return;const dx=e.clientX-touchStart.x,dy=e.clientY-touchStart.y;touchStart=null;if(Math.max(Math.abs(dx),Math.abs(dy))<24)return;steer(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');}
  function hidden(){if(!document.hidden||!g)return;if(id==='snake'&&g.running){g.running=false;g.message='Paused while you were away.';stopSnake();update();}if(id==='imposter'&&g.revealed){g.revealed=false;update();}if(id==='imposter'&&g.ballotOpen){g.ballotOpen=false;update();}}
  function overlay(event){if(!event.detail?.open||!g)return;if(id==='snake'&&g.running){g.running=false;g.message='Paused. Resume when you’re ready.';stopSnake();update()}if(id==='imposter'){g.revealed=false;g.ballotOpen=false;if(g.running)stopDiscussion();update()}}
  window.addEventListener('common-overlay',overlay);
  root.addEventListener('click',click);root.addEventListener('input',input);root.addEventListener('change',input);root.addEventListener('submit',submit);root.addEventListener('keydown',key);root.addEventListener('pointerdown',pointerDown);root.addEventListener('pointerup',pointerUp);document.addEventListener('visibilitychange',hidden);
  if(g&&id==='snake')update();
  return ()=>{disposed=true;disposeExtra?.();window.removeEventListener('common-overlay',overlay);root.removeEventListener('click',click);root.removeEventListener('input',input);root.removeEventListener('change',input);root.removeEventListener('submit',submit);root.removeEventListener('keydown',key);root.removeEventListener('pointerdown',pointerDown);root.removeEventListener('pointerup',pointerUp);document.removeEventListener('visibilitychange',hidden);stopSnake();clearInterval(discussionTimer);for(const token of allTimers)clearTimeout(token);if(g&&id==='snake')g.running=false;if(g&&id==='memory'&&g.waiting){g.open=[];g.waiting=false;}if(g&&id==='imposter'){g.revealed=false;g.ballotOpen=false;g.running=false;}};
}
