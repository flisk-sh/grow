// Linear-time replacements for regexes that backtrack super-linearly (Sonar S5852). Each matches exactly what the
// regex in its comment matched; test/regex-linear.test.js holds the old regexes and compares.

// s.replace(/[<chars>]+$/, '')
export function trimEndChars(s, chars) {
  let end = s.length;
  while (end > 0 && chars.includes(s[end - 1])) end--;
  return end === s.length ? s : s.slice(0, end);
}

// s.replace(/<[^>]+>/g, repl)
export function stripTags(s, repl) {
  let out = '', pos = 0, i = s.indexOf('<');
  while (i !== -1) {
    const j = s.indexOf('>', i + 1);
    if (j === -1) break; // no '>' left: no later '<' can match either
    if (j === i + 1) { i = s.indexOf('<', i + 1); continue; } // "<>" has no body
    out += s.slice(pos, i) + repl; pos = j + 1; i = s.indexOf('<', pos);
  }
  return pos === 0 ? s : out + s.slice(pos);
}

// s.replace(/<(script|style|noscript|svg|title|template)\b[\s\S]*?<\/\1>/gi, repl)
export function stripBlocks(s, repl) {
  const open = /<(script|style|noscript|svg|title|template)\b/gi;
  const closers = new Map(); // name -> null once no closer is left anywhere after the scan point
  let out = '', pos = 0, m;
  while ((m = open.exec(s))) {
    const name = m[1].toLowerCase();
    let re = closers.get(name);
    if (re === null) continue;
    if (!re) { re = new RegExp('</' + name + '>', 'gi'); closers.set(name, re); }
    re.lastIndex = open.lastIndex;
    const c = re.exec(s);
    if (!c) { closers.set(name, null); continue; }
    out += s.slice(pos, m.index) + repl; pos = open.lastIndex = c.index + c[0].length;
  }
  return pos === 0 ? s : out + s.slice(pos);
}

// s.replace(/\s*https?:[/][/]\S+/g, '')
export function removeUrls(s) {
  const url = /https?:[/][/]\S+/g;
  let out = '', pos = 0, m;
  while ((m = url.exec(s))) {
    let a = m.index;
    while (a > pos && /\s/.test(s[a - 1])) a--;
    out += s.slice(pos, a); pos = url.lastIndex;
  }
  return pos === 0 ? s : out + s.slice(pos);
}
