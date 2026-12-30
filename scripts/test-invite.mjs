// The cold-email link is the product's front door; a parser bug there is a
// prospect landing on the wrong list. These run in prebuild.
//
// The regression that earned this file: `clean()` was written with a character
// RANGE that silently stripped every digit, so ?zips= arrived empty and the
// contractor saw the whole city instead of his three ZIPs.
import assert from 'node:assert/strict';
import { readInvite, TRADE_ALIASES } from '../src/invite.js';
import { ENABLED_REGISTERS, REGISTERS, isOn, tradeOn } from '../lib/trade-filters.mjs';

const i = readInvite('?trade=restoration&zips=11201,11205,11217&for=Tribute%20Restoration&ref=tribute');
assert.equal(i.trade, 'restoration');
assert.deepEqual(i.zips, ['11201', '11205', '11217'], 'ZIP digits must survive sanitising');
assert.equal(i.for, 'Tribute Restoration');
assert.equal(i.ref, 'tribute');

// Aliases a salesperson would actually type, and the register each implies,
// with every register switched on.
const shipped = [...ENABLED_REGISTERS];
const switchOn = (regs) => ENABLED_REGISTERS.splice(0, ENABLED_REGISTERS.length, ...regs);
switchOn(REGISTERS);
assert.equal(readInvite('?trade=facade-engineer').trade, 'qewi');
assert.equal(readInvite('?trade=plumber').reg, 'gas');
assert.equal(readInvite('?trade=elevator').reg, 'elevators');
assert.equal(readInvite('?trade=retrofit').reg, 'carbon');
assert.equal(readInvite('?reg=carbon').reg, 'carbon');
assert.equal(readInvite('?reg=nonsense').reg, null);
assert.equal(readInvite('?trade=nonsense').trade, null);

// With the switch as it ships: a link to a trade or a register that is off
// opens the front page and keeps the rest of the invitation.
switchOn(shipped);
for (const [alias, id] of Object.entries(TRADE_ALIASES)) {
  const got = readInvite(`?trade=${alias}&zips=11201&for=Acme&ref=acme`);
  assert.equal(got.trade, tradeOn(id) ? id : null, `?trade=${alias}`);
  assert.ok(!got.reg || isOn(got.reg), `?trade=${alias} opens a register that is off`);
  assert.deepEqual([got.zips, got.for, got.ref], [['11201'], 'Acme', 'acme'], `?trade=${alias} loses the invitation`);
}
for (const reg of REGISTERS) assert.equal(readInvite(`?reg=${reg}`).reg, isOn(reg) ? reg : null, `?reg=${reg}`);

// A bare URL behaves exactly as before.
assert.deepEqual(readInvite(''), { trade: null, rawTrade: null, zips: [], reg: null, for: null, ref: null });

// Nothing from the query may reach the page as markup.
assert.ok(!readInvite('?for=%3Cimg%20src%3Dx%3E').for.includes('<'));
assert.equal(readInvite('?ref=Tribute%20Co!').ref, 'tributeco');

// Every alias points at a profile the app actually has.
const PROFILE_IDS = new Set([
  'qewi', 'restoration', 'equipment', 'elevator', 'plumber', 'retrofit', 'insurance', 'lender',
  'propmgmt', 'legal', 'cre', 'staffing', 'pos', 'fnb', 'marketing', 'signage',
]);
for (const [alias, id] of Object.entries(TRADE_ALIASES))
  assert.ok(PROFILE_IDS.has(id), `alias ${alias} → unknown profile ${id}`);

console.log('test-invite: deep links parse correctly');
