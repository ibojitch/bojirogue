"use strict";

// Asset keys are stable game-facing IDs. Emoji remain only as text labels and alt text.
const SPRITE_ASSETS = {
  player:"assets/noto-emoji/png/128/emoji_u1f9d4.png", wall:"assets/noto-emoji/png/128/emoji_u1f9f1.png", ladder:"assets/noto-emoji/png/128/emoji_u1fa9c.png", orb:"assets/noto-emoji/png/128/emoji_u1f7e3.png", starBeam:"assets/noto-emoji/png/128/emoji_u2728.png",
  dog:"assets/noto-emoji/png/128/emoji_u1f415.png", wolf:"assets/noto-emoji/png/128/emoji_u1f43a.png", lion:"assets/noto-emoji/png/128/emoji_u1f981.png", dragon:"assets/noto-emoji/png/128/emoji_u1f409.png", ghost:"assets/noto-emoji/png/128/emoji_u1f47b.png", zombie:"assets/noto-emoji/png/128/emoji_u1f9df.png", skull:"assets/noto-emoji/png/128/emoji_u2620_fe0f.png", invader:"assets/noto-emoji/png/128/emoji_u1f47e.png", spider:"assets/noto-emoji/png/128/emoji_u1f577_fe0f.png", bat:"assets/noto-emoji/png/128/emoji_u1f987.png", snake:"assets/noto-emoji/png/128/emoji_u1f40d.png", dino:"assets/noto-emoji/png/128/emoji_u1f996.png", chick:"assets/noto-emoji/png/128/emoji_u1f425.png", mimic:"assets/noto-emoji/png/128/emoji_u1f381.png", rain:"assets/noto-emoji/png/128/emoji_u1f327_fe0f.png", wizard:"assets/noto-emoji/png/128/emoji_u1f9d9_200d_2642_fe0f.png", bossAsahiyama:"assets/noto-emoji/png/128/emoji_u1f5fb.png", bossAsahiyamaRage:"assets/noto-emoji/png/128/emoji_u1f30b.png",
  rice:"assets/noto-emoji/png/128/emoji_u1f359.png", oden:"assets/noto-emoji/png/128/emoji_u1f362.png", cake:"assets/noto-emoji/png/128/emoji_u1f370.png", meat:"assets/noto-emoji/png/128/emoji_u1f969.png", sushi:"assets/noto-emoji/png/128/emoji_u1f363.png", feast:"assets/noto-emoji/png/128/emoji_u1f356.png", potion:"assets/noto-emoji/png/128/emoji_u1f9ea.png", pill:"assets/noto-emoji/png/128/emoji_u1f48a.png", map:"assets/noto-emoji/png/128/emoji_u1f441.png", shield:"assets/noto-emoji/png/128/emoji_u1f6e1_fe0f.png", axe:"assets/noto-emoji/png/128/emoji_u1fa93.png", diamond:"assets/noto-emoji/png/128/emoji_u1f48e.png", dagger:"assets/noto-emoji/png/128/emoji_u1f5e1_fe0f.png", bow:"assets/noto-emoji/png/128/emoji_u1f3f9.png", wand:"assets/noto-emoji/png/128/emoji_u1fa84.png", fire:"assets/noto-emoji/png/128/emoji_u1f525.png", star:"assets/noto-emoji/png/128/emoji_u1f31f.png", sun:"assets/noto-emoji/png/128/emoji_u1f324_fe0f.png", poop:"assets/noto-emoji/png/128/emoji_u1f4a9.png", bean:"assets/noto-emoji/png/128/emoji_u1fad8.png", scroll:"assets/noto-emoji/png/128/emoji_u1f4dc.png", asahiyama:"assets/noto-emoji/png/128/emoji_u1f5fb.png"
};
const PLAYER_SPRITE_ASSETS = {
  up:["assets/player/back-0.png", "assets/player/back-1.png"],
  down:["assets/player/front-0.png", "assets/player/front-1.png"],
  right:["assets/player/right-0.png", "assets/player/right-1.png"],
  left:["assets/player/right-0.png", "assets/player/right-1.png"]
};

// The game supplies player animation state; this file does not change game state.
function createBojiSpriteRenderer({ glyphs, getPlayer, escapeHtml, atlas = null, onAtlasReady }) {
  const terrain = Object.create(null);
  let ladder = "";
  if (atlas?.image && atlas.cells) {
    const { image, width, height, cells } = atlas;
    const sheet = new Image();
    sheet.onload = () => {
      if (sheet.naturalWidth !== width || sheet.naturalHeight !== height) return;
      const tile = (id, classes, label) => {
        const cell = cells[id];
        if (!cell) return "";
        const { x, y, width: w, height: h } = cell;
        if (![x, y, w, h].every(Number.isSafeInteger) || x < 0 || y < 0 || w < 1 || h < 1 || x + w > width || y + h > height) return "";
        const access = label ? `role="img" aria-label="${escapeHtml(label)}"` : 'aria-hidden="true"';
        return `<svg class="${classes}" ${access} viewBox="${x} ${y} ${w} ${h}" preserveAspectRatio="${label ? "xMidYMid meet" : "none"}" overflow="hidden"><image href="${escapeHtml(image)}" width="${width}" height="${height}"/></svg>`;
      };
      terrain.floor = tile("floor", "terrain-atlas", "");
      terrain.wall = tile("wall", "terrain-atlas", "");
      ladder = tile("ladder", "sprite-img", glyphs.ladder);
      onAtlasReady?.();
    };
    sheet.src = image;
  }
  function spriteIdFor(subject){
    if(typeof subject === "string") return subject;
    return subject?.spriteId || subject?.key || "";
  }
  function spriteGlyph(subject){
    const spriteId = spriteIdFor(subject);
    return glyphs[spriteId] || (typeof subject === "string" ? subject : "");
  }
  function spriteAsset(subject){ return SPRITE_ASSETS[spriteIdFor(subject)] || ""; }
  function playerSpriteMarkup(className){
    const player = getPlayer();
    const facing = player?.facing || {x:0,y:-1};
    const direction = facing.y < 0 ? "up" : (facing.y > 0 ? "down" : (facing.x < 0 ? "left" : "right"));
    const frame = player?.animationFrame === 1 ? 1 : 0;
    const src = PLAYER_SPRITE_ASSETS[direction][frame];
    const flipClass = direction === "left" ? " player-sprite-flip" : "";
    return `<img class="${className} player-sprite${flipClass}" src="${src}" alt="${escapeHtml(spriteGlyph("player"))}" draggable="false">`;
  }
  function spriteMarkup(subject, className = "sprite-img"){
    if(spriteIdFor(subject) === "player") return playerSpriteMarkup(className);
    if(spriteIdFor(subject) === "ladder" && ladder) return ladder.replace('class="sprite-img"', `class="${className}"`);
    const src = spriteAsset(subject);
    const alt = spriteGlyph(subject);
    if(!src) return escapeHtml(alt);
    return `<img class="${className}" src="${src}" alt="${escapeHtml(alt)}" draggable="false">`;
  }
  function cellSpriteMarkup(subject){
    if(subject?.item && subject?.enemy){
      return `<span class="cell-stack">${spriteMarkup(subject.item, "sprite-img cell-stack-item")}${spriteMarkup(subject.enemy, "sprite-img cell-stack-enemy")}</span>`;
    }
    return spriteMarkup(subject);
  }
  function setSpriteContent(el, subject){ el.innerHTML = spriteMarkup(subject); }
  function createProjectile(spriteId, extraClass = ""){
    const el = document.createElement("div");
    el.className = `projectile ${extraClass}`.trim();
    if(spriteId) setSpriteContent(el, spriteId);
    return el;
  }
  return { spriteGlyph, spriteMarkup, cellSpriteMarkup, createProjectile, terrainMarkup: id => terrain[id] || "" };
}
