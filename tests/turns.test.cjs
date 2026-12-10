const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const { calcBojiDamage, createBojiTurnRunner } = vm.runInNewContext(
  readFileSync(join(__dirname, "../turns.js"), "utf8") +
  "\n({ calcBojiDamage, createBojiTurnRunner });"
);

function fixture({ rolls = [], enemyEndsGame = false } = {}) {
  const state = { floor: 1, turns: 0, iboCooldown: 0,
    player: { hunger: 10, hp: 3, ibo: 0, iboMax: 2, iboChanceDenom: 2 } };
  const events = [];
  const endTurn = createBojiTurnRunner({
    state,
    random: () => {
      assert.ok(rolls.length, "unexpected random draw");
      return rolls.shift();
    },
    triggerBossRageEvent: async () => { events.push("rage"); state.inputLocked = false; },
    enemyTurn: async () => {
      assert.equal(state.inputLocked, true);
      events.push("enemy");
      state.gameOver = enemyEndsGame;
    },
    updateHungerWarning: () => events.push("hunger"),
    applyPlayerDamage: (damage) => { state.player.hp -= damage; },
    addLog: (message) => events.push(message),
    endAsGameOver: ({ cause }) => { state.gameOver = true; events.push(cause); },
    render: () => events.push("render")
  });
  return { state, events, endTurn };
}

test("damage keeps defense rounding, minimum and one random draw", () => {
  let draws = 0;
  assert.equal(calcBojiDamage(8, 3, (min, max) => {
    draws++;
    assert.deepEqual([min, max], [-1, 1]);
    return 1;
  }), 8);
  assert.equal(draws, 1);
  assert.equal(calcBojiDamage(1, 99, () => -1), 1);
});

test("boss, enemy, hunger, growth, render run in the original order", async () => {
  const { state, events, endTurn } = fixture({ rolls: [0.9, 0] });
  state.bossRagePending = true;
  await endTurn();
  assert.deepEqual(events, ["rage", "enemy", "hunger", "【イボがはえた！】", "render"]);
  assert.equal(state.turns, 1);
  assert.equal(state.player.hunger, 9);
  assert.equal(state.player.ibo, 1);
  assert.equal(state.iboCooldown, 10);
  assert.equal(state.inputLocked, false);
});

test("enemy death short-circuits hunger and growth", async () => {
  const { state, events, endTurn } = fixture({ enemyEndsGame: true });
  await endTurn();
  assert.deepEqual(events, ["enemy", "render"]);
  assert.equal(state.player.hunger, 10);
  assert.equal(state.inputLocked, false);
});

test("poison and deep-floor hunger compound; starvation ends the turn", async () => {
  const { state, events, endTurn } = fixture({ rolls: [0.1] });
  state.floor = 20;
  state.player.hunger = 4;
  state.player.hp = 1;
  state.player.poison = true;
  await endTurn();
  assert.deepEqual(events, ["enemy", "hunger", "大ピンチ！ 空腹ダメージ1", "hunger", "render"]);
  assert.equal(state.gameOver, true);
  assert.equal(state.player.hunger, 0);
  assert.equal(state.player.hp, 0);
  assert.equal(state.starving, true);
  assert.equal(state.inputLocked, false);
});
