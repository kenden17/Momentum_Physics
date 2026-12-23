const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

test('requested courses have distinct review material',()=>{
  const context={window:{},practiceTopics:[],_subjectMeta:{},_deptOrder:[],_deptLabel:{},_deptColor:{}};
  vm.runInNewContext(fs.readFileSync('course-data.js','utf8'),context);
  const subjects=context.window.MOMENTUM_COURSES.subjects;
  for (const id of ['honalg1','hongeo','globalstudies','spanish1','spanish2','spanish3','spanish4','apspanish',
    'french1','french2','french3','french4','apfrench','german1','german2','german3','german4','apgerman']) {
    const profile=Object.values(subjects).find(p=>p.ids.includes(id));
    assert.ok(profile?.topic,id);
    const topics=context.practiceTopics.filter(t=>t.subject===profile.topic);
    assert.equal(topics.length,2,id);
    assert.equal(topics.reduce((n,t)=>n+t.questions.length,0),6,id);
  }
  assert.ok(subjects.chemistry.ids.includes('apchem'));
});

test('learning paths split large topics and track reviewed and understood prompts',()=>{
  const context={window:{}};
  vm.runInNewContext(fs.readFileSync('course-data.js','utf8'),context);
  const engine=context.window.MOMENTUM_LEARNING;
  const topic={id:'cells',name:'Cells',questions:Array.from({length:10},(_,i)=>({q:'Q'+i,a:'A'+i}))};
  const lessons=engine.lessons({name:'Biology'},{prompts:[]},[topic],[]);
  assert.equal(lessons.length,2);
  assert.equal(lessons[0].questions.length,8);
  assert.equal(lessons[1].questions.length,2);
  const record={lastLesson:lessons[0].id,lessons:{[lessons[0].id]:{answers:[true,false]}}};
  const stats=engine.courseStats(lessons,record);
  assert.equal(stats.reviewed,2);
  assert.equal(stats.correct,1);
  assert.equal(stats.rows[0].next,2);
  assert.equal(stats.completed,0);
  assert.equal(stats.next.id,lessons[0].id);
  record.lessons[lessons[0].id].answers=Array(8).fill(true);
  assert.equal(engine.courseStats(lessons,record).percent,50);
  assert.equal(engine.courseStats(lessons,record).next.id,lessons[1].id);
  assert.equal(engine.lessons({name:'Custom'},{prompts:[]},[],[['Review {course}?','Reflect.']])[0].questions[0].q,'Review Custom?');
});
