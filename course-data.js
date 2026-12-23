// Course metadata and short review prompts for the personalized course workspace.
window.MOMENTUM_COURSES = {
  subjects: {
    calculus: { ids:['apcalcab','apcalcbc'], topic:'ap-calc-ab', tools:['formulas','converter'], prompts:[
      ['What does the derivative at a point represent?','The instantaneous rate of change, or slope of the tangent line.'],
      ['How can a definite integral represent accumulated change?','It adds signed contributions over an interval.'],
      ['What does continuity at x = a require?','The function value and the limit at a must exist and be equal.']] },
    precalculus: { ids:['precalc'], tools:['formulas','converter'], prompts:[
      ['What is the period of sin(x) in radians?','2π.'],
      ['What does the horizontal shift in f(x − h) do for h > 0?','It shifts the graph h units to the right.'],
      ['When is log₁₀(x) defined over the real numbers?','For x > 0.']] },
    math: { ids:['alg2','geo'], tools:['formulas','converter'], prompts:[
      ['How do you check a solution to an equation?','Substitute it into the original equation and verify both sides agree.'],
      ['What is the slope between (1, 2) and (3, 8)?','(8 − 2) / (3 − 1) = 3.'],
      ['What does the Pythagorean theorem relate?','The side lengths of a right triangle: a² + b² = c².']] },
    statistics: { ids:['apstats'], topic:'ap-stats', tools:['formulas','gpa'], prompts:[
      ['When is the median a useful measure of center?','When a distribution is skewed or has outliers.'],
      ['What does random sampling help reduce?','Selection bias in how observations are chosen.'],
      ['What does a correlation near zero indicate?','Little linear association, though a nonlinear relationship may exist.']] },
    physics: { ids:['apphysics1','apphysicsc','honphys','regphys'], topic:'ap-physics-1', tools:['formulas','converter','simulations'], prompts:[
      ['A 2 kg object experiences a net force of 6 N. What is its acceleration?','a = F / m = 3 m/s².'],
      ['What happens to kinetic energy if speed doubles?','It becomes four times as large because KE = ½mv².'],
      ['What is the slope of a position–time graph?','Velocity.']] },
    biology: { ids:['apbio','honbio','regbio'], topic:'ap-bio', tools:['simulations'], prompts:[
      ['What is the role of the cell membrane?','It regulates movement of substances into and out of the cell.'],
      ['Where does the light-dependent stage of photosynthesis occur?','In the thylakoid membranes of chloroplasts.'],
      ['How does natural selection change a population?','Heritable traits associated with reproductive success can become more common over generations.']] },
    chemistry: { ids:['apchem','honchem','regchem'], topic:'ap-chem', tools:['formulas','converter','simulations'], prompts:[
      ['What does the atomic number tell you?','The number of protons in an atom.'],
      ['What is a mole?','An amount of substance containing 6.02214076 × 10²³ specified entities.'],
      ['How does a catalyst affect a reaction?','It provides a pathway with lower activation energy.']] },
    history: { ids:['apush','apworld','honush','wh'], topic:'ap-us-hist', tools:[], prompts:[
      ['How can a primary source help a historical argument?','It provides evidence from the period, interpreted in its historical context.'],
      ['What is the difference between continuity and change?','Continuity describes what persists over time. Change describes what becomes different.'],
      ['What should a historical thesis include?','A defensible claim that answers the prompt and suggests a line of reasoning.']] },
    government: { ids:['apgov','usgov'], topic:'ap-gov', tools:[], prompts:[
      ['What is federalism?','The division of power between national and state governments.'],
      ['What is the purpose of checks and balances?','To allow branches of government to limit one another’s power.'],
      ['What does the First Amendment protect?','Religion, speech, press, assembly, and petition.']] },
    english: { ids:['aplang','aplit','honeng','regeng'], topic:'ap-lang', tools:[], prompts:[
      ['What is a claim in an argument?','A position the writer supports with reasons and evidence.'],
      ['How does imagery contribute to a passage?','Sensory details help create an impression, mood, or meaning.'],
      ['What should commentary explain after a quotation?','How the evidence supports the claim or interpretation.']] },
    psychology: { ids:['appsych'], topic:'ap-psych', tools:[], prompts:[
      ['What is classical conditioning?','Learning an association between two stimuli.'],
      ['How does positive reinforcement affect behavior?','Adding a desirable consequence increases the likelihood of the behavior.'],
      ['What is a confounding variable?','A factor that varies with the independent variable and can influence the outcome.']] },
    environmental: { ids:['apes'], tools:['simulations','converter'], prompts:[
      ['What is biodiversity?','The variety of life at genetic, species, and ecosystem levels.'],
      ['How does a food web differ from a food chain?','A food web shows multiple interconnected feeding relationships.'],
      ['What is a renewable resource?','A resource replenished naturally on a human timescale.']] },
    computing: { ids:['apcsa','apcsps'], tools:[], prompts:[
      ['What is a loop used for?','Repeating a set of instructions while a condition holds or for a specified count.'],
      ['What is a function or method?','A reusable block of code that performs a task.'],
      ['What is an array?','An indexed collection of elements.']] },
    algebraOne: { ids:['honalg1'], tools:['formulas'], prompts:[
      ['Solve 3x + 5 = 20.','x = 5. Subtract 5, then divide by 3.'],
      ['What is the slope of y = -2x + 7?','The slope is -2.'],
      ['How do you factor x² + 5x + 6?','(x + 2)(x + 3), because 2 + 3 = 5 and 2 × 3 = 6.']] },
    geometry: { ids:['hongeo'], tools:['formulas','converter'], prompts:[
      ['What is the sum of the interior angles of a hexagon?','720°, using (n − 2) × 180°.'],
      ['When are two triangles similar by AA?','When two pairs of corresponding angles are congruent.'],
      ['Find the hypotenuse of a right triangle with legs 6 and 8.','10, by the Pythagorean theorem.']] },
    globalStudies: { ids:['globalstudies'], tools:[], prompts:[
      ['How can geography influence settlement?','Access to water, resources, transport, and climate can shape where people settle.'],
      ['What is cultural diffusion?','The spread of cultural ideas, practices, or technologies between groups.'],
      ['How can you evaluate a historical source?','Consider its author, audience, context, purpose, and evidence.']] },
    spanishOne: { ids:['spanish1'], tools:[], prompts:[
      ['How do you say “I am a student” in Spanish?','Soy estudiante.'],
      ['Which article agrees with “libros”?','Los libros.'],
      ['Conjugate hablar in the present for tú.','Hablas.']] },
    spanishTwo: { ids:['spanish2'], tools:[], prompts:[
      ['What is the yo preterite form of comer?','Comí.'],
      ['When is the imperfect useful?','For habitual past actions, descriptions, and background.'],
      ['Translate “I am going to study.”','Voy a estudiar.']] },
    spanishThree: { ids:['spanish3'], tools:[], prompts:[
      ['Complete “Espero que tú ___ bien” using estar.','Espero que tú estés bien.'],
      ['What does “había terminado” mean?','I/he/she had finished, depending on the subject.'],
      ['When can por express a cause?','When it means because of, as in “por la lluvia.”']] },
    spanishFour: { ids:['spanish4'], tools:[], prompts:[
      ['Complete “Si tuviera tiempo, ___ más” using viajar.','Viajaría.'],
      ['What tense is “hubiera sabido”?','The pluperfect subjunctive.'],
      ['How can you introduce a contrasting argument?','Use a connector such as “sin embargo” or “no obstante.”']] },
    apSpanish: { ids:['apspanish'], tools:[], prompts:[
      ['What should an argumentative essay use as evidence?','Relevant details from the provided sources, integrated into a clear argument.'],
      ['What is the goal of a cultural comparison?','Compare a cultural practice or perspective in a Spanish-speaking community with one in your own community.'],
      ['How can you respond to a formal email in Spanish?','Use a formal greeting, address each question, and close appropriately.']] },
    language: { ids:['honspanish'], tools:[], prompts:[] }
  },
  studyPlans: {
    calculus:['Limits and continuity','Derivatives and rates of change','Integrals and accumulation','Applications'],
    precalculus:['Functions and transformations','Trigonometry','Exponential and logarithmic functions','Sequences and series'],
    math:['Equations and functions','Graphs and transformations','Geometry and measurement','Problem solving'],
    statistics:['Distributions','Sampling and experiments','Probability','Inference and regression'],
    physics:['Motion and forces','Energy and momentum','Rotation and waves','Graphs and units'],
    biology:['Cells and membranes','Energy in living systems','Genetics and evolution','Ecology'],
    environmental:['Ecosystems and biodiversity','Populations','Energy resources','Conservation'],
    chemistry:['Atomic structure','Bonding and reactions','Stoichiometry','Energy and equilibrium'],
    history:['Historical context','Causes and effects','Primary sources','Evidence-based essays'],
    government:['Constitutional foundations','Branches of government','Civil liberties','Participation'],
    english:['Close reading','Evidence and commentary','Argument structure','Revision'],
    psychology:['Research methods','Learning and cognition','Development','Social behavior'],
    computing:['Variables and expressions','Conditions and loops','Methods and functions','Collections'],
    language:['Listening','Reading','Vocabulary in context','Speaking and writing'],
    algebraOne:['Linear equations and inequalities','Functions and graphs','Systems of equations','Exponents and quadratics'],
    geometry:['Proofs and triangle congruence','Similarity and right triangles','Circles','Area, surface area, and volume'],
    globalStudies:['Geography and regions','Culture and identity','Trade and migration','Historical sources and global change'],
    spanishOne:['Greetings and introductions','Present tense','Everyday vocabulary','Articles and adjective agreement'],
    spanishTwo:['Preterite and imperfect','Travel and daily life','Direct and indirect objects','Future plans'],
    spanishThree:['Present subjunctive','Past tense review','Por and para','Conversation and cultural perspectives'],
    spanishFour:['Conditional and hypothetical statements','Advanced subjunctive','Literary and media analysis','Formal writing and discussion'],
    apSpanish:['Interpretive listening and reading','Interpersonal communication','Argumentative writing','Cultural comparisons']
  },
  tools: {
    practice:['Practice','Work through available subject questions and review explanations.'],
    formulas:['Formula reference','Look up equations and common relationships.'],
    converter:['Unit converter','Convert measurements while solving problems.'],
    simulations:['Interactive labs','Explore visual science simulations.'],
    timer:['Focus timer','Set a focused study session.'],
    journal:['Notebook','Write notes and record questions.'],
    flashcards:['Flashcards','Practice recall with saved cards and self-tests.'],
    calendar:['Calendar','Track assignments, exams, and deadlines.']
  },
  reflection: [
    ['What is the most important idea you learned in {course} this week?','Explain it in your own words, then check your class notes for missing details.'],
    ['What is one question you still have about {course}?','Write a specific question and identify a resource or person who can help.'],
    ['How could you apply a concept from {course} to an example?','Choose a concept, describe an example, and explain the connection.']
  ]
};

// Course-specific review sets for classes without an existing practice bank.
(() => {
  const reviews=[
    ['algebraOne','hon-algebra-1','Regular/Honors Algebra 1','math',[
      ['Solve 2(x − 3) = 10.','x = 8. Divide by 2, then add 3.'],
      ['What does a vertical line test check?','Whether a graph represents a function.'],
      ['Simplify (x³)(x²).','x⁵, by adding exponents with the same base.']]],
    ['geometry','hon-geometry','Regular/Honors Geometry','math',[
      ['What does SAS congruence require?','Two corresponding sides and their included angle.'],
      ['What is the circumference of a circle of radius 3?','6π units.'],
      ['What is the volume of a rectangular prism with sides 2, 3, and 4?','24 cubic units.']]],
    ['globalStudies','global-studies','Global Studies','social',[
      ['How does migration affect cultural exchange?','People carry languages, traditions, and ideas to new places.'],
      ['What is a trade network?','A system of routes and relationships used to exchange goods and ideas.'],
      ['What is a region?','An area defined by shared physical, cultural, or political features.']]],
    ['spanishOne','spanish-1','Spanish 1','language',[
      ['Translate “Good morning.”','Buenos días.'],
      ['Conjugate tener in the present for yo.','Tengo.'],
      ['How do you say “The small house”?','La casa pequeña.']]],
    ['spanishTwo','spanish-2','Spanish 2','language',[
      ['Conjugate hablar in the preterite for nosotros.','Hablamos.'],
      ['Which tense fits a completed past event?','The preterite.'],
      ['Replace “el libro” with a direct object pronoun in “Tengo el libro.”','Lo tengo.']]],
    ['spanishThree','spanish-3','Spanish 3','language',[
      ['Complete “Es importante que ella ___” using estudiar.','Es importante que ella estudie.'],
      ['What is the present perfect of hacer for yo?','He hecho.'],
      ['Give an example of para expressing purpose.','Estudio para aprender.']]],
    ['spanishFour','spanish-4','Spanish 4','language',[
      ['Complete “Ojalá que ___” using llover in the present subjunctive.','Ojalá que llueva.'],
      ['What does “habría llegado” express?','A conditional perfect meaning would have arrived.'],
      ['Complete “Si hubiera estudiado, ___ aprobado.”','Habría aprobado.']]],
    ['apSpanish','ap-spanish','AP Spanish Language','language',[
      ['What is the purpose of an interpersonal conversation task?','To respond meaningfully to a conversational partner in context.'],
      ['How should you organize a source-based argument?','State a thesis, support it with relevant source evidence, and connect the evidence to the claim.'],
      ['What makes a cultural comparison specific?','Name a practice or perspective and explain a meaningful similarity or difference using concrete examples.']]]
  ];
  const languageSets=[
    ['frenchOne','french1','french-1','French 1',['Greetings','Present tense','Articles','Everyday vocabulary'],[
      ['How do you say “Good morning”?','Bonjour.'],['Conjugate être for je.','Je suis.'],['What is the plural definite article?','Les.'],
      ['Translate “I have a book.”','J’ai un livre.'],['What does “Comment ça va ?” mean?','How are you?'],['Translate “the small house.”','La petite maison.']]],
    ['frenchTwo','french2','french-2','French 2',['Passé composé','Imperfect','Object pronouns','Travel'],[
      ['Give the passé composé of parler for je.','J’ai parlé.'],['When is the imperfect used?','For habitual actions or background in the past.'],['Replace “le livre” in “Je lis le livre.”','Je le lis.'],
      ['What auxiliary does aller use in the passé composé?','Être.'],['Translate “We were studying.”','Nous étudiions.'],['What does “un billet aller-retour” mean?','A round-trip ticket.']]],
    ['frenchThree','french3','french-3','French 3',['Subjunctive','Past tense narration','Relative pronouns','Discussion'],[
      ['Complete “Il faut que tu ___” with être.','Il faut que tu sois.'],['What does “j’avais fini” mean?','I had finished.'],['When does qui act as a relative pronoun?','When it is the subject of the relative clause.'],
      ['Translate “I want you to come.”','Je veux que tu viennes.'],['What is the conditional of avoir for je?','J’aurais.'],['Give a connector meaning however.','Cependant or pourtant.']]],
    ['frenchFour','french4','french-4','French 4',['Conditional statements','Advanced narration','Literary analysis','Formal writing'],[
      ['Complete “Si j’avais le temps, je ___” with voyager.','Je voyagerais.'],['What does “bien que” usually require?','The subjunctive.'],['What is a thesis in an essay?','The central claim the essay develops.'],
      ['What does “j’aurais compris” mean?','I would have understood.'],['How do you introduce a formal request?','For example, “Je vous écris pour demander…”'],['What is a metaphor?','A comparison that describes one thing as another.']]],
    ['apFrench','apfrench','ap-french','AP French Language',['Interpretive communication','Interpersonal speaking','Argumentative writing','Cultural comparison'],[
      ['What is the goal of a cultural comparison?','Explain a cultural practice or perspective using concrete examples from two communities.'],['How should a source-based argument begin?','With a clear thesis addressing the prompt.'],['What makes an email response appropriate?','A suitable greeting, responses to the questions, and an appropriate closing.'],
      ['How can you support a claim in French?','Use relevant evidence and explain its connection to the claim.'],['What does “cependant” mean?','However.'],['How can you handle an unfamiliar word while listening?','Use context and the surrounding ideas to infer its meaning.']]],
    ['germanOne','german1','german-1','German 1',['Greetings','Present tense','Articles','Everyday vocabulary'],[
      ['How do you say “Good morning”?','Guten Morgen.'],['Conjugate sein for ich.','Ich bin.'],['What are the three singular definite articles?','Der, die, das.'],
      ['Translate “I have a book.”','Ich habe ein Buch.'],['What does “Wie geht es dir?” mean?','How are you?'],['Conjugate sprechen for du.','Du sprichst.']]],
    ['germanTwo','german2','german-2','German 2',['Perfect tense','Accusative and dative','Separable verbs','Travel'],[
      ['Give the perfect tense of machen for ich.','Ich habe gemacht.'],['Which case usually marks a direct object?','Accusative.'],['Where does a separable prefix go in a main clause?','At the end of the clause.'],
      ['Give the perfect tense of gehen for ich.','Ich bin gegangen.'],['What is the dative definite article for masculine nouns?','Dem.'],['Translate “I am buying a ticket.”','Ich kaufe eine Fahrkarte.']]],
    ['germanThree','german3','german-3','German 3',['Subordinate clauses','Past narration','Konjunktiv II','Discussion'],[
      ['Where does the conjugated verb go in a weil clause?','At the end.'],['What does “ich würde gehen” express?','I would go.'],['What is the simple past of sein for ich?','Ich war.'],
      ['Translate “although” as a conjunction.','Obwohl.'],['Give the past participle of schreiben.','Geschrieben.'],['What case follows mit?','Dative.']]],
    ['germanFour','german4','german-4','German 4',['Advanced clauses','Hypotheticals','Text analysis','Formal writing'],[
      ['What does “ich hätte gelernt” mean?','I would have studied.'],['What does a relative pronoun refer to?','A noun or pronoun in the main clause.'],['Give a formal German closing.','Mit freundlichen Grüßen.'],
      ['Complete “Wenn ich Zeit hätte, ___ ich reisen.”','Würde.'],['What is the passive in “Das Buch wird gelesen”?','A present passive construction.'],['What does “dennoch” mean?','Nevertheless.']]],
    ['apGerman','apgerman','ap-german','AP German Language',['Interpretive communication','Interpersonal speaking','Argumentative writing','Cultural comparison'],[
      ['How should a source-based argument use evidence?','Connect relevant details from the sources to a clear claim.'],['What makes a cultural comparison specific?','Use concrete examples from both communities and explain the comparison.'],['How should a formal email address the recipient?','Use an appropriate formal greeting and answer the requested points.'],
      ['What does “allerdings” mean?','However or admittedly, depending on context.'],['How can you clarify an unfamiliar spoken phrase?','Use context or ask for clarification.'],['What should a concluding argument sentence do?','Reinforce the thesis in light of the evidence.']]]
  ];
  for (const [profile,id,subject,label,plan,questions] of languageSets) {
    window.MOMENTUM_COURSES.subjects[profile]={ids:[id],tools:[],prompts:questions.slice(0,3)};
    window.MOMENTUM_COURSES.studyPlans[profile]=plan;
    reviews.push([profile,subject,label,'language',questions.slice(3)]);
  }
  for (const [profile,subject,label,dept,extra] of reviews) {
    const p=window.MOMENTUM_COURSES.subjects[profile];
    p.topic=subject;
    if (typeof _subjectMeta!=='undefined') _subjectMeta[subject]={label,color:'#98733c',dept};
    if (typeof practiceTopics!=='undefined') {
      for (const [suffix,name,questions] of [
        ['core','Core review',p.prompts],['extra','Additional practice',extra]
      ]) {
        const id=subject+'-'+suffix;
        if (!practiceTopics.some(t=>t && t.id===id)) practiceTopics.push({
          id,subject,level:subject.startsWith('ap-')?'ap':'hs',name:label+' — '+name,
          tags:[label,...window.MOMENTUM_COURSES.studyPlans[profile]],videos:[],
          questions:questions.map(([q,a])=>({q,a}))
        });
      }
    }
  }
  if (typeof _deptOrder!=='undefined' && !_deptOrder.includes('language')) {
    _deptOrder.push('language'); _deptLabel.language='Languages'; _deptColor.language='#98733c';
  }
})();

window.MOMENTUM_LEARNING = (() => {
  function lessons(course,profile,topics,reflection) {
    const out=[];
    for (const topic of topics) {
      const questions=(topic.questions || []).filter(q=>q && typeof q.q==='string' && typeof q.a==='string');
      for (let i=0;i<questions.length;i+=8) {
        const part=Math.floor(i/8)+1, parts=Math.ceil(questions.length/8);
        out.push({id:topic.id+':'+part,title:topic.name+(parts>1?' · Part '+part:''),
          questions:questions.slice(i,i+8).map(q=>({q:q.q,a:q.a}))});
      }
    }
    if (!out.length) {
      const prompts=profile.prompts?.length?profile.prompts:reflection.map(([q,a])=>[q.replace('{course}',course.name),a]);
      out.push({id:'guided-review',title:course.name+' · Guided review',questions:prompts.map(([q,a])=>({q,a}))});
    }
    return out;
  }
  function lessonStats(lesson,record) {
    const answers=record?.answers || [], reviewed=lesson.questions.filter((_,i)=>typeof answers[i]==='boolean').length;
    const correct=lesson.questions.filter((_,i)=>answers[i]===true).length;
    const next=lesson.questions.findIndex((_,i)=>typeof answers[i]!=='boolean');
    return {reviewed,correct,total:lesson.questions.length,complete:reviewed===lesson.questions.length,next:next<0?0:next};
  }
  function courseStats(lessons,record) {
    const rows=lessons.map(l=>lessonStats(l,record?.lessons?.[l.id]));
    const completed=rows.filter(r=>r.complete).length;
    const reviewed=rows.reduce((n,r)=>n+r.reviewed,0), correct=rows.reduce((n,r)=>n+r.correct,0);
    const preferred=lessons.findIndex((l,i)=>l.id===record?.lastLesson && !rows[i].complete);
    const first=rows.findIndex(r=>!r.complete);
    return {completed,reviewed,correct,total:lessons.length,percent:lessons.length?Math.round(completed/lessons.length*100):0,
      next:lessons[preferred>=0?preferred:first>=0?first:0],rows};
  }
  return {lessons,lessonStats,courseStats};
})();
