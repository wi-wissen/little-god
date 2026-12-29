// Small type check for the GLSL of our own shaders (float, vec, mat; no structs, no loops): finds unknown names, mixed types and wrong
// arguments without a graphics card. Give it the source of one stage; #include lines are skipped, their names come through `known`.

const FLOATS = ['float', 'vec2', 'vec3', 'vec4'], SIZE = { float: 1, int: 1, bool: 1, vec2: 2, vec3: 3, vec4: 4 };
const SAME = 'sin cos tan asin acos exp log sqrt abs sign floor ceil fract normalize dFdx dFdy fwidth radians'.split(' ');
const PAIR = { mod: 2, min: 2, max: 2, pow: 2, step: 2, clamp: 3, mix: 3, smoothstep: 3, atan: 2, reflect: 2 };
/** Names of three and of the chunks we include */
const KNOWN = {
  projectionMatrix: 'mat4', modelViewMatrix: 'mat4', viewMatrix: 'mat4', cameraPosition: 'vec3', gl_Position: 'vec4', gl_FragColor: 'vec4', gl_InstanceID: 'int', gl_FrontFacing: 'bool', PI: 'float', position: 'vec3',
};
const FUNCTIONS = { pow2: [['float'], 'float'] };

const tokens = (src) => src.replace(/\/\/.*|\/\*[\s\S]*?\*\/|^\s*#.*$/gm, '').match(/\d+\.\d*(?:e[-+]?\d+)?|\d*\.\d+|\d+e[-+]?\d+|\d+|[A-Za-z_]\w*|\+=|-=|\*=|\/=|==|!=|<=|>=|&&|\|\||[-+*/<>=!?:;,.(){}[\]]/g) ?? [];

/** @returns {number} statements checked; throws with the place of the first error */
export function checkGlsl(src, known = {}) {
  const t = tokens(src), fns = { ...FUNCTIONS }, scopes = [{ ...KNOWN, ...known }];
  let i = 0, count = 0, want = 'void';
  const fail = (m) => { throw new Error(`${m} at: ${t.slice(Math.max(0, i - 14), i).join(' ')} » ${t.slice(i, i + 8).join(' ')}`); };
  const eat = (x) => { if (t[i] !== x) fail(`expected ${x}`); i++; };
  const isType = (x) => x in SIZE || /^(mat[234]|sampler2D|void)$/.test(x);
  const name = (x) => { for (let s = scopes.length; s--;) if (Object.hasOwn(scopes[s], x)) return scopes[s][x]; return fail(`unknown name ${x}`); };
  const declare = (n, type) => { if (Object.hasOwn(scopes.at(-1), n)) fail(`declared twice: ${n}`); scopes.at(-1)[n] = type; };
  const args = () => { const a = []; eat('('); while (t[i] !== ')') { a.push(ternary()); if (t[i] === ',') i++; } i++; return a; };

  function call(f) {
    const a = args(), all = a.join(', ');
    if (f in SIZE || f.startsWith('mat')) { const need = f.startsWith('mat') ? f[3] ** 2 : SIZE[f], got = a.reduce((s, x) => s + (SIZE[x] ?? 99), 0); if (!(a.length === 1 && got === 1) && !(need === 1 && a.length === 1) && got !== need) fail(`${f}(${all})`); return f; }
    if (fns[f]) { if (fns[f][0].join() !== a.join()) fail(`${f}(${all})`); return fns[f][1]; }
    if (f === 'texture2D') { if (a.join() !== 'sampler2D,vec2') fail(`${f}(${all})`); return 'vec4'; }
    if (f === 'length' || f === 'dot' || f === 'distance') { if (a.length !== (f === 'length' ? 1 : 2) || a.some((x) => x !== a[0] || !FLOATS.includes(x))) fail(`${f}(${all})`); return 'float'; }
    if (f === 'cross') { if (a.join() !== 'vec3,vec3') fail(`cross(${all})`); return 'vec3'; }
    if (SAME.includes(f)) { if (a.length !== 1 || !FLOATS.includes(a[0])) fail(`${f}(${all})`); return a[0]; }
    if (!(f in PAIR)) fail(`unknown function ${f}`);
    const big = f === 'step' || f === 'smoothstep' ? a.at(-1) : a[0];
    // Scalars may stand only in certain places: step(float, v), smoothstep(float, float, v), mod/min/max/clamp(v, float…), mix(v, v, float)
    const free = { step: [0], smoothstep: [0, 1], mod: [1], min: [1], max: [1], clamp: [1, 2], mix: [2] }[f] ?? [];
    if (a.length !== PAIR[f] || !FLOATS.includes(big) || a.some((x, k) => x !== big && !(x === 'float' && free.includes(k)))) fail(`${f}(${all})`);
    return big;
  }
  function primary() {
    const x = t[i++];
    let type;
    if (x === '(') { type = ternary(); eat(')'); } else if (/^\d+$/.test(x)) type = 'int'; else if (/^[\d.]/.test(x)) type = 'float'; else if (t[i] === '(') type = call(x); else type = name(x);
    for (;;) {
      if (t[i] === '.') { const s = t[++i]; if (!/^([xyzw]{1,4}|[rgba]{1,4})$/.test(s) || !type.startsWith('vec') || [...s].some((c) => 'xyzwrgba'.indexOf(c) % 4 >= SIZE[type])) fail(`.${s} of ${type}`); i++; type = s.length === 1 ? 'float' : `vec${s.length}`; } else if (t[i] === '[') {
        i++; if (ternary() !== 'int') fail('index'); eat(']');
        if (type.endsWith('[]')) type = type.slice(0, -2); else if (type.startsWith('mat')) type = `vec${type[3]}`; else if (type.startsWith('vec')) type = 'float'; else fail(`index of ${type}`);
      } else return type;
    }
  }
  function unary() { if (t[i] === '-' || t[i] === '+') { i++; return unary(); } if (t[i] === '!') { i++; if (unary() !== 'bool') fail('!'); return 'bool'; } return primary(); }
  function join(a, op, b) {
    if (op === '*' && a.startsWith('mat')) { if (b === a || b === `vec${a[3]}`) return b; fail(`${a} * ${b}`); }
    if (a === b && !a.startsWith('sampler') && a !== 'bool') return a;
    if (a === 'float' && FLOATS.includes(b)) return b;
    if (b === 'float' && FLOATS.includes(a)) return a;
    return fail(`${a} ${op} ${b}`);
  }
  const level = (ops, next, fn) => () => { let a = next(); while (ops.includes(t[i])) { const op = t[i++]; a = fn(a, op, next()); } return a; };
  const sum = level(['+', '-'], level(['*', '/'], unary, join), join);
  const compare = level(['<', '>', '<=', '>=', '==', '!='], sum, (a, op, b) => (a === b && SIZE[a] === 1 ? 'bool' : fail(`${a} ${op} ${b}`)));
  const logic = level(['&&', '||'], compare, (a, op, b) => (a === 'bool' && b === 'bool' ? 'bool' : fail(`${a} ${op} ${b}`)));
  function ternary() { const a = logic(); if (t[i] !== '?') return a; i++; if (a !== 'bool') fail('condition'); const b = ternary(); eat(':'); if (ternary() !== b) fail('two types behind ?'); return b; }

  function block() { eat('{'); scopes.push({}); while (t[i] !== '}') statement(); i++; scopes.pop(); }
  function variables() {
    const type = t[i++];
    do {
      const n = t[i++];
      let full = type;
      if (t[i] === '[') { i++; if (ternary() !== 'int') fail('size'); eat(']'); full += '[]'; }
      // The value does not know the name yet
      if (t[i] === '=') { i++; const got = ternary(); if (got !== full) fail(`${full} ${n} = ${got}`); }
      declare(n, full);
    } while (t[i] === ',' && ++i);
    eat(';');
  }
  function statement() {
    count++;
    if (t[i] === '{') block();
    else if (t[i] === 'if') { i++; eat('('); if (ternary() !== 'bool') fail('if'); eat(')'); statement(); if (t[i] === 'else') { i++; statement(); } } else if (t[i] === 'return') { i++; const got = t[i] === ';' ? 'void' : ternary(); if (got !== want) fail(`return ${got}`); eat(';'); } else if (t[i] === 'discard') { i++; eat(';'); } else if (isType(t[i]) && t[i + 1] !== '(') variables();
    else { const a = primary(), op = t[i++]; if (op === '=') { const b = ternary(); if (a !== b) fail(`${a} = ${b}`); } else if (/^[-+*/]=$/.test(op)) { if (join(a, op[0], ternary()) !== a) fail(op); } else fail('statement'); eat(';'); }
  }
  while (i < t.length) {
    if (['attribute', 'uniform', 'varying'].includes(t[i])) { i++; variables(); continue; }
    if (t[i] === 'const') i++;
    if (!isType(t[i])) fail('top level');
    if (t[i + 2] !== '(') { variables(); continue; }
    const type = t[i], f = t[i + 1], params = [];
    i += 3; scopes.push({});
    while (t[i] !== ')') { if (t[i] === 'const') i++; if (t[i] === 'in') i++; params.push(t[i]); declare(t[i + 1], t[i]); i += 2; if (t[i] === ',') i++; }
    i++; want = type; fns[f] = [params, type]; block(); scopes.pop();
  }
  return count;
}
