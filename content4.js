// content4.js — inline math solver for the practice search bar.
// Exposes window.STU_MATH.trySolve(query). Depends on math.min.js (vendored locally).
// Returns:
//   null                                            -> query is not math; normal topic search
//   {solved:true,  problem, answer, lines, topicWords}  topicWords: null (pure math) or leftover words
//   {solved:false, problem, message, topicWords}       -> couldn't solve; topicWords = original query
(function(){
'use strict';

// ---------- unit vocabulary ----------
var UNIT_TO_MATHJS = {
  km:'km', kilometer:'km', kilometers:'km', kilometre:'km', kilometres:'km',
  m:'m', meter:'m', meters:'m', metre:'m', metres:'m',
  cm:'cm', centimeter:'cm', centimeters:'cm',
  mm:'mm', millimeter:'mm', millimeters:'mm',
  mi:'mile', mile:'mile', miles:'mile',
  ft:'foot', foot:'foot', feet:'foot',
  in:'inch', inch:'inch', inches:'inch',
  yd:'yard', yard:'yard', yards:'yard',
  kg:'kg', kilogram:'kg', kilograms:'kg', kilo:'kg', kilos:'kg',
  g:'gram', gram:'gram', grams:'gram',
  lb:'lb', lbs:'lb', pound:'lb', pounds:'lb',
  oz:'ounce', ounce:'ounce', ounces:'ounce',
  l:'litre', liter:'litre', liters:'litre', litres:'litre',
  ml:'ml', milliliter:'ml', milliliters:'ml',
  gal:'gallon', gallon:'gallon', gallons:'gallon',
  mph:'mile/hour', kmh:'km/hour', kph:'km/hour', knot:'knot', knots:'knot',
  celsius:'degC', centigrade:'degC', c:'degC',
  fahrenheit:'degF', f:'degF',
  kelvin:'K', k:'K', '°c':'degC', '°f':'degF'
};
var UNIT_LABEL = {km:'km', m:'m', cm:'cm', mm:'mm', mile:'miles', foot:'feet', inch:'inches',
  yard:'yards', kg:'kg', gram:'grams', lb:'lbs', ounce:'oz', litre:'liters', ml:'ml',
  gallon:'gallons', degC:'°C', degF:'°F', K:'K', 'mile/hour':'mph', 'km/hour':'km/h', knot:'knots'};

// words that may appear inside a math phrase without breaking it
var MATH_WORDS = {
  what:1, whats:1, is:1, how:1, much:1, many:1, the:1, a:1, an:1, of:1, to:1, into:1, in:1, on:1, from:1, between:1, at:1, as:1,
  equals:1, equal:1, plus:1, minus:1, times:1, multiplied:1, divided:1, by:1, over:1,
  power:1, squared:1, cubed:1, half:1, quarter:1, double:1, twice:1, triple:1,
  percent:1, percentage:1, sqrt:1, root:1, square:1, degrees:1, degree:1, answer:1,
  average:1, avg:1, mean:1, increase:1, increased:1, decrease:1, decreased:1,
  off:1, discount:1, loss:1, gain:1, reduction:1,
  base:1, choose:1, factorial:1, deg:1,
  vertex:1, median:1, mode:1, stdev:1, std:1, variance:1, sum:1, total:1,
  gcd:1, gcf:1, hcf:1, lcm:1, prime:1, primes:1, factor:1, factors:1,
  fraction:1, ratio:1, decimal:1, decimals:1, nearest:1, places:1, digits:1,
  round:1, mod:1, roll:1, flip:1, toss:1, random:1, coin:1, dice:1, die:1,
  heads:1, tails:1, number:1, numbers:1, change:1, standard:1, deviation:1,
  cube:1, one:1
};
var MATH_VERBS = {solve:1, calculate:1, compute:1, evaluate:1, convert:1};
var FUNC_WORDS = {sqrt:1, sin:1, cos:1, tan:1, log:1, ln:1, exp:1, abs:1, pi:1, e:1, x:1, y:1};
var FLUFF = ['what','whats','is','solve','calculate','compute','evaluate','convert',
             'how','much','many','the','answer','me','please','equals','equal','to','of','in','into'];

function normUnit(w){
  var u = (w||'').toLowerCase().replace(/[^a-z°]/g,'');
  if(!u) return null;
  if(UNIT_TO_MATHJS[u]) return UNIT_TO_MATHJS[u];
  var s = u.replace(/s$/,'');
  if(UNIT_TO_MATHJS[s]) return UNIT_TO_MATHJS[s];
  return null;
}

// ---------- math-y classification (for detecting math queries) ----------
function isMathyWord(w){
  var raw = w, lw = w.toLowerCase();
  if(!/[a-z0-9]/i.test(raw)) return true;              // pure punctuation (operators, ?, commas)
  if(/^d\s*\/\s*dx$/i.test(raw)) return true;          // d/dx
  if(/^\d+(st|nd|rd|th)$/i.test(raw)) return true;     // ordinals: 4th
  var letters = lw.replace(/[^a-z]/g,'');
  if(!letters){
    // numbers / operator chunks like "15%", "(3+4)*12", "2x+5=13"(no, has x)
    return /[\d]/.test(raw) || /^[+\-*/^=%(),.]+$/.test(raw);
  }
  if(FUNC_WORDS[letters] || MATH_VERBS[letters] || MATH_WORDS[letters]) return true;
  // function-call chunks like "sin(x)", "sqrt(x)", "cos(x)+1"
  if(/^(sqrt|sin|cos|tan|log|ln|abs|exp)x*$/i.test(letters) && /[()]/.test(raw)) return true;
  if(/^deriv|^derivt|^derriv|^integ|^antider|^graph|^plot|^sketch|^2nd$|^second$/.test(letters)) return true;
  if(normUnit(letters)) return true;
  // chunks like "2x+5=13", "5x", "e^x", "2e^x": letters are variables only, plus a digit or ^
  var onlyVars = true;
  for(var i=0;i<letters.length;i++){ if('xye'.indexOf(letters[i])<0){ onlyVars=false; break; } }
  if(onlyVars && (/\d/.test(raw) || /\^/.test(raw))) return true;
  return false;
}

// ---------- formatting ----------
function esc(s){
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
function fmtNum(v){
  if(typeof v !== 'number' || !isFinite(v)) return String(v);
  if(Math.abs(v - Math.round(v)) < 1e-10) return String(Math.round(v));
  var r = parseFloat(v.toPrecision(10));
  return String(r);
}

// ---------- expression building ----------
function buildExpr(raw){
  var s = ' ' + raw.toLowerCase().replace(/[?]+/g,' ').replace(/\s+/g,' ') + ' ';
  var ws = s.trim().split(' ');
  while(ws.length && FLUFF.indexOf(ws[0])>=0) ws.shift();
  while(ws.length && FLUFF.indexOf(ws[ws.length-1])>=0) ws.pop();
  s = ws.join(' ');
  if(!s) return null;

  s = s.replace(/to\s+the\s+power\s+of/g,'^').replace(/raised\s+to\s+the/g,'^')
       .replace(/to\s+power\s+of/g,'^');
  // percentages: "15% of 80" / "15 percent of 80"
  s = s.replace(/(-?[\d.]+)\s*(?:%|percent(?:age)?)\s+of\s+(-?[\d.]+)/g, '(($1/100)*$2)');
  // percent change: "increase 80 by 15%", "80 increased by 15%", "50% off 80",
  // "20% increase on 80", "80 decreased by 30%"
  s = s.replace(/(?:increase|raise)\s+(-?[\d.]+)\s+by\s+(-?[\d.]+)\s*(?:%|percent)/g, '($1*(1+($2/100)))')
       .replace(/(-?[\d.]+)\s+increased?\s+by\s+(-?[\d.]+)\s*(?:%|percent)/g, '($1*(1+($2/100)))')
       .replace(/(?:decrease|reduce|discount)\s+(-?[\d.]+)\s+by\s+(-?[\d.]+)\s*(?:%|percent)/g, '($1*(1-($2/100)))')
       .replace(/(-?[\d.]+)\s+decreased?\s+by\s+(-?[\d.]+)\s*(?:%|percent)/g, '($1*(1-($2/100)))')
       .replace(/(-?[\d.]+)\s*(?:%|percent)\s+off\s+(-?[\d.]+)/g, '($2*(1-($1/100)))')
       .replace(/(-?[\d.]+)\s*(?:%|percent)\s+(?:increase|gain|markup)\s+(?:of|on|in)\s+(-?[\d.]+)/g, '($2*(1+($1/100)))')
       .replace(/(-?[\d.]+)\s*(?:%|percent)\s+(?:decrease|loss|reduction)\s+(?:of|on|in)\s+(-?[\d.]+)/g, '($2*(1-($1/100)))');
  // stats over a list: "average of 3, 4, 5", "median of 3 5 8", "sum of 1 2 3"
  s = s.replace(/standard\s+deviation/g, 'stdev');
  s = s.replace(/\b(average|avg|mean|median|stdev|std|variance|sum|total)\s+(?:of\s+)?((?:[\d.]+[,\s]+)+[\d.]+)/g, function(all, fn, nums){
    var f = (fn === 'stdev' || fn === 'std') ? 'std' : (fn === 'total' ? 'sum' : fn);
    return f + '(' + nums.split(/[,\s]+/).filter(Boolean).join(', ') + ')';
  });
  // rounding: "round 3.567 to 2 decimals" / "round 1234 to nearest 100"
  s = s.replace(/round\s+(-?[\d.]+)\s+to\s+(?:the\s+)?nearest\s+(-?[\d.]+)/g, 'round($1/$2)*$2')
       .replace(/round\s+(-?[\d.]+)\s+to\s+(\d+)\s*(?:decimal(?:s)?|places?|digits?)/g, 'round($1, $2)')
       .replace(/\bround\s+(-?[\d.]+)/g, 'round($1)');
  // mod: "17 mod 5"
  s = s.replace(/(-?[\d.]+)\s+mod\s+(-?[\d.]+)/g, 'mod($1, $2)');
  // nth roots: "cube root of 27", "4th root of 16"
  s = s.replace(/cube\s+root\s+(?:of\s+)?([\d.]+)/g, 'cbrt($1)')
       .replace(/(\d+)(?:st|nd|rd|th)\s+root\s+(?:of\s+)?([\d.]+)/g, 'nthRoot($2, $1)');
  // "12 is what percent of 48"
  s = s.replace(/(-?[\d.]+)\s+is\s+what\s+percent(?:age)?\s+of\s+(-?[\d.]+)/g, '(($1/$2)*100)');
  // fraction / multiplier words
  s = s.replace(/\bhalf\s+of\b/g,'0.5*').replace(/\bquarter\s+of\b/g,'0.25*')
       .replace(/\bdouble\b/g,'2*').replace(/\btwice\b/g,'2*').replace(/\btriple\b/g,'3*')
       .replace(/\bthree\s+times\b/g,'3*');
  // log with base: "log base 2 of 8"
  s = s.replace(/\b(?:log|logarithm)\s+base\s+([\d.]+)\s+(?:of\s+)?([\d.]+)/g, 'log($2, $1)');
  // function application without parens: "ln 5", "sqrt 144", "sin 30 degrees", "ln e"
  s = s.replace(/\b(sin|cos|tan)\s+(?:of\s+)?([\d.]+)\s*(?:degrees?|deg)\b/g, '$1($2 deg)');
  s = s.replace(/\b(ln|log|sqrt|exp|sin|cos|tan|abs)\s+(?:of\s+)?([\d.]+|e|pi|x)\b/g, '$1($2)');
  s = s.replace(/\blog\(\s*([\d.]+)\s*\)/g, 'log10($1)');   // bare log = base 10
  s = s.replace(/\bln\(/g, 'log(');                                // mathjs: natural log is log()
  // factorial / combinations in words
  s = s.replace(/\b([\d.]+)\s+factorial\b/g, '($1)!')
       .replace(/\b([\d.]+)\s+choose\s+([\d.]+)\b/g, 'combinations($1, $2)');
  // roots
  s = s.replace(/square\s+root(?:\s+of)?\s+([\d.]+)/g,'sqrt($1)')
       .replace(/\bsqrt(?:\s+of)?\s+([\d.]+)/g,'sqrt($1)');
  // powers
  s = s.replace(/([\d.]+)\s*squared\b/g,'($1)^2').replace(/([\d.]+)\s*cubed\b/g,'($1)^3');
  // word operators
  s = s.replace(/multiplied\s+by/g,'*').replace(/divided\s+by/g,'/')
       .replace(/\bplus\b/g,'+').replace(/\bminus\b/g,'-')
       .replace(/\btimes\b/g,'*').replace(/\bover\b/g,'/')
       .replace(/\bof\b/g,'*')
       .replace(/\bequals?\b/g,'=').replace(/\bis\b/g,'=');
  s = s.replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-');
  return s.trim();
}

// ---------- unit conversion ----------
function tryConversion(expr){
  var m = expr.match(/(-?[\d.]+)\s*([a-z°]+)\s+(?:to|in|into)\s+([a-z°]+)\s*$/);
  if(!m) return null;
  var val = parseFloat(m[1]);
  var uL = normUnit(m[2]), uR = normUnit(m[3]);
  if(isNaN(val) || !uL || !uR || uL === uR) return null;
  var math = window.math;
  if(!math) return null;
  try{
    var res = math.evaluate(val + ' ' + uL + ' to ' + uR);
    var num = (res && typeof res.toNumber === 'function') ? res.toNumber(uR) : null;
    var label = UNIT_LABEL[uR] || uR;
    var shown = (num !== null && isFinite(num)) ? (fmtNum(num) + ' ' + label)
                                                : (res ? res.toString() : null);
    if(!shown) return null;
    return {
      answer: shown,
      lines: [fmtNum(val) + ' ' + (UNIT_LABEL[uL] || uL) + ' = ' + shown]
    };
  }catch(e){ return null; }
}

// ---------- equation solving (linear / quadratic, via sampling) ----------
function solveEquation(expr){
  var parts = expr.split('=');
  if(parts.length !== 2) return null;
  var f = '(' + parts[0] + ') - (' + parts[1] + ')';
  var math = window.math;
  if(!math) return null;
  var ys = [];
  try{
    for(var k=0;k<=4;k++){
      var v = math.evaluate(f, {x:k});
      if(typeof v !== 'number' || !isFinite(v)) return null;
      ys.push(v);
    }
  }catch(e){ return null; }
  var f0=ys[0], f1=ys[1], f2=ys[2], f3=ys[3], f4=ys[4];
  var c0 = f0;
  var c2 = (f2 - 2*f1 + f0) / 2;
  var c1 = (f1 - f0) - c2;
  var scale = Math.max(1, Math.abs(f3), Math.abs(f4));
  if(Math.abs(f3 - (c0 + 3*c1 + 9*c2)) > 1e-6*scale) return null;   // not degree <= 2
  if(Math.abs(f4 - (c0 + 4*c1 + 16*c2)) > 1e-6*scale) return null;
  if(Math.abs(c2) < 1e-12){
    if(Math.abs(c1) < 1e-12){
      return {kind:'identity', truth: Math.abs(c0) < 1e-9, c0:c0};
    }
    var x = -c0/c1;
    return {kind:'linear', x:x, c0:c0, c1:c1};
  }
  return {kind:'quadratic', A:c2, B:c1, C:c0};
}

// ---------- main entry ----------
// ---------- calculus / graphing (plain-English) ----------
function prettify(s){
  return String(s).replace(/\s*\*\s*/g,'').replace(/\s*\^\s*/g,'^');
}
function gcd(a,b){ a=Math.abs(Math.round(a)); b=Math.abs(Math.round(b)); while(b){ var t=a%b; a=b; b=t; } return a||1; }
function coStr(num, den){
  var v = num/den;
  if(Math.abs(v - Math.round(v)) < 1e-9) return String(Math.round(v));
  if(Math.abs(num - Math.round(num)) < 1e-9){
    var g = gcd(num, den), n2 = Math.round(num)/g, d2 = den/g;
    return (n2<0?'-':'') + Math.abs(n2) + '/' + d2;
  }
  return fmtNum(v);
}
function powStr(p){
  if(p === 2) return '\u00B2';
  if(p === 3) return '\u00B3';
  return '^' + p;
}

// ---------- special plain-English operations ----------
function toFraction(x){
  if(Math.abs(x - Math.round(x)) < 1e-12) return Math.round(x) + '/1';
  var sign = x < 0 ? '-' : '';
  x = Math.abs(x);
  var h0 = 0, h1 = 1, k0 = 1, k1 = 0, b = x, guard = 0;
  do{
    var a = Math.floor(b);
    var h2 = a*h1 + h0, k2 = a*k1 + k0;
    h0 = h1; h1 = h2; k0 = k1; k1 = k2;
    if(k1 > 100000 || ++guard > 40) break;
    b = 1/(b - a);
  } while(Math.abs(x - h1/k1) > 1e-9*Math.max(1e-9,Math.abs(x)));
  if(!k1) return null;
  var g = gcd(h1, k1);
  return sign + (h1/g) + '/' + (k1/g);
}
function isPrime(n){
  n = Math.round(n);
  if(n < 2) return false;
  if(n % 2 === 0) return n === 2;
  for(var i = 3; i*i <= n; i += 2) if(n % i === 0) return false;
  return true;
}
function primeFactors(n){
  n = Math.round(n);
  if(n < 2) return null;
  var out = [], d = 2;
  while(d*d <= n){
    var c = 0;
    while(n % d === 0){ n /= d; c++; }
    if(c) out.push([d, c]);
    d += (d === 2 ? 1 : 2);
  }
  if(n > 1) out.push([n, 1]);
  return out;
}
function factorString(fs){
  var parts = fs.map(function(p){
    return p[0] + (p[1] > 1 ? '^' + p[1] : '');
  });
  return parts.join(' \u00D7 ');
}
function numsFrom(s){
  return (s.match(/-?[\d.]+/g) || []).map(parseFloat).filter(function(v){ return isFinite(v); });
}

// returns a result object, or null if the phrase isn't one of these
function trySpecial(phrase){
  var lp = ' ' + phrase.toLowerCase() + ' ', m;

  if(/\b(flip|toss)\b[^]*\bcoin\b/.test(lp)){
    var heads = Math.random() < 0.5;
    return {answer: heads ? 'Heads' : 'Tails',
            lines: ['flipped a coin \u2192 ' + (heads ? 'Heads' : 'Tails')]};
  }
  if((m = lp.match(/\broll\s+(?:(\d+|one|a|an)\s+)?(?:dice|die)\b/))){
    var cnt = m[1] && /^\d+$/.test(m[1]) ? parseInt(m[1], 10) : 1;
    var n = Math.max(1, Math.min(6, cnt)), rolls = [], tot = 0;
    for(var i = 0; i < n; i++){ var rv = 1 + Math.floor(Math.random()*6); rolls.push(rv); tot += rv; }
    return {answer: n > 1 ? (tot + '  (' + rolls.join(' + ') + ')') : String(rolls[0]),
            lines: ['rolled ' + n + (n > 1 ? ' dice' : ' die') + ' \u2192 ' + rolls.join(', ')]};
  }
  if((m = lp.match(/\brandom\b(?:\s+number)?\s*(?:between|from)?\s*(-?[\d.]+)\s*(?:to|and|-)\s*(-?[\d.]+)/))){
    var ra = parseFloat(m[1]), rb = parseFloat(m[2]);
    if(rb < ra){ var t = ra; ra = rb; rb = t; }
    var isInt = (ra === Math.round(ra)) && (rb === Math.round(rb));
    var rr = isInt ? Math.round(ra + Math.random()*(rb - ra + 1)) : ra + Math.random()*(rb - ra);
    return {answer: fmtNum(rr), lines: ['random in [' + fmtNum(ra) + ', ' + fmtNum(rb) + ']']};
  }

  // "0.375 as a fraction"
  if((m = lp.match(/(-?[\d.]+)\s+(?:as|to)\s+a?\s*(?:fraction|ratio)/))){
    var fr = toFraction(parseFloat(m[1]));
    if(fr) return {answer: m[1] + ' = ' + fr, lines: [m[1] + ' \u2192 ' + fr]};
  }
  // "is 97 prime"
  if((m = lp.match(/(?:is\s+)?([\d.]+)\s+(?:a\s+)?prime\b/)) && !/factors/.test(lp)){
    var pn = Math.round(parseFloat(m[1]));
    var ip = isPrime(pn);
    return {answer: (ip ? 'Yes \u2014 ' + pn + ' is prime' : 'No \u2014 ' + pn + ' is not prime' + (ip ? '' : ' (divisible by ' + (pn % 2 === 0 ? 2 : smallestDivisor(pn)) + ')')),
            lines: [pn + ' \u2192 ' + (ip ? 'prime' : 'composite')]};
  }
  // "prime factors of 360" / "factor 60"
  if((m = lp.match(/(?:prime\s+)?factors?\s+(?:of\s+)?([\d.]+)/)) || (m = lp.match(/\bfactor(?:ize|ise)?\s+([\d.]+)/))){
    var fs = primeFactors(parseFloat(m[1]));
    if(fs && fs.length){
      if(fs.length === 1 && fs[0][1] === 1) return {answer: m[1] + ' is prime', lines: [m[1] + ' has no factors other than 1 and itself']};
      return {answer: factorString(fs), lines: [m[1] + ' = ' + factorString(fs)]};
    }
  }
  // gcd / lcm
  if((m = lp.match(/\b(gcd|gcf|hcf|lcm)\b\s*(?:of)?\s*([\d.,\s]*[\d.])/))){
    var nums = numsFrom(m[2]);
    if(nums.length >= 2){
      var acc = nums[0], fn = (m[1] === 'lcm') ? lcm2 : gcd2;
      for(var j = 1; j < nums.length; j++) acc = fn(acc, nums[j]);
      if(nums.length === 2 && m[1] !== 'lcm' && nums[0] === nums[1]) {}
      return {answer: m[1] + '(' + nums.join(', ') + ') = ' + fmtNum(acc),
              lines: [m[1] + ' of ' + nums.join(', ') + ' = ' + fmtNum(acc)]};
    }
  }
  // mode
  if((m = lp.match(/\bmode\s+(?:of\s+)?((?:[\d.]+[,\s]+)+[\d.]+)/))){
    var mnums = numsFrom(m[1]), counts = {}, best = 0, bestV = [];
    mnums.forEach(function(v){ counts[v] = (counts[v] || 0) + 1; });
    Object.keys(counts).forEach(function(v){
      if(counts[v] > best){ best = counts[v]; bestV = [v]; }
      else if(counts[v] === best) bestV.push(v);
    });
    if(best > 1 || bestV.length > 1){
      return {answer: bestV.join(', ') + (bestV.length > 1 ? ' (all appear ' + best + '\u00D7)' : ' (appears ' + best + '\u00D7)'),
              lines: ['mode of ' + mnums.join(', ') + ' = ' + bestV.join(', ')]};
    }
    return {answer: 'no mode (all values appear once)', lines: ['mode of ' + mnums.join(', ')]};
  }
  // percent change: "percent change from 40 to 50"
  if((m = lp.match(/percent(?:age)?\s+change\s+from\s+([\d.]+)\s+to\s+([\d.]+)/))){
    var pa = parseFloat(m[1]), pb = parseFloat(m[2]);
    if(pa !== 0){
      var pc = (pb - pa)/Math.abs(pa)*100;
      return {answer: fmtNum(pc) + '% ' + (pc >= 0 ? 'increase' : 'decrease'),
              lines: ['(' + fmtNum(pb) + ' \u2212 ' + fmtNum(pa) + ') / ' + fmtNum(pa) + ' \u00D7 100 = ' + fmtNum(pc) + '%']};
    }
  }
  // vertex of a parabola
  if((m = lp.match(/\bvertex\b\s+(?:of\s+)?([\s\S]+)/)) && /x\s*[\d^]|x\^|\^2|2x|\bx\b/.test(m[1])){
    var cf = polyOf(calcBody(m[1]));
    if(cf && cf.length >= 3 && Math.abs(cf[2]) > 1e-12){
      var vx = -cf[1]/(2*cf[2]);
      var vy = cf[2]*vx*vx + cf[1]*vx + (cf[0] || 0);
      return {answer: '(' + fmtNum(vx) + ', ' + fmtNum(vy) + ')',
              lines: ['x = \u2212b/2a = ' + fmtNum(vx), 'y = f(' + fmtNum(vx) + ') = ' + fmtNum(vy)]};
    }
  }
  return null;
}
function gcd2(a,b){ a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b)); while(b){ var t = a % b; a = b; b = t; } return a; }
function lcm2(a,b){ a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b)); return (a && b) ? a/gcd2(a,b)*b : 0; }
function smallestDivisor(n){
  if(n % 2 === 0) return 2;
  for(var i = 3; i*i <= n; i += 2) if(n % i === 0) return i;
  return n;
}

// two-variable linear system: ["2x+3y=12", "x-y=1"]
function solveSystem(eqs){
  var math = window.math;
  var rows = [];
  for(var i = 0; i < eqs.length; i++){
    var parts = eqs[i].split('=');
    if(parts.length !== 2) return null;
    var f = '(' + parts[0] + ') - (' + parts[1] + ')';
    var c, a, b, chk;
    try{
      c = math.evaluate(f, {x:0, y:0});
      a = math.evaluate(f, {x:1, y:0}) - c;
      b = math.evaluate(f, {x:0, y:1}) - c;
      chk = math.evaluate(f, {x:2, y:3});
    }catch(e){ return null; }
    if([c,a,b,chk].some(function(v){ return typeof v !== 'number' || !isFinite(v); })) return null;
    if(Math.abs(chk - (2*a + 3*b + c)) > 1e-6*(1 + Math.abs(chk))) return null;  // not linear
    rows.push([a, b, c]);
  }
  var A = rows[0], B = rows[1];
  var D = A[0]*B[1] - B[0]*A[1];
  if(Math.abs(D) < 1e-12) return null;
  var x = (-A[2]*B[1] + B[2]*A[1]) / D;
  var y = (-B[2]*A[0] + A[2]*B[0]) / D;
  return {answer: 'x = ' + fmtNum(x) + ',  y = ' + fmtNum(y),
          lines: [eqs.join(' , '),
                  'x = ' + fmtNum(x) + ', y = ' + fmtNum(y)]};
}

function detectCalc(phrase){
  var lp = ' ' + phrase.toLowerCase() + ' ', m;
  if((m = lp.match(/\b(graph|plot|sketch)\s+(?:the\s+|of\s+)?([\s\S]+)$/))){
    var range = null, body = m[2];
    var rm = body.match(/^(.*?)(?:\bfrom|\bbetween)\s+(-?[\d.]+)\s+(?:to|and)\s+(-?[\d.]+)\s*$/);
    if(rm){ body = rm[1].trim(); range = [parseFloat(rm[2]), parseFloat(rm[3])]; }
    return {kind:'graph', body: body, range: range};
  }
  if((m = lp.match(/\bd\s*\/\s*dx\s+([\s\S]+)$/))) return {kind:'deriv', body: m[1]};
  if((m = lp.match(/\b(?:second|2nd)\s+(?:derivative|deriv\w*|derivt\w*|derriv\w*)\s+(?:of\s+)?([\s\S]+)$/))) return {kind:'deriv2', body: m[1]};
  if((m = lp.match(/\b(?:derivative|deriv\w*|derivt\w*|derriv\w*)\s+(?:of\s+)?([\s\S]+)$/))) return {kind:'deriv', body: m[1]};
  if((m = lp.match(/\b(?:antideriv\w*|in?tegr\w*)\s+(?:of\s+)?([\s\S]+)$/))) return {kind:'integ', body: m[1]};
  return null;
}

function calcBody(body){
  var s = String(body).replace(/[?]+/g,'').replace(/\s+/g,' ').trim();
  s = s.replace(/^y\s*=\s*/,'').replace(/^f\s*\(\s*x\s*\)\s*=\s*/,'');
  s = s.replace(/to\s+the\s+power\s+of/g,'^')
       .replace(/([\d.]+)\s*squared/g,'($1)^2').replace(/([\d.]+)\s*cubed/g,'($1)^3')
       .replace(/multiplied\s+by/g,'*').replace(/divided\s+by/g,'/')
       .replace(/\bplus\b/g,'+').replace(/\bminus\b/g,'-')
       .replace(/\btimes\b/g,'*').replace(/\bover\b/g,'/')
       .replace(/×/g,'*').replace(/÷/g,'/');
  return s.trim();
}

// coefficients (index = power) of a polynomial in x, by sampling; null if not polynomial
function polyOf(expr){
  var math = window.math, s = [], k, i, j;
  for(k=0;k<12;k++){
    var v;
    try{ v = math.evaluate(expr, {x:k}); }catch(e){ return null; }
    if(typeof v !== 'number' || !isFinite(v)) return null;
    s.push(v);
  }
  function zero(a){ for(var q=0;q<a.length;q++) if(Math.abs(a[q]) > 1e-9*(1+Math.abs(a[q]))) return false; return true; }
  var arr = s.slice(), m = 0;
  while(m < 10 && !zero(arr)){
    var nd = [];
    for(i=0;i<arr.length-1;i++) nd.push(arr[i+1]-arr[i]);
    if(!nd.length) break;
    arr = nd; m++;
  }
  if(!zero(arr)) return null;
  var deg = m - 1;
  if(deg < 0) return [0];
  if(deg > 8) return null;
  var n = deg + 1, A = [];
  for(i=0;i<n;i++){ var row=[]; for(j=0;j<n;j++) row.push(Math.pow(i,j)); row.push(s[i]); A.push(row); }
  for(i=0;i<n;i++){
    var piv = i;
    for(j=i+1;j<n;j++) if(Math.abs(A[j][i]) > Math.abs(A[piv][i])) piv = j;
    if(Math.abs(A[piv][i]) < 1e-12) return null;
    var tmp = A[i]; A[i] = A[piv]; A[piv] = tmp;
    for(j=i+1;j<n;j++){
      var f = A[j][i]/A[i][i];
      for(var c2=i;c2<=n;c2++) A[j][c2] -= f*A[i][c2];
    }
  }
  var cf = new Array(n);
  for(i=n-1;i>=0;i--){
    var v2 = A[i][n];
    for(j=i+1;j<n;j++) v2 -= A[i][j]*cf[j];
    cf[i] = v2/A[i][i];
  }
  for(i=0;i<n;i++) if(Math.abs(cf[i]) < 1e-9) cf[i] = 0;
  for(var px=deg+2; px<=deg+3 && px<12; px++){
    var pred = 0;
    for(j=0;j<n;j++) pred += cf[j]*Math.pow(px,j);
    if(Math.abs(pred - s[px]) > 1e-6*(1+Math.abs(s[px]))) return null;
  }
  return cf;
}

// antiderivative of a polynomial or standard form; returns display string or null
function integrateExpr(body){
  var b = body.replace(/\s+/g,'');
  if(/^-?sin\(?x\)?$/.test(b)){
    return (b.charAt(0) === '-' ? 'cos(x)' : '-cos(x)') + ' + C';
  }
  if(/^cos\(?x\)?$/.test(b)) return 'sin(x) + C';
  if(/^e\^?x$|^exp\(?x\)?$/.test(b)) return 'e^x + C';
  if(/^1\/x$/.test(b) || /^x\^-1$/.test(b)) return 'ln(x) + C';
  if(/^sqrt\(?x\)?$/.test(b) || /^x\^0\.5$/.test(b)) return '(2/3)x^(3/2) + C';
  var mm = b.match(/^(-?)(\d*\.?\d*)\*?x(?:\^(-?[\d.]+))?$/);
  if(mm){
    var sign = mm[1] ? -1 : 1;
    var c = mm[2] === '' ? 1 : parseFloat(mm[2]);
    var p = mm[3] !== undefined ? parseFloat(mm[3]) : 1;
    if(p === -1) return (c===1?'':fmtNum(c)) + ' * ln(x) + C';
    var np = p + 1, co = coStr(sign*c, np);
    var one = co === '1';
    return (one ? '' : co) + (one ? '' : ' ') + 'x' + powStr(np) + ' + C';
  }
  var cf = polyOf(body);
  if(!cf) return null;
  var parts = [];
  for(var j=cf.length-1;j>=0;j--){
    if(!cf[j]) continue;
    var power = j+1, cj = cf[j], co;
    if(Math.abs(cj - Math.round(cj)) < 1e-9) co = coStr(Math.round(cj), power);
    else co = coStr(cj, power);
    parts.push({co: co, p: power});
  }
  if(!parts.length) return 'C';
  var s = '';
  for(var q=0;q<parts.length;q++){
    var co2 = parts[q].co, neg = co2.charAt(0) === '-';
    var mag = neg ? co2.slice(1) : co2, one2 = mag === '1';
    s += (q===0 ? (neg?'-':'') : (neg?' \u2212 ' : ' + '));
    s += (one2 ? '' : mag + ' ');
    s += (parts[q].p === 1 ? 'x' : 'x' + powStr(parts[q].p));
  }
  return s + ' + C';
}

// graph the expression in x; returns an SVG string or null
function graphSVG(expr, x0, x1){
  var math = window.math;
  if(typeof x0 !== 'number' || typeof x1 !== 'number' || x0 >= x1){ x0 = -10; x1 = 10; }
  var N = 241, pts = [], ys = [], i;
  for(i=0;i<N;i++){
    var x = x0 + (x1-x0)*i/(N-1), y = null;
    try{
      var v = math.evaluate(expr, {x:x});
      if(typeof v === 'number' && isFinite(v) && Math.abs(v) < 1e12){ y = v; ys.push(v); }
    }catch(e){}
    pts.push([x, y]);
  }
  if(ys.length < 10) return null;
  ys.sort(function(a,b){ return a-b; });
  var lo = ys[Math.floor(ys.length*0.02)], hi = ys[Math.floor(ys.length*0.98)];
  if(hi - lo < 1e-9){ lo -= 1; hi += 1; }
  var pad = (hi-lo)*0.08; lo -= pad; hi += pad;
  var W = 320, H = 200;
  function X(x){ return (x-x0)/(x1-x0)*(W-20)+10; }
  function Y(y){ return H-10-(y-lo)/(hi-lo)*(H-20); }
  var path = '', pen = false;
  for(i=0;i<N;i++){
    var p = pts[i];
    if(p[1] === null || p[1] < lo || p[1] > hi){ pen = false; continue; }
    var sx = X(p[0]).toFixed(1), sy = Y(p[1]).toFixed(1);
    if(!pen){ path += 'M' + sx + ' ' + sy; pen = true; }
    else path += ' L' + sx + ' ' + sy;
  }
  if(path.length < 10) return null;
  var deco = '';
  for(var g2=1;g2<5;g2++){
    deco += '<line x1="' + (W*g2/5).toFixed(1) + '" y1="0" x2="' + (W*g2/5).toFixed(1) + '" y2="' + H + '" stroke="currentColor" stroke-opacity=".07"/>';
    deco += '<line x1="0" y1="' + (H*g2/5).toFixed(1) + '" x2="' + W + '" y2="' + (H*g2/5).toFixed(1) + '" stroke="currentColor" stroke-opacity=".07"/>';
  }
  if(x0 <= 0 && x1 >= 0) deco += '<line x1="' + X(0).toFixed(1) + '" y1="0" x2="' + X(0).toFixed(1) + '" y2="' + H + '" stroke="currentColor" stroke-opacity=".35"/>';
  if(lo <= 0 && hi >= 0) deco += '<line x1="0" y1="' + Y(0).toFixed(1) + '" x2="' + W + '" y2="' + Y(0).toFixed(1) + '" stroke="currentColor" stroke-opacity=".35"/>';
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="graph of y = ' + esc(expr) + '" style="width:100%;max-width:420px;height:auto;display:block;margin:12px auto 0;background:var(--surface2);color:var(--text);border:1px solid var(--border);border-radius:10px;">'
    + deco
    + '<path d="' + path + '" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>'
    + '</svg>';
}

function calcResult(calc){
  var math = window.math;
  var body = calcBody(calc.body);
  if(!body || !/x/i.test(body)) return null;

  // derivative, possibly at a point: "derivative of x^2 at x=3"
  if(calc.kind === 'deriv' || calc.kind === 'deriv2'){
    var at = null, pm = body.match(/\bat\s+x\s*=\s*(-?[\d.]+|pi|e)\s*$/);
    if(pm){ at = pm[1]; body = body.replace(/\bat\s+x\s*=\s*(-?[\d.]+|pi|e)\s*$/, '').trim(); }
    var d = math.derivative(body, 'x');
    if(calc.kind === 'deriv2') d = math.derivative(d, 'x');
    try{ d = math.simplify(d); }catch(e){}
    var ds = prettify(d.toString());
    var label = calc.kind === 'deriv2' ? "f''(x)" : "f'(x)";
    if(at !== null){
      var pt;
      try{ pt = math.evaluate(at); }catch(e){ pt = null; }
      if(typeof pt === 'number'){
        var val;
        try{ val = d.evaluate({x: pt}); }catch(e){ val = null; }
        if(typeof val === 'number'){
          return {answer: label.replace('(x', '(' + at) + ' = ' + fmtNum(val),
                  lines: ['f(x) = ' + prettify(body), 'f\u2032 at x = ' + at + ' \u2192 ' + fmtNum(val)]};
        }
      }
    }
    return {
      answer: label + ' = ' + ds,
      lines: ['f(x) = ' + prettify(body),
              (calc.kind === 'deriv2' ? 'd\u00B2/dx\u00B2 ' : 'd/dx ') + '[' + prettify(body) + '] = ' + ds]
    };
  }

  // integral: indefinite, or definite with "from a to b"
  if(calc.kind === 'integ'){
    var ir = body.match(/\bfrom\s+(-?[\d.]+|pi|e)\s+to\s+(-?[\d.]+|pi|e)\s*$/);
    if(ir){
      var iBody = body.replace(/\bfrom\s+(-?[\d.]+|pi|e)\s+to\s+(-?[\d.]+|pi|e)\s*$/, '').trim();
      var ia, ib;
      try{ ia = math.evaluate(ir[1]); ib = math.evaluate(ir[2]); }catch(e){ ia = ib = null; }
      if(typeof ia === 'number' && typeof ib === 'number'){
        var fn;
        try{ fn = math.parse(iBody); }catch(e){ fn = null; }
        if(fn){
          var F = function(xv){ try{ var v = fn.evaluate({x: xv}); return (typeof v === 'number' && isFinite(v)) ? v : NaN; }catch(e){ return NaN; } };
          var N = 1000, h = (ib - ia)/N, sum = F(ia) + F(ib), ok = isFinite(sum);
          for(var k = 1; k < N && ok; k++){
            var yv = F(ia + k*h);
            if(isNaN(yv)){ ok = false; break; }
            sum += yv * (k % 2 ? 4 : 2);
          }
          if(ok){
            var val2 = sum*h/3;
            return {answer: fmtNum(val2),
                    lines: ['\u222B ' + prettify(iBody) + ' dx from ' + fmtNum(ia) + ' to ' + fmtNum(ib) + ' \u2248 ' + fmtNum(val2) + ' (Simpson\u2019s rule)']};
          }
        }
      }
    }
    var r = integrateExpr(body);
    if(!r) return null;
    return {
      answer: '\u222B = ' + r,
      lines: ['f(x) = ' + prettify(body), '\u222B f(x) dx = ' + r]
    };
  }

  if(calc.kind === 'graph'){
    var svg = graphSVG(body, calc.range ? calc.range[0] : undefined, calc.range ? calc.range[1] : undefined);
    if(!svg) return null;
    return {
      answer: 'y = ' + prettify(body),
      lines: ['plotted y = ' + prettify(body) + (calc.range ? ' for x in [' + calc.range[0] + ', ' + calc.range[1] + ']' : ' for x in [\u221210, 10]')],
      graph: svg
    };
  }
  return null;
}

function trySolve(query){
  var q = (query || '').replace(/\s+/g,' ').trim();
  if(!q || !window.math) return null;

  // leading run of math-y words is the math phrase; the rest is for topic search
  var words = q.split(' ');
  var i = 0;
  while(i < words.length && isMathyWord(words[i])) i++;
  var phrase = words.slice(0, i).join(' ');
  var rest = words.slice(i).join(' ');

  // must contain a real math signal
  var lp = phrase.toLowerCase();
  var hasUnit = /\b(km|kilometers?|meters?|cm|mm|mi|miles?|ft|feet|foot|in|inch(?:es)?|yards?|kg|kilos?|grams?|lbs?|pounds?|oz|ounces?|liters?|litres?|ml|gallons?|celsius|centigrade|fahrenheit|kelvin|degrees?|mph|kmh|kph|knots?)\b/.test(lp) || /\b[cfk]\b/.test(lp);
  var hasVarX = /(^|[^a-z0-9])x([^a-z0-9]|$)/.test(lp) || /\d\s*x/.test(lp) || /x\s*[\d^]/.test(lp) || /x\(/.test(lp);
  var calcKW = /\b(deriv\w*|derivt\w*|derriv\w*|in?tegr\w*|antideriv\w*|graph|plot|sketch|second|2nd)\b/.test(lp) || /d\s*\/\s*dx/.test(lp);
  var fnKW = /\b(ln|log|sqrt|exp|sin|cos|tan|pi|factorial|choose|abs)\b/.test(lp) || /\be\s*\^/.test(lp) || ((/(^|[^a-z])e([^a-z0-9]|$)/.test(lp)) && /\d|\^/.test(lp));
  var opSignal = /[+\-*/^=%!]/.test(phrase);
  var kwSignal = /\b(of|sqrt|root|square|squared|cubed|half|quarter|double|twice|triple|percent|percentage|power|times|plus|minus|over|divided|multiplied|average|avg|mean|median|mode|stdev|std|variance|sum|total|increase|increased|decrease|decreased|off|discount|gcd|gcf|hcf|lcm|prime|factor|factors|fraction|ratio|vertex|round|mod|at|change|number)\b/.test(lp);
  var signal = (/\d/.test(phrase) && (opSignal || /%/.test(phrase) || kwSignal || (/\b(to|into|in)\b/.test(lp) && hasUnit)))
    || (calcKW && hasVarX)
    || (fnKW && (/\d/.test(phrase) || hasVarX || /(^|[^a-z0-9])e([^a-z0-9]|$)/.test(lp)))
    || (opSignal && hasVarX)
    || /\b(flip|toss)\b[\s\S]*\bcoin\b/.test(lp)
    || /\broll\b[\s\S]*\b(dice|die)\b/.test(lp)
    || (/\brandom\b/.test(lp) && /\d/.test(phrase));
  if(!phrase || !signal) return null;

  var calc = detectCalc(phrase);
  var expr = calc ? null : buildExpr(phrase);
  var out = {solved:false, problem: q};

  // leftover topic words
  var topicWords = rest.split(/\s+/).filter(function(w){
    return w && !/^[\d.,?%+=-]+$/.test(w) && !MATH_VERBS[w.toLowerCase()];
  }).join(' ');
  out.topicWords = topicWords || null;

  var result = null;
  if(!calc && !expr){
    try{ result = trySpecial(phrase); }catch(e){ result = null; }
  } else if(calc){
    try{
      result = calcResult(calc);
    }catch(e){ result = null; }
  } else if(expr){
    try{
      result = attempt(expr);
    }catch(e){ result = null; }
  }
  // special ops first if the phrase is one (fraction, prime, dice, ...)
  if(!result){
    try{ result = trySpecial(phrase); }catch(e){ result = null; }
  }

  if(!result){
    out.message = 'couldn\u2019t solve that as math \u2014 showing topic results instead';
    // fall back to the leftover topic words if any, else the whole query
    out.topicWords = topicWords || q;
    return out;
  }

  out.solved = true;
  out.answer = result.answer;
  out.lines = result.lines || [];
  out.graph = result.graph || null;
  // pure math (no leftover words) -> caller shows only the card
  if(out.topicWords === null && rest.trim()) out.topicWords = null;
  return out;
}

// real roots of f(x)=0 found numerically (scan + bisection)
function numericRoots(expr){
  var math = window.math;
  var parts = expr.split('=');
  if(parts.length !== 2) return null;
  var f = '(' + parts[0] + ') - (' + parts[1] + ')';
  var fn;
  try{ fn = math.parse(f); }catch(e){ return null; }
  function F(xv){
    try{ var v = fn.evaluate({x: xv}); return (typeof v === 'number' && isFinite(v) && Math.abs(v) < 1e12) ? v : NaN; }catch(e){ return NaN; }
  }
  var roots = [], valid = 0;
  function push(r){ for(var q = 0; q < roots.length; q++) if(Math.abs(roots[q] - r) < 1e-3) return; roots.push(r); }
  function scan(LO, HI, step){
    var prev = F(LO);
    for(var x = LO + step; x <= HI + 1e-9; x += step){
      var y = F(x);
      if(!isNaN(y)) valid++;
      if(!isNaN(prev) && !isNaN(y)){
        if(Math.abs(y) < 1e-10) push(x);
        else if(prev*y < 0){
          var lo = x - step, hi = x, flo = prev;
          for(var it = 0; it < 60; it++){
            var mid = (lo + hi)/2, fm = F(mid);
            if(isNaN(fm)) break;
            if(flo*fm <= 0) hi = mid; else { lo = mid; flo = fm; }
          }
          push((lo + hi)/2);
        }
      }
      prev = y;
      if(roots.length >= 8) return;
    }
  }
  scan(-10, 10, 0.005);          // typical homework range first
  if(!roots.length) scan(-100, 100, 0.05);   // then look wider
  if(roots.length){
    var shown = roots.slice(0, 6).map(function(r){ return 'x \u2248 ' + fmtNum(r); });
    return {answer: shown.join(',  ') + (roots.length > 6 ? '  (\u2026)' : ''),
            lines: ['found ' + roots.length + ' real root' + (roots.length > 1 ? 's' : '') + ' (numeric)']};
  }
  if(valid > 1500){
    return {answer: 'no real roots in [\u2212100, 100]', lines: ['f(x) has no sign change in the scanned range']};
  }
  return null;
}

// "2x+3y=12" -> y = (12 - 2x)/3
function solveForY(expr){
  var math = window.math;
  var parts = expr.split('=');
  if(parts.length !== 2) return null;
  var f = '(' + parts[0] + ') - (' + parts[1] + ')';
  var c, ay, bx, chk;
  try{
    c = math.evaluate(f, {x:0, y:0});
    ay = math.evaluate(f, {x:0, y:1}) - c;
    bx = math.evaluate(f, {x:1, y:0}) - c;
    chk = math.evaluate(f, {x:2, y:3});
  }catch(e){ return null; }
  if([c, ay, bx, chk].some(function(v){ return typeof v !== 'number' || !isFinite(v); })) return null;
  if(Math.abs(chk - (2*bx + 3*ay + c)) > 1e-6*(1 + Math.abs(chk))) return null;  // not linear
  if(Math.abs(ay) < 1e-12) return null;
  var A = -c, B = -bx, C = ay;
  var ys = 'y = (' + fmtNum(A) + (B < 0 ? ' \u2212 ' : ' + ') + fmtNum(Math.abs(B)) + 'x) / ' + fmtNum(C);
  return {answer: ys, lines: [expr.replace(/=/g, ' = ') + ' \u2192 solve for y']};
}

function attempt(expr){
  var math = window.math;

  // unit conversion?
  var conv = tryConversion(expr);
  if(conv) return conv;

  // equation?
  if(expr.indexOf('=') >= 0){
    // system of two linear equations in x and y: "2x+3y=12, x-y=1"
    if(/,/.test(expr) && /y/.test(expr)){
      var sysEqs = expr.split(',').map(function(s){ return s.trim(); }).filter(Boolean);
      if(sysEqs.length >= 2){
        var sys = solveSystem(sysEqs.slice(0, 2));
        if(sys) return sys;
        return null;
      }
    }
    var hasVar = /(^|[^a-z0-9])x([^a-z0-9]|$)/.test(expr) || /\d\s*x/.test(expr) || /x\s*[\d^(]/.test(expr);
    var hasY = /(^|[^a-z0-9])y([^a-z0-9]|$)/.test(expr) || /\d\s*y/.test(expr) || /y\s*[\d^(]/.test(expr);
    var sol = hasVar ? solveEquation(expr) : null;
    if(!sol && hasVar){
      var nr = numericRoots(expr);
      if(nr) return nr;
    }
    if(!sol && hasY){
      var fy = solveForY(expr);
      if(fy) return fy;
    }
    if(sol){
      if(sol.kind === 'linear'){
        return {answer: 'x = ' + fmtNum(sol.x),
                lines: [expr.replace(/=/g,' = ') + ' \u2192 x = ' + fmtNum(sol.x)]};
      }
      if(sol.kind === 'quadratic'){
        var D = sol.B*sol.B - 4*sol.A*sol.C;
        var qf = (Math.abs(sol.A - 1) < 1e-12 ? '' : (Math.abs(sol.A + 1) < 1e-12 ? '\u2212' : fmtNum(sol.A))) + 'x\u00B2'
               + (sol.B < 0 ? ' \u2212 ' : ' + ')
               + (Math.abs(Math.abs(sol.B) - 1) < 1e-12 ? '' : fmtNum(Math.abs(sol.B))) + 'x'
               + (sol.C < 0 ? ' \u2212 ' : ' + ') + fmtNum(Math.abs(sol.C)) + ' = 0';
        var lines = [qf, 'discriminant = ' + fmtNum(D)];
        var ans;
        if(D >= 0){
          var r1 = (-sol.B + Math.sqrt(D)) / (2*sol.A);
          var r2 = (-sol.B - Math.sqrt(D)) / (2*sol.A);
          if(Math.abs(D) < 1e-12){ ans = 'x = ' + fmtNum(r1) + ' (double root)'; }
          else { ans = 'x = ' + fmtNum(r1) + ' or x = ' + fmtNum(r2);
                 lines.push('x = (\u2212b \u00B1 \u221A(b\u00B2\u22124ac)) / 2a'); }
        } else {
          var re = -sol.B/(2*sol.A), im = Math.sqrt(-D)/(2*sol.A);
          ans = 'x = ' + fmtNum(re) + ' \u00B1 ' + fmtNum(Math.abs(im)) + 'i';
          lines.push('no real roots (complex)');
        }
        return {answer: ans, lines: lines};
      }
      if(sol.kind === 'identity'){
        return {answer: sol.truth ? 'True \u2014 both sides are equal' : 'False \u2014 sides are not equal',
                lines: [expr.replace(/=/g,' = ')]};
      }
    }
    // no variable: compare both sides
    try{
      var sides = expr.split('=');
      var a = math.evaluate(sides[0]), b = math.evaluate(sides[1]);
      if(typeof a === 'number' && typeof b === 'number'){
        return {answer: (Math.abs(a-b) < 1e-9 ? 'True' : 'False'),
                lines: [sides[0].trim() + ' = ' + fmtNum(a) + ',  ' + sides[1].trim() + ' = ' + fmtNum(b)]};
      }
    }catch(e){}
    return null;
  }

  // expression in x with no '=': auto-graph it
  var hx = /(^|[^a-z0-9])x([^a-z0-9]|$)/.test(expr) || /\d\s*x/.test(expr) || /x\s*[\d^(]/.test(expr) || /\(x\)/.test(expr);
  if(hx){
    var svg = graphSVG(expr);
    if(svg){
      return {answer: 'y = ' + prettify(expr),
              lines: ['graphed y = ' + prettify(expr) + ' for x in [\u221210, 10]'],
              graph: svg};
    }
    return null;
  }

  // plain arithmetic
  var v = math.evaluate(expr);
  var pretty = expr.replace(/0\.5\*/g,'half of ').replace(/0\.25\*/g,'quarter of ');
  if(typeof v === 'number'){
    return {answer: fmtNum(v), lines: [pretty + ' = ' + fmtNum(v)]};
  }
  if(v && typeof v === 'object' && v.isUnit){
    return {answer: v.toString(), lines: [pretty + ' = ' + v.toString()]};
  }
  if(v && typeof v === 'object' && v.re !== undefined && Math.abs(v.im) > 1e-12){
    return {answer: fmtNum(v.re) + ' + ' + fmtNum(v.im) + 'i', lines: [pretty + ' = ' + fmtNum(v.re) + ' + ' + fmtNum(v.im) + 'i']};
  }
  if(v && typeof v === 'object' && typeof v.toString === 'function'){
    var st = v.toString();
    if(st && st !== '[object Object]') return {answer: st, lines: [pretty + ' = ' + st]};
  }
  return null;
}

window.STU_MATH = { trySolve: trySolve };
})();
