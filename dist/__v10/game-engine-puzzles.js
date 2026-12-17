/* COMMON original offline rules. No runtime dependencies or network requests. */
export const extraGameIds = ['sudoku','minesweeper','word-search','sliding-puzzle','dots-boxes','reversi','sequence','mancala'];
const validIndex = (i,n) => Number.isInteger(i) && i >= 0 && i < n;
const shuffled = (list,rng=Math.random) => { const a=[...list]; for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };
export function seededRandom(seed=1){let n=seed>>>0;return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296;};}
const coords = (i,w) => [Math.floor(i/w),i%w];
const inside = (r,c,n) => r>=0&&r<n&&c>=0&&c<n;
const steps8 = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];

export function sudokuCandidates(board,index){
  if(!validIndex(index,81)||board.length!==81)return [];
  const [row,col]=coords(index,9),used=new Set();
  for(let i=0;i<81;i++){if(i===index)continue;const [r,c]=coords(i,9);if(r===row||c===col||(Math.floor(r/3)===Math.floor(row/3)&&Math.floor(c/3)===Math.floor(col/3)))used.add(board[i]);}
  return [1,2,3,4,5,6,7,8,9].filter(v=>!used.has(v));
}
export function sudokuConflicts(board){return new Set(board.flatMap((v,i)=>v&&!sudokuCandidates(board,i).includes(v)?[i]:[]));}
export function sudokuCountSolutions(input,limit=2){
  if(input.length!==81||input.some(n=>!Number.isInteger(n)||n<0||n>9)||sudokuConflicts(input).size)return 0;
  const board=[...input];let found=0,visits=0,exhausted=false;
  function solve(){
    if(found>=limit||exhausted)return;
    if(++visits>40000){exhausted=true;return;}
    let pick=-1,candidates=null;
    for(let i=0;i<81;i++)if(!board[i]){const c=sudokuCandidates(board,i);if(!c.length)return;if(!candidates||c.length<candidates.length){pick=i;candidates=c;if(c.length===1)break;}}
    if(pick===-1){found++;return;}
    for(const n of candidates){board[pick]=n;solve();if(found>=limit||exhausted)break;}board[pick]=0;
  }
  solve();return exhausted?limit:found;
}
export function createSudoku(rng=Math.random,clues=42){
  const target=Math.max(36,Math.min(54,Number.isFinite(clues)?Math.floor(clues):42));
  const perm=()=>shuffled([0,1,2],rng).flatMap(b=>shuffled([0,1,2],rng).map(i=>b*3+i));
  const rows=perm(),cols=perm(),digits=shuffled([1,2,3,4,5,6,7,8,9],rng);
  const solution=rows.flatMap(r=>cols.map(c=>digits[(r*3+Math.floor(r/3)+c)%9]));
  const board=[...solution];let remaining=81;
  for(const i of shuffled(Array.from({length:81},(_,i)=>i),rng)){if(remaining<=target)break;const old=board[i];board[i]=0;if(sudokuCountSolutions(board)===1)remaining--;else board[i]=old;}
  return {board,solution,givens:board.map(Boolean),notes:Array.from({length:81},()=>[]),selected:board.findIndex(v=>!v),notesMode:false,hints:0,moves:0,paused:false,over:false,message:'Choose a square, then a number.'};
}
export function enterSudoku(state,index,value){
  if(state.paused||state.over||!validIndex(index,81)||state.givens[index]||!Number.isInteger(value)||value<0||value>9)return state;
  const board=[...state.board],notes=state.notes.map(a=>[...a]);
  if(state.notesMode&&value){if(board[index])return state;notes[index]=notes[index].includes(value)?notes[index].filter(n=>n!==value):[...notes[index],value].sort();return {...state,notes,selected:index,message:'Pencil notes updated.'};}
  if(board[index]===value&&(!notes[index].length||value!==0))return state;
  board[index]=value;notes[index]=[];
  if(value)for(let i=0;i<81;i++)if(!board[i]&&!sudokuCandidates(board,i).includes(value))notes[i]=notes[i].filter(n=>n!==value);
  const over=board.every(Boolean)&&sudokuConflicts(board).size===0;
  return {...state,board,notes,selected:index,moves:state.moves+1,over,message:over?'Puzzle complete. Beautifully done.':sudokuConflicts(board).size?'A number repeats in a row, column or box.':'Keep going. One square at a time.'};
}

export function mineNeighbours(index,width){const [r,c]=coords(index,width);return steps8.flatMap(([dr,dc])=>inside(r+dr,c+dc,width)?[(r+dr)*width+c+dc]:[]);}
export function createMines(width=9,mineCount=10){
  width=Number.isInteger(width)?Math.max(6,Math.min(12,width)):9;mineCount=Number.isInteger(mineCount)?Math.max(1,Math.min(width*width-10,mineCount)):10;
  return {width,mineCount,mines:Array(width*width).fill(false),numbers:Array(width*width).fill(0),revealed:Array(width*width).fill(false),flags:Array(width*width).fill(false),armed:false,flagMode:false,moves:0,paused:false,over:false,won:false,hit:-1,message:'Your first square and its neighbours are safe.'};
}
export function armMines(state,first,rng=Math.random){
  if(state.armed||!validIndex(first,state.width**2))return state;
  const safe=new Set([first,...mineNeighbours(first,state.width)]),mines=[...state.mines];
  shuffled(mines.flatMap((_,i)=>safe.has(i)?[]:[i]),rng).slice(0,state.mineCount).forEach(i=>mines[i]=true);
  return {...state,mines,numbers:mines.map((v,i)=>v?-1:mineNeighbours(i,state.width).filter(j=>mines[j]).length),armed:true};
}
export function flagMine(state,index){
  if(state.paused||state.over||!validIndex(index,state.width**2)||state.revealed[index])return state;
  if(!state.flags[index]&&state.flags.filter(Boolean).length>=state.mineCount)return {...state,message:'All flags are in use. Move an existing flag.'};
  const flags=[...state.flags];flags[index]=!flags[index];return {...state,flags,message:flags[index]?'Flag placed.':'Flag removed.'};
}
export function revealMine(input,index,rng=Math.random){
  if(input.paused||input.over||!validIndex(index,input.width**2)||input.flags[index]||input.revealed[index])return input;
  const state=armMines(input,index,rng),revealed=[...state.revealed];
  if(state.mines[index]){revealed[index]=true;return {...state,revealed,over:true,won:false,hit:index,moves:state.moves+1,message:'A mine. Take a breath and try a fresh board.'};}
  const queue=[index];while(queue.length){const i=queue.pop();if(revealed[i]||state.flags[i]||state.mines[i])continue;revealed[i]=true;if(!state.numbers[i])queue.push(...mineNeighbours(i,state.width).filter(j=>!revealed[j]));}
  const won=revealed.every((v,i)=>v||state.mines[i]);
  return {...state,revealed,won,over:won,moves:state.moves+1,flags:won?[...state.mines]:state.flags,message:won?'Every safe square found. Nicely cleared.':'Numbers count the mines in the eight nearby squares.'};
}
export function chordMine(state,index,rng=Math.random){
  if(state.paused||state.over||!validIndex(index,state.width**2)||!state.revealed[index]||!state.numbers[index])return state;
  const neighbours=mineNeighbours(index,state.width);if(neighbours.filter(i=>state.flags[i]).length!==state.numbers[index])return {...state,message:'The nearby flag count must match this number.'};
  let next=state;for(const i of neighbours){if(!next.flags[i]&&!next.revealed[i])next=revealMine(next,i,rng);if(next.over)break;}return next;
}

export const wordPacks={Campus:['CAMPUS','FRIEND','LIBRARY','COFFEE','NOTES','MUSIC','DREAM','CREATE'],Nature:['FOREST','RIVER','OCEAN','CLOUD','SUNRISE','FLOWER','BREEZE','EARTH']};
export function straightPath(start,end,width){
  if(!validIndex(start,width**2)||!validIndex(end,width**2))return [];
  const [r,c]=coords(start,width),[r2,c2]=coords(end,width),dr=r2-r,dc=c2-c;
  if(dr!==0&&dc!==0&&Math.abs(dr)!==Math.abs(dc))return [];
  return Array.from({length:Math.max(Math.abs(dr),Math.abs(dc))+1},(_,i)=>(r+Math.sign(dr)*i)*width+c+Math.sign(dc)*i);
}
export function createWordSearch(rng=Math.random,pack='Campus'){
  const width=9,words=wordPacks[pack]||wordPacks.Campus,board=Array(width**2).fill(''),placements=[];
  for(const word of [...words].sort((a,b)=>b.length-a.length)){
    const options=[];
    for(let i=0;i<width**2;i++)for(const [dr,dc] of steps8){const [r,c]=coords(i,width),endR=r+dr*(word.length-1),endC=c+dc*(word.length-1);if(!inside(endR,endC,width))continue;const path=straightPath(i,endR*width+endC,width);if(path.every((j,k)=>!board[j]||board[j]===word[k]))options.push(path);}
    if(!options.length)throw new Error('Word placement failed');
    const path=options[Math.floor(rng()*options.length)];path.forEach((j,k)=>board[j]=word[k]);placements.push({word,path});
  }
  for(let i=0;i<board.length;i++)if(!board[i])board[i]='ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(rng()*26)];
  return {width,board,placements,pack:wordPacks[pack]?pack:'Campus',found:[],selected:-1,preview:[],moves:0,paused:false,over:false,message:'Choose the first and last letter of a word.'};
}
export function findWord(state,start,end){
  if(state.paused||state.over)return state;const path=straightPath(start,end,state.width);
  const picked=path.map(i=>state.board[i]).join('');
  const entry=state.placements.find(p=>p.word===picked||p.word===[...picked].reverse().join(''));
  if(!entry)return {...state,selected:-1,preview:[],message:path.length?'Not one of the words. Try another line.':'Pick a straight line across, down or diagonally.'};
  if(state.found.some(x=>x.word===entry.word))return {...state,selected:-1,preview:[],message:'That word is already found.'};
  const found=[...state.found,{word:entry.word,path}],over=found.length===state.placements.length;
  return {...state,found,selected:-1,preview:[],moves:state.moves+1,over,message:over?'Every word found. A lovely little reset.':entry.word+' found.'};
}

export function slidingSolved(board){return board.every((n,i)=>n===(i===board.length-1?0:i+1));}
export function slidingNeighbours(index,width){const [r,c]=coords(index,width);return [[-1,0],[0,1],[1,0],[0,-1]].flatMap(([dr,dc])=>inside(r+dr,c+dc,width)?[(r+dr)*width+c+dc]:[]);}
export function createSliding(rng=Math.random,width=4){
  width=width===3?3:4;let board=Array.from({length:width**2},(_,i)=>(i+1)%(width**2)),blank=board.length-1,previous=-1;
  for(let n=0;n<width**3*8;n++){const options=slidingNeighbours(blank,width).filter(i=>i!==previous),next=options[Math.floor(rng()*options.length)];[board[blank],board[next]]=[board[next],board[blank]];previous=blank;blank=next;}
  if(slidingSolved(board)){const next=slidingNeighbours(blank,width)[0];[board[blank],board[next]]=[board[next],board[blank]];}
  return {width,board,moves:0,paused:false,over:false,message:'Slide a tile into the empty square.'};
}
export function slideTile(state,index){
  if(state.paused||state.over||!validIndex(index,state.board.length))return state;
  const blank=state.board.indexOf(0);if(!slidingNeighbours(blank,state.width).includes(index))return state;
  const board=[...state.board];[board[blank],board[index]]=[board[index],board[blank]];const over=slidingSolved(board);
  return {...state,board,moves:state.moves+1,over,message:over?'All in order. Puzzle solved.':'Slide a tile into the empty square.'};
}

export function createDots(size=4){size=size===5?5:4;return {size,horizontal:Array(size*(size-1)).fill(0),vertical:Array(size*(size-1)).fill(0),boxes:Array((size-1)**2).fill(0),turn:1,scores:[0,0],moves:0,paused:false,over:false,winner:0,message:'Player 1: connect two neighbouring dots.'};}
export function drawEdge(state,axis,index){
  if(state.paused||state.over||!['horizontal','vertical'].includes(axis)||!validIndex(index,state[axis].length)||state[axis][index])return state;
  const next={...state,[axis]:[...state[axis]],boxes:[...state.boxes],scores:[...state.scores],moves:state.moves+1};next[axis][index]=state.turn;let claimed=0,n=state.size;
  for(let row=0;row<n-1;row++)for(let col=0;col<n-1;col++){const b=row*(n-1)+col;if(!next.boxes[b]&&next.horizontal[row*(n-1)+col]&&next.horizontal[(row+1)*(n-1)+col]&&next.vertical[row*n+col]&&next.vertical[row*n+col+1]){next.boxes[b]=state.turn;claimed++;}}
  next.scores[state.turn-1]+=claimed;next.over=next.boxes.every(Boolean);next.winner=next.over?(next.scores[0]===next.scores[1]?3:next.scores[0]>next.scores[1]?1:2):0;
  next.turn=claimed?state.turn:3-state.turn;next.message=next.over?(next.winner===3?'A draw. Well matched.':'Player '+next.winner+' wins the board.'):claimed?'Box claimed. Player '+state.turn+' goes again.':'Player '+next.turn+': choose an open edge.';return next;
}

export function createReversi(){const board=Array(64).fill(0);board[27]=2;board[28]=1;board[35]=1;board[36]=2;return {board,turn:1,moves:0,paused:false,over:false,winner:0,passed:0,last:-1,message:'Player 1 begins. Choose a marked square.'};}
export function reversiFlips(board,index,player){
  if(board.length!==64||!validIndex(index,64)||board[index]||![1,2].includes(player))return [];
  const [r,c]=coords(index,8),flips=[];
  for(const [dr,dc] of steps8){let y=r+dr,x=c+dc;const line=[];while(inside(y,x,8)&&board[y*8+x]===3-player){line.push(y*8+x);y+=dr;x+=dc;}if(line.length&&inside(y,x,8)&&board[y*8+x]===player)flips.push(...line);}
  return flips;
}
export function reversiMoves(board,player){return board.flatMap((v,i)=>!v&&reversiFlips(board,i,player).length?[i]:[]);}
export function playReversi(state,index){
  if(state.paused||state.over)return state;const flips=reversiFlips(state.board,index,state.turn);if(!flips.length)return state;
  const board=[...state.board];board[index]=state.turn;for(const i of flips)board[i]=state.turn;
  const opponent=3-state.turn,otherCan=reversiMoves(board,opponent).length>0,selfCan=reversiMoves(board,state.turn).length>0,over=!otherCan&&!selfCan;
  const score=[board.filter(v=>v===1).length,board.filter(v=>v===2).length],winner=over?(score[0]===score[1]?3:score[0]>score[1]?1:2):0;
  return {...state,board,last:index,turn:otherCan?opponent:state.turn,passed:!over&&!otherCan?opponent:0,moves:state.moves+1,over,winner,message:over?(winner===3?'A balanced board. It is a draw.':'Player '+winner+' wins.'):!otherCan?'Player '+opponent+' has no legal move. Player '+state.turn+' plays again.':'Player '+opponent+': choose a marked square.'};
}

export function createSequence(){return {sequence:[],input:0,round:0,best:0,phase:'ready',lit:-1,paused:false,over:false,moves:0,message:'Watch the pattern. Make it yours.'};}
export function nextSequence(state,rng=Math.random){if(state.over)return state;return {...state,sequence:[...state.sequence,Math.floor(rng()*4)],input:0,round:state.round+1,phase:'watch',lit:-1,paused:false,message:'Watch the pattern.'};}
export function pressSequence(state,pad){
  if(state.paused||state.over||state.phase!=='input'||!validIndex(pad,4))return state;
  if(state.sequence[state.input]!==pad)return {...state,phase:'over',over:true,lit:pad,message:'Good run. Your best pattern is waiting.'};
  const input=state.input+1,complete=input===state.sequence.length;
  return {...state,input,moves:state.moves+1,best:complete?Math.max(state.best,state.round):state.best,phase:complete?'round-complete':'input',message:complete?'Pattern complete. Ready for one more?':'Your turn. Repeat the pattern.'};
}

export function createMancala(){return {pits:[4,4,4,4,4,4,0,4,4,4,4,4,4,0],turn:1,moves:0,paused:false,over:false,winner:0,last:-1,message:'Player 1: choose a pit from the lower row.'};}
export function sowMancala(state,index){
  const own=state.turn===1?index>=0&&index<6:index>=7&&index<13;
  if(state.paused||state.over||!validIndex(index,14)||!own||!state.pits[index])return state;
  const pits=[...state.pits],store=state.turn===1?6:13,skip=state.turn===1?13:6;let seeds=pits[index],at=index;pits[index]=0;
  while(seeds){at=(at+1)%14;if(at===skip)continue;pits[at]++;seeds--;}
  const landedOwn=state.turn===1?at>=0&&at<6:at>=7&&at<13;let capture=0;
  if(landedOwn&&pits[at]===1&&pits[12-at]>0){capture=pits[12-at]+1;pits[store]+=capture;pits[at]=0;pits[12-at]=0;}
  const oneEmpty=pits.slice(0,6).every(n=>n===0),twoEmpty=pits.slice(7,13).every(n=>n===0),over=oneEmpty||twoEmpty;
  if(over){pits[6]+=pits.slice(0,6).reduce((a,b)=>a+b,0);pits[13]+=pits.slice(7,13).reduce((a,b)=>a+b,0);for(let i=0;i<14;i++)if(i!==6&&i!==13)pits[i]=0;}
  const extra=at===store,turn=extra?state.turn:3-state.turn,winner=over?(pits[6]===pits[13]?3:pits[6]>pits[13]?1:2):0;
  return {...state,pits,turn,moves:state.moves+1,last:at,over,winner,message:over?(winner===3?'A draw. Every seed counted.':'Player '+winner+' wins.'):capture?'Player '+state.turn+' captured '+capture+' seeds. Player '+turn+' plays next.':extra?'Landed in your store. Player '+state.turn+' goes again.':'Player '+turn+': choose a pit from the '+(turn===1?'lower':'upper')+' row.'};
}

export function createExtraGame(id,rng=Math.random){
  switch(id){case 'sudoku':return createSudoku(rng);case 'minesweeper':return createMines();case 'word-search':return createWordSearch(rng);case 'sliding-puzzle':return createSliding(rng);case 'dots-boxes':return createDots();case 'reversi':return createReversi();case 'sequence':return createSequence();case 'mancala':return createMancala();default:throw new Error('Unknown offline game');}
}
