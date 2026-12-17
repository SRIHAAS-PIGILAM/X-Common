import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareLocale, t, th, escapeHTML} from '../dist/i18n.js';
import {renderExtraGame} from '../dist/game-engine-ui.js';
import {createDots, drawEdge, createReversi, playReversi, createMancala, sowMancala, createWordSearch, findWord, seededRandom} from '../dist/game-engine-puzzles.js';

const modes=['en','te','te-en','hi','hi-en','te-Latn'];
const context={esc:escapeHTML,read:()=>0};

async function verifyModes(game,state,id,params){
 const before=JSON.stringify(state);
 for(const language of modes){
  await prepareLocale(language,['features']);
  const expected=t(id,params);
  assert.notEqual(expected,id,`${id} is registered in ${language}`);
  const output=renderExtraGame(context,game,state);
  assert.ok(output.includes(`data-i18n="${id}"`),`${game}: persistent semantic status in ${language}`);
  assert.ok(output.includes(th(id,params)),`${game}: authored status in ${language}`);
  assert.ok(output.includes(`data-i18n-params="${escapeHTML(JSON.stringify(params))}"`),`${game}: parameters preserved in ${language}`);
  assert.equal(JSON.stringify(state),before,`${game}: a language render never mutates gameplay`);
 }
}

test('real two-player moves render the correct next-player status in all six modes',async()=>{
 const dots=drawEdge(createDots(),'horizontal',0);
 await verifyModes('dots-boxes',dots,'games.edgeTurn',{player:String(dots.turn)});
 const reversi=playReversi(createReversi(),19);
 await verifyModes('reversi',reversi,'games.markedTurn',{player:String(reversi.turn)});
 await prepareLocale('en');
});

test('Mancala capture, bonus turn and win messages retain their distinct outcomes',async()=>{
 const capture=createMancala();capture.pits=[0,0,1,0,1,0,0,1,0,4,0,0,0,0];
 await verifyModes('mancala',sowMancala(capture,2),'games.captured',{player:'1',count:'5',next:'2'});
 await verifyModes('mancala',sowMancala(createMancala(),2),'games.storeAgain',{player:'1'});
 const terminal=createMancala();terminal.pits=[0,0,0,0,0,1,20,1,2,3,0,0,0,21];
 await verifyModes('mancala',sowMancala(terminal,5),'games.winner',{player:'2'});
 await prepareLocale('en');
});

test('a found English puzzle word remains game data inside localized feedback',async()=>{
 const game=createWordSearch(seededRandom(6)),entry=game.placements[0];
 const found=findWord(game,entry.path[0],entry.path.at(-1));
 await verifyModes('word-search',found,'games.wordFound',{word:entry.word});
 const output=renderExtraGame(context,'word-search',found);
 assert.match(output,/data-xg-board="word-search" data-no-translate/);
 assert.ok(output.includes(`<span lang="en" data-no-translate>${entry.word}</span>`));
 await prepareLocale('en');
});

test('unexpected engine status is escaped instead of becoming executable markup',async()=>{
 await prepareLocale('te');
 const game=createMancala();game.message='<img src=x onerror="alert(1)">';
 const output=renderExtraGame(context,'mancala',game);
 assert.ok(output.includes('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;'));
 assert.doesNotMatch(output,/<img src=x/);
 await prepareLocale('en');
});
