const {test}=require('node:test');
const assert=require('node:assert/strict');
const engine=require('../flashcard-engine');
const cards=[
  {id:'1',front:'A',back:'Alpha'},
  {id:'2',front:'B',back:'Beta'},
  {id:'3',front:'C',back:'Gamma'},
  {id:'4',front:'D',back:'alpha'}
];
test('tests use unique alternatives and fall back to written answers',()=>{
  const questions=engine.buildTest(cards,0,()=>0.5,'choice');
  assert.equal(questions.length,4);
  for (const q of questions) {
    assert.equal(q.type,'choice');
    assert.equal(new Set(q.choices.map(engine.normalize)).size,q.choices.length);
    assert.ok(q.choices.includes(cards.find(c=>c.id===q.cardId).back));
  }
  assert.equal(engine.buildTest([cards[0]],0,()=>0.5,'choice')[0].type,'written');
  assert.equal(engine.buildTest(cards,2,()=>0.5,'written').length,2);
  assert.equal(engine.normalize('  Cell   Division! '),'cell division');
});
test('reviews schedule due cards and track mastery',()=>{
  let progress;
  for (let i=0;i<3;i++) progress=engine.review(progress,true,1000);
  assert.equal(progress.streak,3);
  assert.equal(progress.dueAt,1000+7*86400000);
  assert.deepEqual(engine.stats({cards:[cards[0],cards[1]],progress:{'1':progress}},1000),
    {total:2,due:1,mastered:1});
  const missed=engine.review(progress,false,1000);
  assert.equal(missed.streak,0);
  assert.equal(missed.dueAt,601000);
  assert.equal(missed.attempts,4);
});
