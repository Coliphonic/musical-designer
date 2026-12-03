'use strict';
// Song sketches: Before / After / "- beat" lines inside a song card
// (classifyLyricLine, serializeRows, sketchPageTokens).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./load-app');

const app = loadApp();
const types = (text, song = true) => Array.from(app.parseLyricLines(text, song)).map((t) => t.type + ':' + t.text);

const SKETCH = [
  'Before: Wanting more feels selfish.',
  'After: She says she is leaving.',
  '- She laughs off the question.',
  '- The schedule in her boot.',
  '',
  'MOM (spoken)',
  'Were you going to tell me?',
  '- She tries Mom’s reasons on herself.',
].join('\n');

test('sketch lines parse in a song, and a beat ends the speech before it', () => {
  assert.deepEqual(types(SKETCH), [
    'sk-before:Wanting more feels selfish.',
    'sk-after:She says she is leaving.',
    'sk-beat:She laughs off the question.',
    'sk-beat:The schedule in her boot.',
    'blank:',
    'cue:MOM',
    'dialogue:Were you going to tell me?',
    'sk-beat:She tries Mom’s reasons on herself.',
  ]);
});

test('scenes and lyrics that only look similar are left alone', () => {
  assert.deepEqual(types('- not a beat in a scene', false), ['action:- not a beat in a scene']);
  assert.deepEqual(types('Before the dawn we rise'), ['sung:Before the dawn we rise']);
  assert.deepEqual(types('-dash with no space'), ['sung:-dash with no space']);
});

test('a sketch round-trips through the line model exactly', () => {
  const lines = app.seamlessToLines(SKETCH, true);
  assert.equal(app.linesToSeamless(lines, true), SKETCH);
});

test('an unanswered prompt saves as nothing', () => {
  const rows = [
    { type: 'sk-before', text: '' }, { type: 'sk-after', text: 'Free.' }, { type: 'sk-beat', text: '' }, { type: 'sk-beat', text: 'Runs.' },
  ];
  assert.equal(app.linesToSeamless(rows, true), 'After: Free.\n- Runs.');
});

test('running time: the card first, then the corpus median for its function', () => {
  assert.equal(app.skMinutes({ fn: 'iwant', min: 2.75 }), 2.75);
  assert.equal(app.skMinutes({ fn: 'iwant' }), 3.5);
  assert.equal(app.skMinutes({ fn: 'reprise', min: 0 }), 1.5);
  assert.equal(app.fmtMinSec(3.617), '3:37');
  assert.equal(app.fmtMinSec(3.617, true), '3:30');
  assert.equal(app.parseMinutes('3:30'), 3.5);
  assert.equal(app.parseMinutes('2.25'), 2.25);
  assert.equal(app.parseMinutes('soon'), null);
});

test('print tokens: one box per run of sketch lines, the scene between them as script', () => {
  const c = { type: 'song', fn: 'iwant', min: 3.5, voicing: 'June', lyrics: SKETCH };
  const toks = Array.from(app.sketchPageTokens(app.cardBodyTokens(c), c));
  const shape = toks.map((t) => t.type === 'sk' ? 'sk-' + t.part : t.type);
  assert.deepEqual(shape, ['sk-turn', 'sk-beat', 'sk-beat', 'sk-foot', 'cue', 'dialogue', 'sk-beat', 'sk-foot']);
  assert.equal(toks[0].text, 'From: Wanting more feels selfish.  To: She says she is leaving.');
  assert.ok(toks[0].top && toks[3].bot && toks[6].top && toks[7].bot);
  assert.equal(toks[3].left, 'Song sketch · I Want · June');
  assert.equal(toks[3].right, 'about 2:15 of song');
  assert.equal(toks[7].left, 'Song sketch, continued');
});

test('Fountain export keeps a sketch as notes', () => {
  const out = [];
  app.emitCardBodyFountain({ type: 'song', lyrics: 'Before: Lost.\n- Finds the map.' }, out);
  assert.deepEqual(out, ['[[Before: Lost.]]', '[[- Finds the map.]]']);
});
