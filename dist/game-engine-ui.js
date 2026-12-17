import {t as messageText,th as messageHTML,escapeHTML as escapeMessage,html as localHTML} from './i18n.js';
import {extraGameIds,createExtraGame,createSudoku,enterSudoku,sudokuConflicts,sudokuCandidates,createMines,flagMine,revealMine,chordMine,createWordSearch,findWord,createSliding,slideTile,slidingNeighbours,createDots,drawEdge,reversiMoves,playReversi,nextSequence,pressSequence,sowMancala} from './game-engine-puzzles.js';

export {extraGameIds,createExtraGame};
export const extraRules={
  sudoku:{title:'A little order in the day.',steps:['Complete every row, column and 3 × 3 box with the numbers 1–9.','The darker starting numbers stay fixed. Choose a square and use the number pad.','Pencil notes help you plan. Undo, a number check and individual hints are available.'],controls:'Arrow keys select a square. Type 1–9, Backspace to erase, or N to switch pencil notes. Every generated puzzle has one solution.'},
  minesweeper:{title:'Think before the next square.',steps:['Open every square that does not contain a mine. The first square and its neighbours are safe.','A number tells you how many mines touch that square, including diagonally.','Switch to Flag mode to mark a suspected mine. Select an open number to clear its neighbours when the matching number of flags is in place.'],controls:'Tap a square to open it. Right-click or use Flag mode to place a flag. Arrow keys move, Enter opens, F flags. A wrong flag can make a chord hit a mine.'},
  'word-search':{title:'Good words, hiding in plain sight.',steps:['Find the words listed below the board.','Choose the first letter, then the last letter of a word. Words run across, down or diagonally, in either direction.','Found words stay highlighted. Try another word pack for a fresh board.'],controls:'Tap two endpoints, or use arrow keys and Enter. Escape clears a selection. The word puzzle uses English words in every interface language.'},
  'sliding-puzzle':{title:'Put a little order back.',steps:['Arrange the tiles from 1 upwards, with the empty square at the bottom right.','Only tiles directly next to the empty square can move.','Try the 3 × 3 board for a quick reset or the 4 × 4 board for a longer challenge.'],controls:'Tap a neighbouring tile. Arrow keys move the empty square. Every shuffle is created with legal moves, so it can be solved.'},
  'dots-boxes':{title:'One more line. One more box.',steps:['Two players take turns joining neighbouring dots.','Complete the fourth side of a box to claim it and take another turn.','The player with the most boxes wins when the board is full.'],controls:'Two players share this device. Tap an open edge, or use Tab and Enter. A single line can complete two boxes.'},
  reversi:{title:'A small move can turn it all.',steps:['Player 1 starts. Place a disc on a marked square to trap the other colour between your new disc and an existing disc.','Every trapped line flips to your colour, across, down or diagonally.','A player with no legal move passes automatically. When neither player can move, the larger disc count wins.'],controls:'Two players share this device. Choose a marked square. Arrow keys move, Enter places a disc. P1 and P2 markers distinguish players as well as colour.'},
  sequence:{title:'Watch. Remember. Repeat.',steps:['Start with one glowing pad, then repeat the pattern.','Each round adds one more pad to remember.','Complete a pattern to advance. Replay it whenever you need another look.'],controls:'Use the four numbered pads or keys 1–4 while the game is focused. This game is silent. Pause hides the pattern and resume replays the current round.'},
  mancala:{title:'Make every seed count.',steps:['Player 1 uses the lower six pits; Player 2 uses the upper six. Choose a pit from your own row.','Seeds move counterclockwise, one per pit, including your store but skipping the other player’s store. Landing in your store gives another turn.','Finish in an empty pit on your side to capture that seed and the opposite seeds. When either row is empty, all remaining seeds go to their owner’s store.'],controls:'Two players share this device. Tap a pit or use Tab and Enter. The most seeds in a store wins. This version uses Kalah rules.'}
};
const score=(label,value)=>`<div class="arc9-metric"><span>${label}</span><strong>${value}</strong></div>`;
const esc=(ctx,s)=>ctx.esc(String(s));
const cellLabel=(i,w)=>messageText('grid.cell',{row:Math.floor(i/w)+1,column:i%w+1});
const action=(name,label,extra='')=>`<button class="button secondary small" data-xg-action="${name}" ${extra}>${label}</button>`;
const toolbar=(g,extra='',undo=false)=>`<div class="arc9-toolbar">${extra}${undo?action('undo','Undo',g.history?.length?'':'disabled'):''}${action('pause',g.paused?'Resume':'Pause',g.over?'disabled':'')}${action('restart','New game')}</div>`;
const pauseBoard=()=>'<div class="arc9-paused"><span aria-hidden="true">Ⅱ</span><h3>A little breather.</h3><button class="button lime" data-xg-action="pause">Resume game</button></div>';
// The pure game engine keeps deterministic English messages; this small adapter
// gives its parameterized states stable identities without translating game data.
const engineMessages=[
  [/^Watch: ([1-4])$/,'games.patternStep',['number']],
  [/^(\d+) (?:number needs|numbers need) another look\.$/,'games.checkCount',['count']],
  [/^A hint filled row (\d+), column (\d+)\.$/,'games.hintCell',['row','column']],
  [/^([A-Z]+) found\.$/,'games.wordFound',['word']],
  [/^Player ([12]) wins the board\.$/,'games.boardWinner',['player']],
  [/^Box claimed\. Player ([12]) goes again\.$/,'games.boxAgain',['player']],
  [/^Player ([12]): choose an open edge\.$/,'games.edgeTurn',['player']],
  [/^Player ([12]) wins\.$/,'games.winner',['player']],
  [/^Player ([12]) has no legal move\. Player ([12]) plays again\.$/,'games.noMove',['skipped','player']],
  [/^Player ([12]): choose a marked square\.$/,'games.markedTurn',['player']],
  [/^Player ([12]) captured (\d+) seeds\. Player ([12]) plays next\.$/,'games.captured',['player','count','next']],
  [/^Landed in your store\. Player ([12]) goes again\.$/,'games.storeAgain',['player']],
  [/^Player ([12]): choose a pit from the lower row\.$/,'games.lowerPit',['player']],
  [/^Player ([12]): choose a pit from the upper row\.$/,'games.upperPit',['player']]
];
function engineMessage(ctx,message){
  for(const [pattern,id,keys] of engineMessages){
    const match=pattern.exec(message);if(!match)continue;
    const params=Object.fromEntries(keys.map((key,index)=>[key,match[index+1]]));
    return `<span data-i18n="${id}" data-i18n-params="${escapeMessage(JSON.stringify(params))}">${messageHTML(id,params)}</span>`;
  }
  return esc(ctx,message);
}
const status=(ctx,g)=>`<p class="arc9-status ${g.over?'is-finished':''}" role="status" aria-live="polite">${g.paused?esc(ctx,'Paused. Your game will wait.'):engineMessage(ctx,g.message)}</p>`;
const select=(id,label,options,value)=>`<label class="arc9-select"><span>${label}</span><select data-xg-option="${id}">${options.map(([v,t])=>`<option value="${v}" ${String(value)===String(v)?'selected':''}>${t}</option>`).join('')}</select></label>`;
function sudokuUI(ctx,g){
  const conflicts=sudokuConflicts(g.board),filled=g.board.filter(Boolean).length,selected=g.selected;
  const board=`<div class="arc9-sudoku arc9-key-grid" data-xg-board="sudoku" role="group" aria-label="Sudoku board">${g.board.map((v,i)=>{
    const r=Math.floor(i/9),c=i%9,peer=selected>=0&&(Math.floor(selected/9)===r||selected%9===c||Math.floor(Math.floor(selected/9)/3)===Math.floor(r/3)&&Math.floor(selected%9/3)===Math.floor(c/3));
    const label=cellLabel(i,9)+(v?', '+v:', empty')+(g.givens[i]?', fixed':'')+(conflicts.has(i)?', repeated number':'')+(!v&&g.notes[i].length?', notes '+g.notes[i].join(', '):'');
    return `<button class="arc9-sudoku-cell ${g.givens[i]?'given':''} ${i===selected?'selected':''} ${peer?'peer':''} ${conflicts.has(i)?'conflict':''} ${c===2||c===5?'box-right':''} ${r===2||r===5?'box-bottom':''}" data-xg-cell="${i}" tabindex="${i===selected?0:-1}" aria-label="${esc(ctx,label)}" aria-pressed="${i===selected}">${v||`<span class="arc9-pencil" aria-hidden="true">${[1,2,3,4,5,6,7,8,9].map(n=>`<i>${g.notes[i].includes(n)?n:''}</i>`).join('')}</span>`}</button>`;
  }).join('')}</div><div class="arc9-numberpad" aria-label="Sudoku number pad">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-xg-number="${n}" aria-label="Enter ${n}" ${g.over?'disabled':''}>${n}</button>`).join('')}</div>`;
  return `<div class="arc9-metrics">${score('Filled',filled+' / 81')}${score('Hints',g.hints)}${score('Moves',g.moves)}</div>${status(ctx,g)}${g.paused?pauseBoard():board}${toolbar(g,action('notes','Pencil notes',`aria-pressed="${g.notesMode}"`)+action('erase','Erase')+action('check','Check')+action('hint','Hint'),true)}`;
}
function minesUI(ctx,g){
  const remaining=g.mineCount-g.flags.filter(Boolean).length;
  const board=`<div class="arc9-mines arc9-key-grid" style="--cells:${g.width}" data-xg-board="minesweeper" role="group" aria-label="Minesweeper board">${g.numbers.map((n,i)=>{
    const shown=g.revealed[i],mine=g.over&&g.mines[i],flag=g.flags[i],wrong=g.over&&flag&&!g.mines[i];
    const text=mine?'✹':wrong?'×':flag?'⚑':shown?(n||''):'';
    const label=cellLabel(i,g.width)+', '+(mine?'mine':wrong?'incorrect flag':flag?'flagged':shown?n+' nearby mines':'covered');
    return `<button class="arc9-mine ${shown?'open':''} ${flag?'flagged':''} ${mine?'mine':''} ${g.hit===i?'hit':''} n${n}" data-xg-cell="${i}" tabindex="${(g.focusCell||0)===i?0:-1}" aria-label="${esc(ctx,label)}" ${g.over?'aria-disabled="true"':''}>${text}</button>`;
  }).join('')}</div>`;
  return `<div class="arc9-metrics">${score('Flags left',remaining)}${score('Cleared',g.revealed.filter((v,i)=>v&&!g.mines[i]).length+' / '+(g.width**2-g.mineCount))}${score('Moves',g.moves)}</div>${status(ctx,g)}${g.paused?pauseBoard():board}${toolbar(g,`<div class="arc9-mode" role="group" aria-label="Minesweeper input mode"><button data-xg-action="reveal-mode" class="${!g.flagMode?'active':''}" aria-pressed="${!g.flagMode}">Open</button><button data-xg-action="flag-mode" class="${g.flagMode?'active':''}" aria-pressed="${g.flagMode}">⚑ Flag</button></div>`)}`;
}
function wordsUI(ctx,g){
  const foundCells=new Set(g.found.flatMap(p=>p.path));
  const board=`<div class="arc9-words arc9-key-grid" style="--cells:${g.width}" data-xg-board="word-search" data-no-translate role="group" aria-label="English word search board">${g.board.map((letter,i)=>`<button class="arc9-letter ${foundCells.has(i)?'found':''} ${g.selected===i?'selected':''}" data-xg-cell="${i}" tabindex="${(g.focusCell||0)===i?0:-1}" aria-label="${cellLabel(i,g.width)}, ${letter}${foundCells.has(i)?', found':''}" aria-pressed="${g.selected===i}">${letter}</button>`).join('')}</div><ul class="arc9-word-list" aria-label="Words to find">${g.placements.map(p=>`<li class="${g.found.some(f=>f.word===p.word)?'found':''}"><span aria-hidden="true">${g.found.some(f=>f.word===p.word)?'✓':'○'}</span><span lang="en" data-no-translate>${p.word}</span></li>`).join('')}</ul>`;
  return `<div class="arc9-metrics">${score('Found',g.found.length+' / '+g.placements.length)}${select('word-pack','Word pack',[['Campus','Campus'],['Nature','Nature']],g.pack)}</div>${status(ctx,g)}${g.paused?pauseBoard():board}${toolbar(g,action('clear-selection','Clear selection',g.selected<0?'disabled':''))}`;
}
function slidingUI(ctx,g){
  const neighbours=slidingNeighbours(g.board.indexOf(0),g.width);
  const board=`<div class="arc9-sliding" style="--cells:${g.width}" tabindex="0" data-xg-board="sliding-puzzle" role="group" aria-label="Sliding puzzle. Arrow keys move the empty square.">${g.board.map((n,i)=>n?`<button class="arc9-slide ${neighbours.includes(i)?'movable':''} ${n===i+1?'in-place':''}" data-xg-cell="${i}" aria-label="Tile ${n}${neighbours.includes(i)?', movable':''}" ${!neighbours.includes(i)||g.over?'disabled':''}>${n}</button>`:'<span class="arc9-slide blank" aria-label="Empty square"></span>').join('')}</div>`;
  return `<div class="arc9-metrics">${score('Moves',g.moves)}${score('In place',g.board.filter((n,i)=>n&&n===i+1).length+' / '+(g.board.length-1))}${select('sliding-size','Board',[[3,'3 × 3'],[4,'4 × 4']],g.width)}</div>${status(ctx,g)}${g.paused?pauseBoard():board}${toolbar(g,'',true)}`;
}
function dotsUI(ctx,g){
  const n=g.size,parts=[];
  for(let r=0;r<n*2-1;r++)for(let c=0;c<n*2-1;c++){
    if(r%2===0&&c%2===0){parts.push('<span class="arc9-dot" aria-hidden="true"></span>');continue;}
    if(r%2&&c%2){const owner=g.boxes[Math.floor(r/2)*(n-1)+Math.floor(c/2)];parts.push(`<span class="arc9-box player-${owner}" aria-label="${owner?'Player '+owner+' box':'Unclaimed box'}">${owner?'P'+owner:''}</span>`);continue;}
    const axis=r%2===0?'horizontal':'vertical',index=axis==='horizontal'?r/2*(n-1)+Math.floor(c/2):Math.floor(r/2)*n+c/2,owner=g[axis][index];
    parts.push(`<button class="arc9-edge ${axis} player-${owner}" data-xg-edge="${axis}:${index}" aria-label="${axis==='horizontal'?'Horizontal':'Vertical'} edge, row ${Math.floor(r/2)+1}, column ${Math.floor(c/2)+1}${owner?', Player '+owner:''}" ${owner||g.over?'disabled':''}><span></span></button>`);
  }
  return `<div class="arc9-metrics">${score('Player 1',g.scores[0])}<span class="badge">Same device</span>${score('Player 2',g.scores[1])}</div>${status(ctx,g)}${g.paused?pauseBoard():`<div class="arc9-dots turn-${g.turn}" style="--dots:${n};grid-template-columns:${Array.from({length:n*2-1},(_,i)=>i%2?'1fr':'18px').join(' ')};grid-template-rows:${Array.from({length:n*2-1},(_,i)=>i%2?'1fr':'18px').join(' ')}" role="group" aria-label="Dots and Boxes board">${parts.join('')}</div>`}${toolbar(g,'',true)}`;
}
function reversiUI(ctx,g){
  const legal=reversiMoves(g.board,g.turn),board=`<div class="arc9-reversi arc9-key-grid" data-xg-board="reversi" role="group" aria-label="Reversi board">${g.board.map((v,i)=>`<button class="arc9-reversi-cell ${legal.includes(i)?'legal':''} ${g.last===i?'last':''}" data-xg-cell="${i}" tabindex="${(g.focusCell??legal[0]??0)===i?0:-1}" aria-label="${cellLabel(i,8)}, ${v?'Player '+v:legal.includes(i)?'legal move':'empty'}" aria-disabled="${!legal.includes(i)||g.over}">${v?`<span class="arc9-disc player-${v}"><small>P${v}</small></span>`:legal.includes(i)&&!g.over?'<span class="arc9-legal-dot" aria-hidden="true"></span>':''}</button>`).join('')}</div>`;
  return `<div class="arc9-metrics">${score('Player 1',g.board.filter(v=>v===1).length)}<span class="badge">Same device</span>${score('Player 2',g.board.filter(v=>v===2).length)}</div>${status(ctx,g)}${g.paused?pauseBoard():board}${toolbar(g,'',true)}`;
}
function sequenceUI(ctx,g){
  const best=Math.max(g.best,Number(ctx.read('game-best-sequence',0))||0),labels=['Lime','Lilac','Coral','Sky'];
  const board=`<div class="arc9-sequence" tabindex="0" data-xg-board="sequence" role="group" aria-label="Sequence pads. Use keys 1 to 4.">${labels.map((label,i)=>`<button class="arc9-pad pad-${i} ${g.lit===i?'lit':''}" data-xg-pad="${i}" aria-label="Pad ${i+1}, ${label}" aria-disabled="${g.phase!=='input'||g.over}"><strong>${i+1}</strong><span>${label}</span></button>`).join('')}</div>`;
  const next=g.phase==='ready'?action('sequence-start','Start pattern'):g.phase==='round-complete'?action('sequence-next','Next round'):g.phase==='input'?action('sequence-replay','Replay pattern'):'';
  return `<div class="arc9-metrics">${score('Round',g.round)}${score('Best',best)}${score('Your steps',g.input+' / '+g.sequence.length)}</div>${status(ctx,g)}${g.paused?pauseBoard():board}${toolbar(g,next)}`;
}
function mancalaUI(ctx,g){
  const pit=i=>`<button class="arc9-pit ${g.last===i?'last':''}" data-xg-cell="${i}" ${g.over||!g.pits[i]||(g.turn===1?i>5:i<7)?'disabled':''} aria-label="Player ${i<6?1:2}, pit ${i<6?i+1:13-i}, ${g.pits[i]} seeds"><span class="arc9-seeds" aria-hidden="true">${Array.from({length:Math.min(g.pits[i],6)},()=>'<i></i>').join('')}</span><strong>${g.pits[i]}</strong></button>`;
  const board=`<div class="arc9-mancala" role="group" aria-label="Mancala board"><div class="arc9-mancala-row-label"><span>Player 2</span><span>←</span></div><div class="arc9-pit-row">${[12,11,10,9,8,7].map(pit).join('')}</div><div class="arc9-stores"><div class="arc9-store player-2"><span>P2 store</span><strong>${g.pits[13]}</strong></div><span class="arc9-flow" aria-hidden="true">↺</span><div class="arc9-store player-1"><span>P1 store</span><strong>${g.pits[6]}</strong></div></div><div class="arc9-pit-row">${[0,1,2,3,4,5].map(pit).join('')}</div><div class="arc9-mancala-row-label"><span>Player 1</span><span>→</span></div></div>`;
  return `<div class="arc9-metrics">${score('Player 1',g.pits[6])}<span class="badge">Same device</span>${score('Player 2',g.pits[13])}</div>${status(ctx,g)}${g.paused?pauseBoard():board}${toolbar(g,'',true)}`;
}
const renderers={sudoku:sudokuUI,minesweeper:minesUI,'word-search':wordsUI,'sliding-puzzle':slidingUI,'dots-boxes':dotsUI,reversi:reversiUI,sequence:sequenceUI,mancala:mancalaUI};
export function renderExtraGame(ctx,id,g){return `<div class="arc9-game arc9-${id}" data-xg-game="${id}">${renderers[id](ctx,g)}</div>`;}

export function extraArt(id){
  if(id==='sudoku')return '<div class="arc-art arc9-art-grid sudoku-art" aria-hidden="true">'+[1,'',3,'',5,'',7,'',9].map(n=>`<i>${n}</i>`).join('')+'</div>';
  if(id==='minesweeper')return '<div class="arc-art arc9-art-grid mines-art" aria-hidden="true">'+['','1','','1','⚑','2','','2',''].map(n=>`<i>${n}</i>`).join('')+'</div>';
  if(id==='word-search')return '<div class="arc-art arc9-art-grid words-art" aria-hidden="true">'+['F','U','N','A','R','T','P','L','Y'].map((n,i)=>`<i class="${i<3?'found':''}">${n}</i>`).join('')+'</div>';
  if(id==='sliding-puzzle')return '<div class="arc-art arc9-art-grid slide-art" aria-hidden="true">'+[1,2,3,4,'',5,7,8,6].map(n=>`<i>${n}</i>`).join('')+'</div>';
  if(id==='dots-boxes')return '<div class="arc-art arc9-art-dots" aria-hidden="true"><i></i><i></i><i></i><i></i><strong>P1</strong></div>';
  if(id==='reversi')return '<div class="arc-art arc9-art-reversi" aria-hidden="true"><i></i><i></i><i></i><i></i></div>';
  if(id==='sequence')return '<div class="arc-art arc9-art-sequence" aria-hidden="true">'+[1,2,3,4].map(n=>`<i>${n}</i>`).join('')+'</div>';
  return '<div class="arc-art arc9-art-mancala" aria-hidden="true">'+[3,4,5,2,4,3].map(n=>`<i>${Array.from({length:n},()=>'<b></b>').join('')}</i>`).join('')+'</div>';
}

export function mountExtraGame(ctx,id,g){
  const root=ctx.root,timers=new Set();let disposed=false;
  const later=(fn,ms)=>{const timer=setTimeout(()=>{timers.delete(timer);if(!disposed)fn();},ms);timers.add(timer);};
  const clear=()=>{for(const timer of timers)clearTimeout(timer);timers.clear();};
  const node=()=>root.querySelector('[data-game-stage]');
  function paint(focus=null){if(disposed||!node())return;node().innerHTML=localHTML(renderExtraGame(ctx,id,g),"games");if(focus!==null)node().querySelector(focus)?.focus({preventScroll:true});}
  function snapshot(){const copy=structuredClone(g);delete copy.history;return copy;}
  function apply(next,remember=false,focus=null){
    if(next===g)return;const before=remember?snapshot():null,history=g.history||[];Object.assign(g,next);if(before)g.history=[...history.slice(-79),before];
    if(g.over&&!g.recorded){g.recorded=true;if(id!=='minesweeper'||g.won)ctx.record('game',id,({sudoku:'Sudoku',minesweeper:'Minesweeper','word-search':'Word Search','sliding-puzzle':'Sliding Puzzle','dots-boxes':'Dots & Boxes',reversi:'Reversi',sequence:'Sequence',mancala:'Mancala'})[id]);}
    paint(focus);
  }
  function restart(fresh){clear();for(const key of Object.keys(g))delete g[key];Object.assign(g,fresh||createExtraGame(id));paint('[data-xg-board]');}
  function requestRestart(factory){
    const fresh=()=>factory?factory():id==='word-search'?createWordSearch(Math.random,g.pack):id==='sliding-puzzle'?createSliding(Math.random,g.width):createExtraGame(id);
    if(!g.moves&&!g.armed&&!g.round&&!g.found?.length){restart(fresh());return;}
    if(g.over){restart(fresh());return;}
    ctx.modal('Start a new game?','<p>Your current game will be cleared.</p><div class="t-actions"><button class="button secondary" data-close-modal>Keep playing</button><button class="button" data-xg-confirm>New game</button></div>',dialog=>dialog.querySelector('[data-xg-confirm]').addEventListener('click',()=>{ctx.closeModal();restart(fresh());}));
  }
  function pause(){
    if(g.over)return;g.paused=!g.paused;clear();g.lit=-1;
    if(id==='sequence'&&!g.paused&&g.sequence.length&&g.phase!=='round-complete'){playPattern();return;}
    paint(g.paused?'[data-xg-action="pause"]':'[data-xg-board]');
  }
  function playPattern(){
    clear();g.phase='watch';g.paused=false;g.input=0;g.lit=-1;g.message='Watch the pattern.';paint('[data-xg-board]');
    const duration=ctx.state?.prefs?.reduceMotion?900:700,gap=250;
    g.sequence.forEach((pad,i)=>{later(()=>{g.lit=pad;g.message='Watch: '+(pad+1);paint();},400+i*(duration+gap));later(()=>{g.lit=-1;paint();},400+i*(duration+gap)+duration);});
    later(()=>{g.phase='input';g.lit=-1;g.message='Your turn. Repeat the pattern.';paint('[data-xg-board]');},400+g.sequence.length*(duration+gap));
  }
  function inputPad(pad){const next=pressSequence(g,pad);if(next===g)return;apply({...next,lit:pad});if(g.best>Number(ctx.read('game-best-sequence',0)||0))ctx.save('game-best-sequence',g.best);later(()=>{g.lit=-1;paint('[data-xg-board]');},180);}
  function selectCell(index){
    if(g.paused||g.over)return;
    if(id==='sudoku'){g.selected=index;g.message=g.givens[index]?'This starting number stays fixed.':'Choose a number or add pencil notes.';paint(`[data-xg-cell="${index}"]`);return;}
    if(id==='minesweeper'){g.focusCell=index;apply(g.flagMode?flagMine(g,index):g.revealed[index]?chordMine(g,index):revealMine(g,index),false,`[data-xg-cell="${index}"]`);return;}
    if(id==='word-search'){g.focusCell=index;if(g.selected<0){g.selected=index;g.message='Now choose the last letter.';paint(`[data-xg-cell="${index}"]`);}else apply(findWord(g,g.selected,index),false,`[data-xg-cell="${index}"]`);return;}
    if(id==='sliding-puzzle'){apply(slideTile(g,index),true,'[data-xg-board]');return;}
    if(id==='reversi'){apply(playReversi(g,index),true,`[data-xg-cell="${index}"]`);return;}
    if(id==='mancala'){apply(sowMancala(g,index),true);return;}
  }
  function click(event){
    const target=event.target.closest('[data-xg-cell],[data-xg-number],[data-xg-edge],[data-xg-pad],[data-xg-action]');if(!target||!node()?.contains(target))return;
    if(target.dataset.xgAction==='pause'){pause();return;}
    if(target.dataset.xgAction==='restart'){requestRestart();return;}
    if(g.paused)return;
    if(target.dataset.xgCell!==undefined){selectCell(Number(target.dataset.xgCell));return;}
    if(target.dataset.xgNumber!==undefined){apply(enterSudoku(g,g.selected,Number(target.dataset.xgNumber)),true,`[data-xg-cell="${g.selected}"]`);return;}
    if(target.dataset.xgEdge){const [axis,index]=target.dataset.xgEdge.split(':');apply(drawEdge(g,axis,Number(index)),true);return;}
    if(target.dataset.xgPad!==undefined){inputPad(Number(target.dataset.xgPad));return;}
    switch(target.dataset.xgAction){
      case 'undo':if(g.history?.length){const history=[...g.history],previous=history.pop();Object.assign(g,previous,{history});paint();}break;
      case 'notes':g.notesMode=!g.notesMode;g.message=g.notesMode?'Pencil notes are on.':'Number entry is on.';paint();break;
      case 'erase':apply(enterSudoku(g,g.selected,0),true,`[data-xg-cell="${g.selected}"]`);break;
      case 'check':{const wrong=g.board.filter((n,i)=>n&&n!==g.solution[i]).length;g.message=wrong?wrong+' '+(wrong===1?'number needs':'numbers need')+' another look.':'All entered numbers are correct so far.';paint();break;}
      case 'hint':{if(g.over)break;const i=g.selected>=0&&!g.givens[g.selected]&&g.board[g.selected]!==g.solution[g.selected]?g.selected:g.board.findIndex((n,i)=>n!==g.solution[i]);if(i<0)break;const next=enterSudoku({...g,notesMode:false},i,g.solution[i]);apply({...next,notesMode:g.notesMode,hints:g.hints+1,message:next.over?next.message:'A hint filled row '+(Math.floor(i/9)+1)+', column '+(i%9+1)+'.'},true,`[data-xg-cell="${i}"]`);break;}
      case 'reveal-mode':g.flagMode=false;paint();break;
      case 'flag-mode':g.flagMode=true;paint();break;
      case 'clear-selection':g.selected=-1;g.message='Choose the first and last letter of a word.';paint();break;
      case 'sequence-start':case 'sequence-next':Object.assign(g,nextSequence(g));playPattern();break;
      case 'sequence-replay':playPattern();break;
    }
  }
  function change(event){const option=event.target.dataset.xgOption;if(!option)return;const value=event.target.value;if(option==='word-pack')requestRestart(()=>createWordSearch(Math.random,value));if(option==='sliding-size')requestRestart(()=>createSliding(Math.random,Number(value)));}
  function context(event){const cell=event.target.closest('[data-xg-cell]');if(id!=='minesweeper'||!cell||!node()?.contains(cell))return;event.preventDefault();apply(flagMine(g,Number(cell.dataset.xgCell)),false,`[data-xg-cell="${cell.dataset.xgCell}"]`);}
  function key(event){
    if(!node()?.contains(event.target)||event.target.matches('input,textarea,select')||g.paused)return;
    const board=event.target.closest('[data-xg-board]');if(!board)return;
    const direction={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[event.key];
    if(id==='sequence'&&/^[1-4]$/.test(event.key)){event.preventDefault();inputPad(Number(event.key)-1);return;}
    if(id==='sliding-puzzle'&&direction){event.preventDefault();const blank=g.board.indexOf(0),r=Math.floor(blank/g.width)+direction[0],c=blank%g.width+direction[1];if(r>=0&&r<g.width&&c>=0&&c<g.width)selectCell(r*g.width+c);return;}
    if(direction&&['sudoku','minesweeper','word-search','reversi'].includes(id)){
      event.preventDefault();const width=id==='sudoku'?9:id==='reversi'?8:g.width,current=Number(event.target.closest('[data-xg-cell]')?.dataset.xgCell??g.focusCell??g.selected??0),r=Math.max(0,Math.min(width-1,Math.floor(current/width)+direction[0])),c=Math.max(0,Math.min(width-1,current%width+direction[1])),index=r*width+c;
      if(id==='sudoku')g.selected=index;else g.focusCell=index;paint(`[data-xg-cell="${index}"]`);return;
    }
    if(id==='sudoku'&&/^[1-9]$/.test(event.key)){event.preventDefault();apply(enterSudoku(g,g.selected,Number(event.key)),true,`[data-xg-cell="${g.selected}"]`);return;}
    if(id==='sudoku'&&['Backspace','Delete','0'].includes(event.key)){event.preventDefault();apply(enterSudoku(g,g.selected,0),true,`[data-xg-cell="${g.selected}"]`);return;}
    if(id==='sudoku'&&event.key.toLowerCase()==='n'){event.preventDefault();g.notesMode=!g.notesMode;paint(`[data-xg-cell="${g.selected}"]`);return;}
    if(id==='minesweeper'&&event.key.toLowerCase()==='f'){event.preventDefault();const i=Number(event.target.dataset.xgCell??g.focusCell??0);apply(flagMine(g,i),false,`[data-xg-cell="${i}"]`);return;}
    if(id==='word-search'&&event.key==='Escape'){g.selected=-1;g.message='Choose the first and last letter of a word.';paint();}
  }
  function hidden(){if(document.hidden&&id==='sequence'&&g.sequence.length&&!g.over&&!g.paused){g.paused=true;g.lit=-1;clear();paint();}}
  function overlay(event){if(event.detail?.open&&id==='sequence'&&g.sequence.length&&!g.over&&!g.paused){g.paused=true;g.lit=-1;clear();paint();}}
  if(id==='sequence'&&g.phase==='watch'){g.paused=true;g.lit=-1;paint();}
  root.addEventListener('click',click);root.addEventListener('change',change);root.addEventListener('contextmenu',context);root.addEventListener('keydown',key);document.addEventListener('visibilitychange',hidden);window.addEventListener('common-overlay',overlay);
  return ()=>{disposed=true;clear();root.removeEventListener('click',click);root.removeEventListener('change',change);root.removeEventListener('contextmenu',context);root.removeEventListener('keydown',key);document.removeEventListener('visibilitychange',hidden);window.removeEventListener('common-overlay',overlay);if(id==='sequence'&&g.sequence.length&&!g.over){g.paused=true;g.lit=-1;}};
}
