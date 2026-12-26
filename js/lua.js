'use strict';

class LuaBreakSignal {}

class LuaMultiReturn {
  constructor(values) {
    this.values = values;
  }
}

class LuaReturnSignal {
  constructor(values) {
    this.values = values;
  }
}

class LuaTable {
  constructor() {
    this.map = new Map();
  }

  get(key) {
    if (key === null || key === undefined) return null;
    return this.map.has(key) ? this.map.get(key) : null;
  }

  set(key, val) {
    if (key === null || key === undefined) throw new Error('table index is nil');
    if (val === null || val === undefined) this.map.delete(key);
    else this.map.set(key, val);
  }

  length() {
    let n = 0;
    while (this.map.has(n + 1)) n++;
    return n;
  }
}

function luaIsTruthy(v) {
  return v !== null && v !== undefined && v !== false;
}

function luaToNumber(v) {
  if (typeof v === 'number') return v;
  if (typeof v === 'string') {
    const trimmed = v.trim();
    if (trimmed === '') return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function luaToString(v) {
  if (v === null || v === undefined) return 'nil';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'string') return v;
  if (typeof v === 'function') return 'function';
  if (v instanceof LuaTable) return 'table';
  return String(v);
}

function luaType(v) {
  if (v === null || v === undefined) return 'nil';
  if (typeof v === 'boolean') return 'boolean';
  if (typeof v === 'number') return 'number';
  if (typeof v === 'string') return 'string';
  if (typeof v === 'function') return 'function';
  if (v instanceof LuaTable) return 'table';
  return 'userdata';
}

function jsToLua(v) {
  if (v === null || v === undefined) return null;
  if (v instanceof LuaTable) return v;
  if (typeof v === 'boolean' || typeof v === 'number' || typeof v === 'string' || typeof v === 'function') return v;
  if (Array.isArray(v)) {
    const t = new LuaTable();
    for (let i = 0; i < v.length; i++) t.set(i + 1, jsToLua(v[i]));
    return t;
  }
  if (typeof v === 'object') {
    const t = new LuaTable();
    for (const k of Object.keys(v)) t.set(k, jsToLua(v[k]));
    return t;
  }
  return String(v);
}

function luaToJs(v) {
  if (v === null || v === undefined) return null;
  if (v instanceof LuaTable) {
    const obj = {};
    for (const [k, val] of v.map.entries()) obj[k] = luaToJs(val);
    return obj;
  }
  return v;
}

function luaTokenize(src) {
  const keywords = new Set([
    'and', 'break', 'do', 'else', 'elseif', 'end', 'false', 'for',
    'function', 'if', 'in', 'local', 'nil', 'not', 'or', 'repeat',
    'return', 'then', 'true', 'until', 'while'
  ]);
  const tokens = [];
  let i = 0;
  let line = 1;
  const len = src.length;

  const readLongString = () => {
    if (src[i] !== '[') return null;
    let eq = 0;
    let j = i + 1;
    while (j < len && src[j] === '=') { eq++; j++; }
    if (j >= len || src[j] !== '[') return null;
    i = j + 1;
    if (src[i] === '\n') { i++; line++; }
    const close = ']' + '='.repeat(eq) + ']';
    const start = i;
    const end = src.indexOf(close, i);
    if (end === -1) throw new Error(`Line ${line}: unfinished long string`);
    const text = src.slice(start, end);
    for (let k = start; k < end; k++) if (src[k] === '\n') line++;
    i = end + close.length;
    return text;
  };

  while (i < len) {
    const ch = src[i];
    if (ch === ' ' || ch === '\t' || ch === '\r') { i++; continue; }
    if (ch === '\n') { line++; i++; continue; }

    if (ch === '-' && src[i + 1] === '-') {
      i += 2;
      if (src[i] === '[') {
        const saved = i;
        try {
          const blk = readLongString();
          if (blk !== null) continue;
        } catch (e) {
          throw e;
        }
        i = saved;
      }
      while (i < len && src[i] !== '\n') i++;
      continue;
    }

    if (ch === '[') {
      const longStr = readLongString();
      if (longStr !== null) {
        tokens.push({ type: 'string', value: longStr, line });
        continue;
      }
    }

    if (ch === '"' || ch === "'") {
      const q = ch;
      i++;
      let s = '';
      while (i < len && src[i] !== q) {
        if (src[i] === '\\') {
          i++;
          const esc = src[i];
          if (esc === 'n') s += '\n';
          else if (esc === 't') s += '\t';
          else if (esc === 'r') s += '\r';
          else if (esc === '\\') s += '\\';
          else if (esc === '"') s += '"';
          else if (esc === "'") s += "'";
          else s += esc || '';
          i++;
        } else {
          if (src[i] === '\n') throw new Error(`Line ${line}: unfinished string`);
          s += src[i++];
        }
      }
      if (src[i] !== q) throw new Error(`Line ${line}: unfinished string`);
      i++;
      tokens.push({ type: 'string', value: s, line });
      continue;
    }

    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      const start = i;
      if (ch === '0' && (src[i + 1] === 'x' || src[i + 1] === 'X')) {
        i += 2;
        while (i < len && /[0-9a-fA-F]/.test(src[i])) i++;
      } else {
        while (i < len && /[0-9]/.test(src[i])) i++;
        if (src[i] === '.') {
          i++;
          while (i < len && /[0-9]/.test(src[i])) i++;
        }
        if (src[i] === 'e' || src[i] === 'E') {
          i++;
          if (src[i] === '+' || src[i] === '-') i++;
          while (i < len && /[0-9]/.test(src[i])) i++;
        }
      }
      const raw = src.slice(start, i);
      tokens.push({ type: 'number', value: Number(raw), line });
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      const start = i;
      while (i < len && /[a-zA-Z0-9_]/.test(src[i])) i++;
      const word = src.slice(start, i);
      tokens.push({ type: keywords.has(word) ? 'kw' : 'ident', value: word, line });
      continue;
    }

    const three = src.slice(i, i + 3);
    if (three === '...') {
      tokens.push({ type: 'sym', value: '...', line });
      i += 3;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (['==', '~=', '<=', '>=', '..'].includes(two)) {
      tokens.push({ type: 'sym', value: two, line });
      i += 2;
      continue;
    }
    if ('+-*/%^#(){}[];:,.<>='.includes(ch)) {
      tokens.push({ type: 'sym', value: ch, line });
      i++;
      continue;
    }

    throw new Error(`Line ${line}: unexpected character '${ch}'`);
  }

  tokens.push({ type: 'eof', value: '', line });
  return tokens;
}

function luaParse(tokens) {
  let pos = 0;
  const peek = (off = 0) => tokens[Math.min(pos + off, tokens.length - 1)];
  const next = () => tokens[pos++];
  const isKw = (v) => peek().type === 'kw' && peek().value === v;
  const isSym = (v) => peek().type === 'sym' && peek().value === v;
  const matchKw = (v) => isKw(v) ? (next(), true) : false;
  const matchSym = (v) => isSym(v) ? (next(), true) : false;
  const expectKw = (v) => {
    if (!isKw(v)) throw new Error(`Line ${peek().line}: expected '${v}', got '${peek().value || 'EOF'}'`);
    return next();
  };
  const expectSym = (v) => {
    if (!isSym(v)) throw new Error(`Line ${peek().line}: expected '${v}', got '${peek().value || 'EOF'}'`);
    return next();
  };
  const expectIdent = () => {
    if (peek().type !== 'ident') throw new Error(`Line ${peek().line}: expected identifier, got '${peek().value || 'EOF'}'`);
    return next().value;
  };

  const blockStops = new Set(['end', 'else', 'elseif', 'until']);

  function parseBlock() {
    const stmts = [];
    while (peek().type !== 'eof' && !(peek().type === 'kw' && blockStops.has(peek().value))) {
      while (matchSym(';')) {}
      if (peek().type === 'eof' || (peek().type === 'kw' && blockStops.has(peek().value))) break;
      stmts.push(parseStmt());
      while (matchSym(';')) {}
    }
    return { type: 'block', stmts };
  }

  function parseParams() {
    expectSym('(');
    const params = [];
    let vararg = false;
    if (!isSym(')')) {
      do {
        if (matchSym('...')) { vararg = true; break; }
        params.push(expectIdent());
      } while (matchSym(','));
    }
    expectSym(')');
    return { params, vararg };
  }

  function parseExprList() {
    const list = [parseExpr(0)];
    while (matchSym(',')) list.push(parseExpr(0));
    return list;
  }

  function parseFuncBody() {
    const { params, vararg } = parseParams();
    const body = parseBlock();
    expectKw('end');
    return { type: 'func', params, vararg, body };
  }

  function parseStmt() {
    const tok = peek();
    if (matchKw('local')) {
      if (matchKw('function')) {
        const name = expectIdent();
        const fn = parseFuncBody();
        return { type: 'local_func', name, fn };
      }
      const names = [expectIdent()];
      while (matchSym(',')) names.push(expectIdent());
      const exprs = matchSym('=') ? parseExprList() : [];
      return { type: 'local', names, exprs };
    }

    if (matchKw('function')) {
      const base = expectIdent();
      const fields = [];
      while (matchSym('.')) fields.push(expectIdent());
      let method = null;
      if (matchSym(':')) method = expectIdent();
      const fn = parseFuncBody();
      if (method) fn.params.unshift('self');
      return { type: 'func_def', base, fields, method, fn };
    }

    if (matchKw('if')) {
      const branches = [];
      const cond = parseExpr(0);
      expectKw('then');
      branches.push({ cond, body: parseBlock() });
      while (matchKw('elseif')) {
        const c = parseExpr(0);
        expectKw('then');
        branches.push({ cond: c, body: parseBlock() });
      }
      const elseBody = matchKw('else') ? parseBlock() : null;
      expectKw('end');
      return { type: 'if', branches, elseBody };
    }

    if (matchKw('while')) {
      const cond = parseExpr(0);
      expectKw('do');
      const body = parseBlock();
      expectKw('end');
      return { type: 'while', cond, body };
    }

    if (matchKw('repeat')) {
      const body = parseBlock();
      expectKw('until');
      const cond = parseExpr(0);
      return { type: 'repeat', body, cond };
    }

    if (matchKw('for')) {
      const first = expectIdent();
      if (matchSym('=')) {
        const start = parseExpr(0);
        expectSym(',');
        const stop = parseExpr(0);
        const step = matchSym(',') ? parseExpr(0) : { type: 'num', value: 1 };
        expectKw('do');
        const body = parseBlock();
        expectKw('end');
        return { type: 'for_num', name: first, start, stop, step, body };
      }
      const names = [first];
      while (matchSym(',')) names.push(expectIdent());
      expectKw('in');
      const iters = parseExprList();
      expectKw('do');
      const body = parseBlock();
      expectKw('end');
      return { type: 'for_in', names, iters, body };
    }

    if (matchKw('do')) {
      const body = parseBlock();
      expectKw('end');
      return { type: 'do', body };
    }

    if (matchKw('return')) {
      const exprs = (peek().type === 'eof' || isSym(';') || (peek().type === 'kw' && blockStops.has(peek().value)))
        ? []
        : parseExprList();
      return { type: 'return', exprs };
    }

    if (matchKw('break')) return { type: 'break' };

    const firstExpr = parsePrefixExpr();
    if (isSym(',') || isSym('=')) {
      const targets = [firstExpr];
      while (matchSym(',')) targets.push(parsePrefixExpr());
      expectSym('=');
      const exprs = parseExprList();
      return { type: 'assign', targets, exprs };
    }

    if (firstExpr.type !== 'call' && firstExpr.type !== 'method_call') {
      throw new Error(`Line ${tok.line}: syntax error in statement`);
    }
    return { type: 'expr_stmt', expr: firstExpr };
  }

  function parseTable() {
    expectSym('{');
    const fields = [];
    while (!isSym('}')) {
      if (matchSym('[')) {
        const key = parseExpr(0);
        expectSym(']');
        expectSym('=');
        const val = parseExpr(0);
        fields.push({ kind: 'index', key, val });
      } else if (peek().type === 'ident' && peek(1).type === 'sym' && peek(1).value === '=') {
        const key = next().value;
        next();
        const val = parseExpr(0);
        fields.push({ kind: 'name', key, val });
      } else {
        fields.push({ kind: 'array', val: parseExpr(0) });
      }
      if (!matchSym(',') && !matchSym(';')) break;
    }
    expectSym('}');
    return { type: 'table', fields };
  }

  function parseCallArgs() {
    if (matchSym('(')) {
      const args = isSym(')') ? [] : parseExprList();
      expectSym(')');
      return args;
    }
    if (peek().type === 'string') return [{ type: 'str', value: next().value }];
    if (isSym('{')) return [parseTable()];
    throw new Error(`Line ${peek().line}: expected function arguments`);
  }

  function parsePrefixExpr() {
    let expr;
    if (matchSym('(')) {
      expr = parseExpr(0);
      expectSym(')');
    } else if (peek().type === 'ident') {
      expr = { type: 'var', name: next().value };
    } else {
      throw new Error(`Line ${peek().line}: unexpected '${peek().value || 'EOF'}'`);
    }

    while (true) {
      if (matchSym('.')) {
        expr = { type: 'index', obj: expr, key: { type: 'str', value: expectIdent() } };
      } else if (matchSym('[')) {
        const key = parseExpr(0);
        expectSym(']');
        expr = { type: 'index', obj: expr, key };
      } else if (matchSym(':')) {
        const method = expectIdent();
        const args = parseCallArgs();
        expr = { type: 'method_call', obj: expr, method, args };
      } else if (isSym('(') || isSym('{') || peek().type === 'string') {
        const args = parseCallArgs();
        expr = { type: 'call', fn: expr, args };
      } else {
        break;
      }
    }
    return expr;
  }

  function parsePrimary() {
    const tok = peek();
    if (tok.type === 'number') { next(); return { type: 'num', value: tok.value }; }
    if (tok.type === 'string') { next(); return { type: 'str', value: tok.value }; }
    if (matchKw('nil')) return { type: 'nil' };
    if (matchKw('true')) return { type: 'bool', value: true };
    if (matchKw('false')) return { type: 'bool', value: false };
    if (matchSym('...')) return { type: 'vararg' };
    if (matchKw('function')) return parseFuncBody();
    if (isSym('{')) return parseTable();
    return parsePrefixExpr();
  }

  const binPrec = {
    'or': [1, false],
    'and': [2, false],
    '<': [3, false], '>': [3, false], '<=': [3, false], '>=': [3, false], '~=': [3, false], '==': [3, false],
    '..': [4, true],
    '+': [5, false], '-': [5, false],
    '*': [6, false], '/': [6, false], '%': [6, false],
    '^': [8, true]
  };

  function parseExpr(minPrec) {
    let left;
    const tok = peek();
    if ((tok.type === 'kw' && tok.value === 'not') || (tok.type === 'sym' && (tok.value === '-' || tok.value === '#'))) {
      next();
      left = { type: 'unary', op: tok.value, expr: parseExpr(7) };
    } else {
      left = parsePrimary();
    }

    while (true) {
      const opTok = peek();
      const op = (opTok.type === 'kw' || opTok.type === 'sym') ? opTok.value : null;
      const info = op && binPrec[op];
      if (!info || info[0] < minPrec) break;
      next();
      const nextMin = info[1] ? info[0] : info[0] + 1;
      const right = parseExpr(nextMin);
      left = { type: 'bin', op, left, right };
    }
    return left;
  }

  const ast = parseBlock();
  if (peek().type !== 'eof') {
    throw new Error(`Line ${peek().line}: unexpected token '${peek().value}'`);
  }
  return ast;
}

function luaFormatString(fmt, args) {
  let idx = 0;
  return String(fmt).replace(/%([+-]?\d*(?:\.\d+)?)([sdfq%])/g, (m, spec, kind) => {
    if (kind === '%') return '%';
    const val = args[idx++];
    if (kind === 's') return luaToString(val);
    if (kind === 'q') return JSON.stringify(luaToString(val));
    const num = luaToNumber(val);
    if (num === null) return '0';
    if (kind === 'd') return String(Math.trunc(num));
    if (kind === 'f') {
      const decMatch = spec.match(/\.(\d+)/);
      const dec = decMatch ? Number(decMatch[1]) : 6;
      return num.toFixed(dec);
    }
    return m;
  });
}

class LuaVM {
  constructor(onPrint, maxSteps = 50000) {
    this.onPrint = onPrint || (() => {});
    this.maxSteps = maxSteps;
    this.steps = 0;
    this.globals = new Map();
    this.initStdLib();
  }

  step() {
    if (++this.steps > this.maxSteps) {
      throw new Error('Execution step limit exceeded (infinite loop guard)');
    }
  }

  resetSteps() {
    this.steps = 0;
  }

  setGlobal(name, value) {
    this.globals.set(name, jsToLua(value));
  }

  getGlobal(name) {
    return this.globals.has(name) ? this.globals.get(name) : null;
  }

  initStdLib() {
    this.globals.set('print', (...args) => {
      this.onPrint(args.map(luaToString).join(' '));
      return null;
    });
    this.globals.set('type', (v) => luaType(v));
    this.globals.set('tostring', (v) => luaToString(v));
    this.globals.set('tonumber', (v) => luaToNumber(v));
    this.globals.set('error', (msg) => { throw new Error(luaToString(msg)); });
    this.globals.set('select', (idx, ...rest) => {
      if (idx === '#') return rest.length;
      const n = luaToNumber(idx);
      if (n === null || n < 1) return null;
      return new LuaMultiReturn(rest.slice(n - 1));
    });
    this.globals.set('pairs', (tbl) => {
      if (!(tbl instanceof LuaTable)) return new LuaMultiReturn([() => null, null, null]);
      const keys = Array.from(tbl.map.keys());
      let idx = 0;
      const iter = () => {
        if (idx >= keys.length) return null;
        const k = keys[idx++];
        return new LuaMultiReturn([k, tbl.get(k)]);
      };
      return new LuaMultiReturn([iter, tbl, null]);
    });
    this.globals.set('ipairs', (tbl) => {
      const iter = (t, i) => {
        const nextI = (i || 0) + 1;
        if (!(t instanceof LuaTable) || !t.map.has(nextI)) return null;
        return new LuaMultiReturn([nextI, t.get(nextI)]);
      };
      return new LuaMultiReturn([iter, tbl, 0]);
    });
    this.globals.set('pcall', (fn, ...args) => {
      if (typeof fn !== 'function') return new LuaMultiReturn([false, 'attempt to call a non-function']);
      try {
        const res = fn(...args);
        if (res instanceof LuaMultiReturn) return new LuaMultiReturn([true, ...res.values]);
        return new LuaMultiReturn([true, res]);
      } catch (e) {
        return new LuaMultiReturn([false, e.message]);
      }
    });

    const mathTbl = new LuaTable();
    mathTbl.set('pi', Math.PI);
    mathTbl.set('huge', Infinity);
    mathTbl.set('abs', Math.abs);
    mathTbl.set('floor', Math.floor);
    mathTbl.set('ceil', Math.ceil);
    mathTbl.set('round', Math.round);
    mathTbl.set('sqrt', Math.sqrt);
    mathTbl.set('sin', Math.sin);
    mathTbl.set('cos', Math.cos);
    mathTbl.set('tan', Math.tan);
    mathTbl.set('atan2', Math.atan2);
    mathTbl.set('min', Math.min);
    mathTbl.set('max', Math.max);
    mathTbl.set('random', (a, b) => {
      if (a === undefined || a === null) return Math.random();
      if (b === undefined || b === null) return Math.floor(Math.random() * a) + 1;
      return Math.floor(Math.random() * (b - a + 1)) + a;
    });
    this.globals.set('math', mathTbl);

    const strTbl = new LuaTable();
    strTbl.set('upper', (s) => luaToString(s).toUpperCase());
    strTbl.set('lower', (s) => luaToString(s).toLowerCase());
    strTbl.set('len', (s) => luaToString(s).length);
    strTbl.set('sub', (s, i, j) => {
      const str = luaToString(s);
      const len = str.length;
      let a = luaToNumber(i) || 1;
      let b = j === undefined || j === null ? len : (luaToNumber(j) || len);
      if (a < 0) a = len + a + 1;
      if (b < 0) b = len + b + 1;
      return str.slice(Math.max(0, a - 1), Math.max(0, b));
    });
    strTbl.set('rep', (s, n) => luaToString(s).repeat(Math.max(0, Math.floor(luaToNumber(n) || 0))));
    strTbl.set('find', (s, sub) => {
      const idx = luaToString(s).indexOf(luaToString(sub));
      if (idx === -1) return null;
      return new LuaMultiReturn([idx + 1, idx + luaToString(sub).length]);
    });
    strTbl.set('format', (fmt, ...args) => luaFormatString(fmt, args));
    this.globals.set('string', strTbl);

    const tblLib = new LuaTable();
    tblLib.set('insert', (t, a, b) => {
      if (!(t instanceof LuaTable)) return null;
      if (b === undefined) {
        t.set(t.length() + 1, a);
      } else {
        const pos = Math.max(1, Math.floor(luaToNumber(a) || 1));
        const len = t.length();
        for (let i = len; i >= pos; i--) t.set(i + 1, t.get(i));
        t.set(pos, b);
      }
      return null;
    });
    tblLib.set('remove', (t, posArg) => {
      if (!(t instanceof LuaTable)) return null;
      const len = t.length();
      if (len === 0) return null;
      const pos = posArg === undefined || posArg === null ? len : Math.floor(luaToNumber(posArg) || len);
      const removed = t.get(pos);
      for (let i = pos; i < len; i++) t.set(i, t.get(i + 1));
      t.set(len, null);
      return removed;
    });
    tblLib.set('concat', (t, sep = '') => {
      if (!(t instanceof LuaTable)) return '';
      const out = [];
      const len = t.length();
      for (let i = 1; i <= len; i++) out.push(luaToString(t.get(i)));
      return out.join(luaToString(sep));
    });
    this.globals.set('table', tblLib);
  }

  run(source) {
    this.resetSteps();
    const ast = luaParse(luaTokenize(source));
    const res = this.execBlock(ast, null, []);
    if (res instanceof LuaReturnSignal) return res.values;
    return [];
  }

  callFn(fn, ...args) {
    if (typeof fn !== 'function') return null;
    this.resetSteps();
    const res = fn(...args.map(jsToLua));
    return res instanceof LuaMultiReturn ? res.values[0] : res;
  }

  lookupVar(env, name) {
    let cur = env;
    while (cur) {
      if (cur.vars.has(name)) return cur.vars.get(name);
      cur = cur.parent;
    }
    return this.globals.has(name) ? this.globals.get(name) : null;
  }

  assignVar(env, name, val) {
    let cur = env;
    while (cur) {
      if (cur.vars.has(name)) {
        cur.vars.set(name, val);
        return;
      }
      cur = cur.parent;
    }
    if (val === null || val === undefined) this.globals.delete(name);
    else this.globals.set(name, val);
  }

  evalExprList(exprs, env, varargs) {
    const out = [];
    for (let i = 0; i < exprs.length; i++) {
      const val = this.evalExpr(exprs[i], env, varargs);
      if (i === exprs.length - 1 && val instanceof LuaMultiReturn) {
        out.push(...val.values);
      } else if (val instanceof LuaMultiReturn) {
        out.push(val.values[0] !== undefined ? val.values[0] : null);
      } else {
        out.push(val);
      }
    }
    return out;
  }

  evalSingle(expr, env, varargs) {
    const v = this.evalExpr(expr, env, varargs);
    if (v instanceof LuaMultiReturn) return v.values[0] !== undefined ? v.values[0] : null;
    return v;
  }

  makeFunc(node, env) {
    const vm = this;
    return (...args) => {
      const localEnv = { vars: new Map(), parent: env };
      for (let i = 0; i < node.params.length; i++) {
        localEnv.vars.set(node.params[i], args[i] !== undefined ? args[i] : null);
      }
      const restArgs = node.vararg ? args.slice(node.params.length) : [];
      const res = vm.execBlock(node.body, localEnv, restArgs);
      if (res instanceof LuaReturnSignal) {
        if (res.values.length === 0) return null;
        if (res.values.length === 1) return res.values[0];
        return new LuaMultiReturn(res.values);
      }
      return null;
    };
  }

  execBlock(block, parentEnv, varargs) {
    const env = { vars: new Map(), parent: parentEnv };
    for (const stmt of block.stmts) {
      this.step();
      const res = this.execStmt(stmt, env, varargs);
      if (res instanceof LuaReturnSignal || res instanceof LuaBreakSignal) return res;
    }
    return null;
  }

  assignTarget(target, val, env, varargs) {
    if (target.type === 'var') {
      this.assignVar(env, target.name, val);
    } else if (target.type === 'index') {
      const obj = this.evalSingle(target.obj, env, varargs);
      const key = this.evalSingle(target.key, env, varargs);
      if (!(obj instanceof LuaTable)) throw new Error('attempt to index a non-table value');
      obj.set(key, val);
    } else {
      throw new Error('invalid assignment target');
    }
  }

  execStmt(stmt, env, varargs) {
    if (stmt.type === 'local') {
      const vals = this.evalExprList(stmt.exprs, env, varargs);
      for (let i = 0; i < stmt.names.length; i++) {
        env.vars.set(stmt.names[i], vals[i] !== undefined ? vals[i] : null);
      }
      return null;
    }
    if (stmt.type === 'local_func') {
      env.vars.set(stmt.name, null);
      env.vars.set(stmt.name, this.makeFunc(stmt.fn, env));
      return null;
    }
    if (stmt.type === 'func_def') {
      const fn = this.makeFunc(stmt.fn, env);
      if (stmt.fields.length === 0 && !stmt.method) {
        this.assignVar(env, stmt.base, fn);
      } else {
        let obj = this.lookupVar(env, stmt.base);
        for (let i = 0; i < stmt.fields.length - (stmt.method ? 0 : 1); i++) {
          if (!(obj instanceof LuaTable)) throw new Error('attempt to index a non-table value');
          obj = obj.get(stmt.fields[i]);
        }
        const key = stmt.method || stmt.fields[stmt.fields.length - 1];
        if (!(obj instanceof LuaTable)) throw new Error('attempt to index a non-table value');
        obj.set(key, fn);
      }
      return null;
    }
    if (stmt.type === 'assign') {
      const vals = this.evalExprList(stmt.exprs, env, varargs);
      for (let i = 0; i < stmt.targets.length; i++) {
        this.assignTarget(stmt.targets[i], vals[i] !== undefined ? vals[i] : null, env, varargs);
      }
      return null;
    }
    if (stmt.type === 'expr_stmt') {
      this.evalExpr(stmt.expr, env, varargs);
      return null;
    }
    if (stmt.type === 'do') {
      return this.execBlock(stmt.body, env, varargs);
    }
    if (stmt.type === 'if') {
      for (const b of stmt.branches) {
        if (luaIsTruthy(this.evalSingle(b.cond, env, varargs))) {
          return this.execBlock(b.body, env, varargs);
        }
      }
      if (stmt.elseBody) return this.execBlock(stmt.elseBody, env, varargs);
      return null;
    }
    if (stmt.type === 'while') {
      while (luaIsTruthy(this.evalSingle(stmt.cond, env, varargs))) {
        this.step();
        const res = this.execBlock(stmt.body, env, varargs);
        if (res instanceof LuaBreakSignal) break;
        if (res instanceof LuaReturnSignal) return res;
      }
      return null;
    }
    if (stmt.type === 'repeat') {
      while (true) {
        this.step();
        const res = this.execBlock(stmt.body, env, varargs);
        if (res instanceof LuaBreakSignal) break;
        if (res instanceof LuaReturnSignal) return res;
        if (luaIsTruthy(this.evalSingle(stmt.cond, env, varargs))) break;
      }
      return null;
    }
    if (stmt.type === 'for_num') {
      const start = luaToNumber(this.evalSingle(stmt.start, env, varargs));
      const stop = luaToNumber(this.evalSingle(stmt.stop, env, varargs));
      const step = luaToNumber(this.evalSingle(stmt.step, env, varargs));
      if (start === null || stop === null || step === null || step === 0) {
        throw new Error('invalid numeric for bounds');
      }
      for (let v = start; step > 0 ? v <= stop : v >= stop; v += step) {
        this.step();
        const loopEnv = { vars: new Map([[stmt.name, v]]), parent: env };
        const res = this.execBlock(stmt.body, loopEnv, varargs);
        if (res instanceof LuaBreakSignal) break;
        if (res instanceof LuaReturnSignal) return res;
      }
      return null;
    }
    if (stmt.type === 'for_in') {
      const vals = this.evalExprList(stmt.iters, env, varargs);
      const iterFn = vals[0];
      const state = vals[1] !== undefined ? vals[1] : null;
      let ctrl = vals[2] !== undefined ? vals[2] : null;
      if (typeof iterFn !== 'function') throw new Error('attempt to iterate over a non-function');
      while (true) {
        this.step();
        const raw = iterFn(state, ctrl);
        const stepVals = raw instanceof LuaMultiReturn ? raw.values : [raw];
        if (stepVals[0] === null || stepVals[0] === undefined) break;
        ctrl = stepVals[0];
        const loopEnv = { vars: new Map(), parent: env };
        for (let i = 0; i < stmt.names.length; i++) {
          loopEnv.vars.set(stmt.names[i], stepVals[i] !== undefined ? stepVals[i] : null);
        }
        const res = this.execBlock(stmt.body, loopEnv, varargs);
        if (res instanceof LuaBreakSignal) break;
        if (res instanceof LuaReturnSignal) return res;
      }
      return null;
    }
    if (stmt.type === 'return') {
      return new LuaReturnSignal(this.evalExprList(stmt.exprs, env, varargs));
    }
    if (stmt.type === 'break') {
      return new LuaBreakSignal();
    }
    return null;
  }

  evalExpr(node, env, varargs) {
    this.step();
    if (node.type === 'num' || node.type === 'str' || node.type === 'bool') return node.value;
    if (node.type === 'nil') return null;
    if (node.type === 'vararg') return new LuaMultiReturn(varargs.slice());
    if (node.type === 'var') return this.lookupVar(env, node.name);
    if (node.type === 'func') return this.makeFunc(node, env);

    if (node.type === 'table') {
      const tbl = new LuaTable();
      let arrIdx = 1;
      for (const f of node.fields) {
        if (f.kind === 'array') tbl.set(arrIdx++, this.evalSingle(f.val, env, varargs));
        else if (f.kind === 'name') tbl.set(f.key, this.evalSingle(f.val, env, varargs));
        else if (f.kind === 'index') tbl.set(this.evalSingle(f.key, env, varargs), this.evalSingle(f.val, env, varargs));
      }
      return tbl;
    }

    if (node.type === 'index') {
      const obj = this.evalSingle(node.obj, env, varargs);
      const key = this.evalSingle(node.key, env, varargs);
      if (obj instanceof LuaTable) return obj.get(key);
      if (typeof obj === 'string' && key === 'upper') return this.globals.get('string').get('upper');
      throw new Error('attempt to index a ' + luaType(obj) + ' value');
    }

    if (node.type === 'call') {
      const fn = this.evalSingle(node.fn, env, varargs);
      if (typeof fn !== 'function') throw new Error('attempt to call a ' + luaType(fn) + ' value');
      const args = this.evalExprList(node.args, env, varargs);
      const res = fn(...args);
      return res === undefined ? null : res;
    }

    if (node.type === 'method_call') {
      const obj = this.evalSingle(node.obj, env, varargs);
      if (!(obj instanceof LuaTable)) throw new Error('attempt to index a ' + luaType(obj) + ' value');
      const fn = obj.get(node.method);
      if (typeof fn !== 'function') throw new Error(`method '${node.method}' is not a function`);
      const args = this.evalExprList(node.args, env, varargs);
      const res = fn(obj, ...args);
      return res === undefined ? null : res;
    }

    if (node.type === 'unary') {
      const v = this.evalSingle(node.expr, env, varargs);
      if (node.op === 'not') return !luaIsTruthy(v);
      if (node.op === '-') {
        const n = luaToNumber(v);
        if (n === null) throw new Error('attempt to perform arithmetic on a ' + luaType(v));
        return -n;
      }
      if (node.op === '#') {
        if (typeof v === 'string') return v.length;
        if (v instanceof LuaTable) return v.length();
        throw new Error('attempt to get length of a ' + luaType(v));
      }
    }

    if (node.type === 'bin') {
      if (node.op === 'and') {
        const l = this.evalSingle(node.left, env, varargs);
        return luaIsTruthy(l) ? this.evalSingle(node.right, env, varargs) : l;
      }
      if (node.op === 'or') {
        const l = this.evalSingle(node.left, env, varargs);
        return luaIsTruthy(l) ? l : this.evalSingle(node.right, env, varargs);
      }
      const l = this.evalSingle(node.left, env, varargs);
      const r = this.evalSingle(node.right, env, varargs);
      if (node.op === '==') return l === r;
      if (node.op === '~=') return l !== r;
      if (node.op === '..') return luaToString(l) + luaToString(r);
      if (['<', '>', '<=', '>='].includes(node.op)) {
        if (typeof l === 'string' && typeof r === 'string') {
          if (node.op === '<') return l < r;
          if (node.op === '>') return l > r;
          if (node.op === '<=') return l <= r;
          return l >= r;
        }
        const a = luaToNumber(l), b = luaToNumber(r);
        if (a === null || b === null) throw new Error('attempt to compare incompatible values');
        if (node.op === '<') return a < b;
        if (node.op === '>') return a > b;
        if (node.op === '<=') return a <= b;
        return a >= b;
      }
      const a = luaToNumber(l), b = luaToNumber(r);
      if (a === null || b === null) throw new Error('attempt to perform arithmetic on incompatible values');
      if (node.op === '+') return a + b;
      if (node.op === '-') return a - b;
      if (node.op === '*') return a * b;
      if (node.op === '/') return a / b;
      if (node.op === '%') return a % b;
      if (node.op === '^') return Math.pow(a, b);
    }
    return null;
  }
}
