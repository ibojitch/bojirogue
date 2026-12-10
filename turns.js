"use strict";

function calcBojiDamage(atk, def, randInt) {
  return Math.max(1, atk - Math.floor(def * 0.6) + randInt(-1, 1));
}

// Classic script so opening index.html still needs no server or build.
function createBojiTurnRunner({
  state, triggerBossRageEvent, enemyTurn, updateHungerWarning,
  applyPlayerDamage, addLog, endAsGameOver, render,
  random = () => Math.random()
}) {
  function hungerTurn(){
    const extra = random() < Math.min(0.2, Math.max(0,state.floor-5)*0.02) ? 1 : 0;
    let consume = 1 + extra;
    if(state.player.poison) consume *= 2;
    state.player.hunger = Math.max(0, state.player.hunger - consume);
    updateHungerWarning();
    state.starving = state.player.hunger === 0;
    if(state.starving){
      applyPlayerDamage(1); addLog("大ピンチ！ 空腹ダメージ1");
      if(state.player.hp<=0) endAsGameOver({cause:"hunger"});
    }
  }

  function iboTurn(){
    if(state.iboCooldown>0) state.iboCooldown -= 1;
    if(state.player.hunger<=0||state.player.ibo>=state.player.iboMax||state.iboCooldown!==0) return;
    if(random()<1/state.player.iboChanceDenom){ state.player.ibo += 1; state.iboCooldown = 10; addLog("【イボがはえた！】"); }
  }

  async function endTurn(){
    if(state.gameOver || state.gameClear) return;
    state.turns+=1;
    state.inputLocked=true;
    if(state.bossRagePending) await triggerBossRageEvent();
    if(state.gameOver || state.gameClear) return render();
    state.inputLocked=true;
    await enemyTurn();
    if(state.gameOver || state.gameClear){ state.inputLocked=false; return render(); }
    hungerTurn();
    if(state.gameOver || state.gameClear){ state.inputLocked=false; return render(); }
    iboTurn();
    state.inputLocked=false;
    render();
  }

  return endTurn;
}
