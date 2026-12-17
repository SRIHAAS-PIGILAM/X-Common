import test from 'node:test';
import assert from 'node:assert/strict';
import {extraGameIds,seededRandom,createSudoku,enterSudoku,sudokuConflicts,sudokuCountSolutions,sudokuCandidates,createMines,armMines,mineNeighbours,flagMine,revealMine,chordMine,createWordSearch,straightPath,findWord,createSliding,slideTile,slidingSolved,createDots,drawEdge,createReversi,reversiFlips,reversiMoves,playReversi,createSequence,nextSequence,pressSequence,createMancala,sowMancala,createExtraGame} from './dist/game-engine-puzzles.js';
import {mergeLine,xoWinner,fourWinner} from './dist/games.js';
import {gameCatalog} from './dist/games-data.js';
import {renderExtraGame} from './dist/game-engine-ui.js';

test('catalog preserves all six originals and adds eight playable IDs',()=>{
  assert.equal(gameCatalog.length,14);assert.equal(new Set(gameCatalog.map(g=>g.id)).size,14);
  for(const id of ['imposter','2048','snake','memory','connect4','tictactoe',...extraGameIds])assert.ok(gameCatalog.some(g=>g.id===id));
  for(const id of extraGameIds)assert.ok(createExtraGame(id,seededRandom(12)));
});
test('2048 merges once per move and preserves lines with no pair',()=>{
  assert.deepEqual(mergeLine([2,2,2,2]),{values:[4,4,0,0],gain:8});assert.deepEqual(mergeLine([4,0,4,8]),{values:[8,8,0,0],gain:8});assert.deepEqual(mergeLine([2,4,8,16]),{values:[2,4,8,16],gain:0});
});
test('original Tic Tac Toe and Connect Four win detection',()=>{
  assert.equal(xoWinner(['X','O','O','','X','','','','X']).winner,'X');
  assert.equal(xoWinner(['X','O','X','X','O','O','O','X','X']).winner,'draw');
  const b=Array.from({length:6},()=>Array(7).fill(0));for(let i=0;i<4;i++)b[5-i][i]=2;assert.equal(fourWinner(b,2,3).length,4);assert.deepEqual(fourWinner(b,0,0),[]);
});
test('Sudoku generates valid unique puzzles at several deterministic seeds',()=>{
  for(const seed of [1,7,29,42,900]){const g=createSudoku(seededRandom(seed),40);assert.equal(g.board.length,81);assert.ok(g.givens.filter(Boolean).length>=40);assert.equal(sudokuConflicts(g.solution).size,0);assert.equal(sudokuCountSolutions(g.board),1);assert.ok(g.board.some(n=>!n));}
});
test('Sudoku notes, fixed clues, conflict detection and full completion',()=>{
  let g=createSudoku(seededRandom(3));const empty=g.board.findIndex(n=>!n),given=g.board.findIndex(Boolean);
  assert.equal(enterSudoku(g,given,0),g);assert.equal(enterSudoku(g,-1,2),g);assert.equal(enterSudoku(g,empty,10),g);
  const noted=enterSudoku({...g,notesMode:true},empty,4);assert.deepEqual(noted.notes[empty],[4]);assert.deepEqual(g.notes[empty],[]);
  const duplicate=[...g.solution];duplicate[1]=duplicate[0];assert.ok(sudokuConflicts(duplicate).size>=2);assert.equal(sudokuCountSolutions(duplicate),0);
  for(let i=0;i<81;i++)if(!g.givens[i])g=enterSudoku(g,i,g.solution[i]);assert.equal(g.over,true);assert.deepEqual(g.board,g.solution);assert.equal(enterSudoku(g,empty,0),g);
});
test('Sudoku candidates exclude row, column and box, and pause blocks entry',()=>{
  const b=Array(81).fill(0);b[1]=1;b[9]=2;b[10]=3;assert.deepEqual(sudokuCandidates(b,0),[4,5,6,7,8,9]);
  const g={...createSudoku(seededRandom(5)),paused:true};assert.equal(enterSudoku(g,g.selected,2),g);
});
test('Minesweeper first square and neighbours are safe with exact mine count',()=>{
  for(const seed of [1,19,49,120])for(const first of [0,40,80]){const g=armMines(createMines(),first,seededRandom(seed));assert.equal(g.mines.filter(Boolean).length,10);for(const i of [first,...mineNeighbours(first,9)])assert.equal(g.mines[i],false);assert.equal(revealMine(createMines(),first,seededRandom(seed)).won,false);}
});
test('Minesweeper flood fill wins by revealing safe squares, not by flags',()=>{
  let g=createMines(6,1);g.armed=true;g.mines[35]=true;g.numbers=g.mines.map((v,i)=>v?-1:mineNeighbours(i,6).filter(n=>g.mines[n]).length);
  const next=revealMine(g,0);assert.equal(next.won,true);assert.equal(next.over,true);assert.equal(next.revealed.filter(Boolean).length,35);assert.equal(next.flags[35],true);assert.equal(g.revealed.filter(Boolean).length,0);
});
test('Minesweeper flags protect cells, cap counts, and mines end the game',()=>{
  let g=createMines(6,1);g=flagMine(g,0);assert.equal(revealMine(g,0),g);const more=flagMine(g,1);assert.equal(more.flags.filter(Boolean).length,1);
  g=armMines(flagMine(g,0),2,seededRandom(22));const mine=g.mines.findIndex(Boolean),lost=revealMine(g,mine);assert.equal(lost.over,true);assert.equal(lost.won,false);assert.equal(lost.hit,mine);assert.equal(flagMine(lost,3),lost);assert.equal(flagMine(g,999),g);
});
test('Minesweeper chording with an incorrect flag can lose; mismatched flag counts do not open cells',()=>{
  let g=createMines(6,1);g.armed=true;g.mines[7]=true;g.numbers=g.mines.map((v,i)=>v?-1:mineNeighbours(i,6).filter(n=>g.mines[n]).length);g.revealed[0]=true;
  assert.deepEqual(chordMine(g,0).revealed,g.revealed);g.flags[1]=true;assert.equal(chordMine(g,0).over,true);
});
test('Word Search places every listed word and supports reverse endpoint selection',()=>{
  for(let seed=1;seed<=40;seed++){let g=createWordSearch(seededRandom(seed),seed%2?'Campus':'Nature');assert.equal(g.placements.length,8);for(const p of g.placements){assert.equal(p.path.map(i=>g.board[i]).join(''),p.word);g=findWord(g,p.path.at(-1),p.path[0]);}assert.equal(g.over,true);assert.equal(g.found.length,8);}
});
test('Word Search rejects bent paths, repeated words and out-of-bounds endpoints',()=>{
  const g=createWordSearch(seededRandom(5));assert.deepEqual(straightPath(0,11,9),[]);assert.deepEqual(straightPath(-1,8,9),[]);const p=g.placements[0],found=findWord(g,p.path[0],p.path.at(-1));assert.equal(findWord(found,p.path[0],p.path.at(-1)).found.length,1);const paused={...g,paused:true};assert.equal(findWord(paused,p.path[0],p.path.at(-1)),paused);
});
test('Sliding Puzzle shuffles are solvable and never already solved',()=>{
  for(const width of [3,4])for(let seed=1;seed<=25;seed++){const g=createSliding(seededRandom(seed),width);let inv=0;const nums=g.board.filter(Boolean);for(let i=0;i<nums.length;i++)for(let j=i+1;j<nums.length;j++)if(nums[i]>nums[j])inv++;assert.equal(width%2?inv%2:(inv+width-Math.floor(g.board.indexOf(0)/width))%2,width%2?0:1);assert.equal(slidingSolved(g.board),false);assert.equal(new Set(g.board).size,width**2);}
});
test('Sliding Puzzle permits adjacent tiles and detects victory',()=>{
  const g={...createSliding(seededRandom(2)),board:[1,2,3,4,5,6,7,8,9,10,11,12,13,14,0,15]};assert.equal(slideTile(g,0),g);assert.equal(slideTile(g,16),g);const win=slideTile(g,15);assert.equal(win.over,true);assert.equal(win.moves,1);assert.equal(g.board[14],0);
});
test('Dots & Boxes closes a box and retains the scoring player turn',()=>{
  let g=createDots();for(const [axis,i] of [['horizontal',0],['horizontal',3],['vertical',0]])g=drawEdge(g,axis,i);const player=g.turn;g=drawEdge(g,'vertical',1);assert.equal(g.boxes[0],player);assert.equal(g.turn,player);assert.equal(g.scores[player-1],1);assert.equal(drawEdge(g,'vertical',1),g);
});
test('Dots & Boxes a shared edge can claim two boxes and the full board ends',()=>{
  let g=createDots();for(const i of [0,1,3,4])g.horizontal[i]=1;g.vertical[0]=1;g.vertical[2]=2;g=drawEdge(g,'vertical',1);assert.equal(g.scores[0],2);
  g=createDots();for(let i=0;i<12;i++)g=drawEdge(g,'horizontal',i);for(let i=0;i<12;i++)g=drawEdge(g,'vertical',i);assert.equal(g.over,true);assert.equal(g.scores.reduce((a,b)=>a+b),9);assert.equal(g.moves,24);assert.equal(drawEdge(g,'bogus',0),g);
});
test('Reversi opening moves are legal, flips are correct and invalid moves do nothing',()=>{
  const g=createReversi();assert.deepEqual(reversiMoves(g.board,1),[19,26,37,44]);assert.deepEqual(reversiFlips(g.board,19,1),[27]);assert.equal(playReversi(g,0),g);const n=playReversi(g,19);assert.equal(n.board.filter(v=>v===1).length,4);assert.equal(n.board.filter(v=>v===2).length,1);assert.equal(n.turn,2);assert.equal(g.board[19],0);
});
test('Reversi flips all bracketed directions without jumping own discs',()=>{
  const b=Array(64).fill(0),center=27;for(const [dr,dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]){b[(3+dr)*8+3+dc]=2;b[(3+2*dr)*8+3+2*dc]=1;}assert.equal(reversiFlips(b,center,1).length,8);b[26]=1;b[25]=2;assert.equal(reversiFlips(b,center,1).includes(25),false);
});
test('Reversi random legal games handle pass and finish with a valid score',()=>{
  let sawPass=false;for(let seed=1;seed<=15;seed++){const rng=seededRandom(seed);let g=createReversi(),steps=0;while(!g.over&&steps++<64){const legal=reversiMoves(g.board,g.turn);assert.ok(legal.length);const before=g.board.filter(Boolean).length;g=playReversi(g,legal[Math.floor(rng()*legal.length)]);assert.equal(g.board.filter(Boolean).length,before+1);if(g.passed){sawPass=true;assert.equal(reversiMoves(g.board,g.passed).length,0);}}assert.equal(g.over,true);assert.equal(reversiMoves(g.board,1).length,0);assert.equal(reversiMoves(g.board,2).length,0);assert.ok([1,2,3].includes(g.winner));}assert.equal(sawPass,true);
});
test('Sequence refuses watch-phase input, accepts correct patterns and rejects the wrong pad',()=>{
  let g=nextSequence(createSequence(),()=>0.6);assert.deepEqual(g.sequence,[2]);assert.equal(pressSequence(g,2),g);g={...g,phase:'input'};const complete=pressSequence(g,2);assert.equal(complete.phase,'round-complete');assert.equal(complete.best,1);g=nextSequence(complete,()=>0.1);assert.deepEqual(g.sequence,[2,0]);g={...g,phase:'input'};g=pressSequence(g,2);assert.equal(g.input,1);const lost=pressSequence(g,3);assert.equal(lost.over,true);assert.equal(lost.best,1);assert.equal(pressSequence({...g,paused:true},0).input,1);
});
test('Mancala normal sowing gives an extra turn on own store and conserves 48 seeds',()=>{
  const g=createMancala(),n=sowMancala(g,2);assert.equal(n.pits[2],0);assert.equal(n.pits[6],1);assert.equal(n.turn,1);assert.equal(n.pits.reduce((a,b)=>a+b),48);assert.equal(g.pits[2],4);assert.equal(sowMancala(g,7),g);assert.equal(sowMancala(g,-1),g);
});
test('Mancala captures an opposite pit and sweeps a terminal row',()=>{
  let g=createMancala();g.pits=[0,0,1,0,1,0,0,1,0,4,0,0,0,0];const captured=sowMancala(g,2);assert.equal(captured.pits[6],5);assert.equal(captured.pits[3],0);assert.equal(captured.pits[9],0);assert.equal(captured.turn,2);
  g=createMancala();g.pits=[0,0,0,0,0,1,20,1,2,3,0,0,0,21];const done=sowMancala(g,5);assert.equal(done.over,true);assert.equal(done.pits[6],21);assert.equal(done.pits[13],27);assert.equal(done.winner,2);assert.equal(done.pits.filter((_,i)=>i!==6&&i!==13).reduce((a,b)=>a+b),0);
});
test('Mancala skips the other store, handles both players and preserves seeds throughout play',()=>{
  for(let seed=1;seed<=20;seed++){const rng=seededRandom(seed);let g=createMancala();for(let turn=0;turn<400&&!g.over;turn++){const choices=(g.turn===1?[0,1,2,3,4,5]:[7,8,9,10,11,12]).filter(i=>g.pits[i]);assert.ok(choices.length);g=sowMancala(g,choices[Math.floor(rng()*choices.length)]);assert.equal(g.pits.reduce((a,b)=>a+b),48);assert.ok(g.pits.every(n=>n>=0));}assert.equal(g.over,true);}
});
test('Every new game produces usable semantic markup without media or external dependencies',()=>{
  const ctx={esc:s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;'),read:()=>0};
  for(const id of extraGameIds){const g=createExtraGame(id,seededRandom(2)),html=renderExtraGame(ctx,id,g);assert.ok(html.includes('data-xg-game="'+id+'"'));assert.ok(html.includes('data-xg-action="pause"'));assert.ok(html.includes('data-xg-action="restart"'));assert.ok(html.includes('role="status"'));assert.doesNotMatch(html,/<(?:video|iframe|script)\b|https?:\/\//);g.paused=true;assert.ok(renderExtraGame(ctx,id,g).includes('Resume game'));}
});
