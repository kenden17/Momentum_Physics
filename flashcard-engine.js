(() => {
  const normalize = value => String(value || '').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ').replace(/[.!?]+$/,'');
  function shuffle(items, random=Math.random) {
    const out=[...items];
    for (let i=out.length-1;i>0;i--) { const j=Math.floor(random()*(i+1)); [out[i],out[j]]=[out[j],out[i]]; }
    return out;
  }
  function buildTest(cards, limit, random=Math.random, mode='mixed') {
    const chosen=shuffle(cards,random).slice(0,limit || cards.length);
    return chosen.map((card,index)=>{
      const seen=new Set([normalize(card.back)]), alternatives=[];
      for (const other of shuffle(cards,random)) {
        const key=normalize(other.back);
        if (key && !seen.has(key)) { seen.add(key); alternatives.push(other.back); }
        if (alternatives.length===3) break;
      }
      const choice=(mode==='choice' || (mode==='mixed' && index%2===0)) && alternatives.length>0;
      return {cardId:card.id, type:choice?'choice':'written',
        choices:choice?shuffle([card.back,...alternatives],random):[]};
    });
  }
  function review(previous, correct, now=Date.now()) {
    const old=previous || {}, streak=correct?(old.streak || 0)+1:0;
    const days=[0,1,3,7,14,30][Math.min(streak,5)];
    return {attempts:(old.attempts || 0)+1,correct:(old.correct || 0)+(correct?1:0),
      streak,lastReviewed:now,dueAt:now+(correct?days*86400000:600000)};
  }
  function stats(set, now=Date.now()) {
    const cards=set.cards || [], progress=set.progress || {};
    return {total:cards.length, due:cards.filter(c=>!progress[c.id] || progress[c.id].dueAt<=now).length,
      mastered:cards.filter(c=>(progress[c.id]?.streak || 0)>=3).length};
  }
  const engine={normalize,shuffle,buildTest,review,stats};
  if (typeof module!=='undefined' && module.exports) module.exports=engine;
  if (typeof window!=='undefined') window.MomentumFlashcards=engine;
})();
