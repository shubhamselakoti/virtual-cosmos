import { useEffect, useRef, useCallback } from "react";
import * as PIXI from "pixi.js";
import { useCosmosStore } from "../../store/cosmosStore";
import { useAuthStore } from "../../store/authStore";
import { useThemeStore } from "../../store/themeStore";
import { useMovement } from "../../hooks/useMovement";

const WORLD_W = 3200;
const WORLD_H = 3200;

function lerp(a, b, t) { return a + (b - a) * t; }
function seededRng(seed) {
  let s = (seed | 0) || 1;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}
function hashStr(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h) ^ str.charCodeAt(i);
  return Math.abs(h);
}
function pick(arr, seed) { return arr[Math.abs(seed) % arr.length]; }

// ─── PALETTES ───────────────────────────────────────────────────
const SKIN  = [0xffcba4, 0xf1a679, 0xd4845a, 0xb05c2f, 0x7d3f1e, 0xffe0c0];
const HAIR  = [0x1a0a00, 0x3b1f0a, 0x7a4a1e, 0xd4a040, 0xf0d060, 0xdd3333, 0x882299, 0x1166cc, 0x229988, 0xaaaaaa];
const SUITS = [
  [0x2979ff,0x1a4fbf],[0xf44336,0xb71c1c],[0x4caf50,0x1b5e20],
  [0x9c27b0,0x4a148c],[0xff9800,0xe65100],[0x00bcd4,0x006064],
  [0xe91e63,0x880e4f],[0x009688,0x004d40],[0x607d8b,0x263238],
  [0xffeb3b,0xf57f17],[0x8bc34a,0x33691e],[0xff5722,0xbf360c],
];

// ════════════════════════════════════════════════════════════════
//  CHARACTER
// ════════════════════════════════════════════════════════════════
function createCharacter(userId, isMe) {
  const seed = hashStr(userId || "x");
  const c = new PIXI.Container();
  c.sortableChildren = true;
  const g = new PIXI.Graphics();
  g.zIndex = 1; c.addChild(g);
  c._g   = g;
  c._sk  = pick(SKIN,  seed);
  c._hr  = pick(HAIR,  seed >> 4);
  const suit = pick(SUITS, seed >> 8);
  c._sL  = suit[0]; c._sD = suit[1];
  c._ec  = isMe ? 0xffd700 : pick([0x64b5f6,0x81c784,0xffb74d,0xf06292,0x4dd0e1], seed >> 2);
  c._isMe= isMe;
  c._ph  = Math.random() * Math.PI * 2;
  c._hs  = Math.abs(seed >> 12) % 5;
  drawChar(c, 0);
  return c;
}

function drawChar(c, ph) {
  const g = c._g; g.clear();
  const {_sk:sk,_hr:hr,_sL:sL,_sD:sD,_ec:ec,_isMe:isMe,_hs:hs} = c;
  const bob = Math.sin(ph) * 2.8, legA = Math.sin(ph) * 9, armA = Math.sin(ph+Math.PI) * 9;

  // Shadow
  g.beginFill(0x000000,0.15); g.drawEllipse(0,34,20,6); g.endFill();

  // Legs
  g.beginFill(sD);
  g.moveTo(-3,16+bob); g.lineTo(-9+legA*0.5,34+bob); g.lineTo(-5+legA*0.5,34+bob); g.lineTo(2,16+bob); g.endFill();
  g.beginFill(sD);
  g.moveTo(3,16+bob); g.lineTo(9-legA*0.5,34+bob); g.lineTo(5-legA*0.5,34+bob); g.lineTo(-2,16+bob); g.endFill();
  g.beginFill(0x1a1a2e);
  g.drawRoundedRect(-10+legA*0.5,33+bob,11,5,2); g.drawRoundedRect(4-legA*0.5,33+bob,11,5,2); g.endFill();
  g.beginFill(0xffffff,0.15);
  g.drawRoundedRect(-9+legA*0.5,33+bob,5,2,1); g.drawRoundedRect(5-legA*0.5,33+bob,5,2,1); g.endFill();

  // Torso
  const ty=-2+bob;
  g.beginFill(sL); g.moveTo(-14,ty); g.lineTo(14,ty); g.lineTo(12,ty+20); g.lineTo(-12,ty+20); g.endFill();
  g.beginFill(sD,0.4); g.moveTo(14,ty); g.lineTo(18,ty+5); g.lineTo(16,ty+23); g.lineTo(12,ty+20); g.endFill();
  g.beginFill(sD,0.8); g.moveTo(-5,ty); g.lineTo(0,ty+8); g.lineTo(5,ty); g.endFill();
  g.beginFill(0xfafafa); g.drawRoundedRect(-3.5,ty-1,7,6,2); g.endFill();
  g.beginFill(0xffffff,0.7); g.drawRect(7,ty+6,5,4); g.endFill();
  g.beginFill(0x333333); g.drawRect(-12,ty+18,24,3); g.endFill();
  g.beginFill(0xccaa44); g.drawRect(-4,ty+17,8,5); g.endFill();

  // Arms
  const ay=ty+1;
  g.beginFill(sL);
  g.moveTo(-14,ay); g.lineTo(-17,ay+10); g.lineTo(-20-armA*0.25,ay+20); g.lineTo(-16-armA*0.25,ay+20); g.lineTo(-12,ay+10); g.lineTo(-11,ay); g.endFill();
  g.beginFill(sk); g.drawEllipse(-18-armA*0.25,ay+23,4.5,3.5); g.endFill();
  g.beginFill(sL);
  g.moveTo(14,ay); g.lineTo(17,ay+10); g.lineTo(20+armA*0.25,ay+20); g.lineTo(16+armA*0.25,ay+20); g.lineTo(12,ay+10); g.lineTo(11,ay); g.endFill();
  g.beginFill(sk); g.drawEllipse(18+armA*0.25,ay+23,4.5,3.5); g.endFill();

  // Neck
  g.beginFill(sk); g.drawRoundedRect(-4,ty-6,8,8,2); g.endFill();

  // Head
  const hy=ty-27;
  g.beginFill(sk); g.moveTo(-12,hy+10); g.lineTo(-11,hy+24); g.lineTo(0,hy+28); g.lineTo(11,hy+24); g.lineTo(12,hy+10); g.endFill();
  g.beginFill(sk); g.drawEllipse(0,hy+12,13,16); g.endFill();
  g.beginFill(0xff9999,0.2); g.drawCircle(-7,hy+18,5); g.drawCircle(7,hy+18,5); g.endFill();
  g.beginFill(sk); g.drawEllipse(-14,hy+12,3,4); g.drawEllipse(14,hy+12,3,4); g.endFill();
  g.beginFill(0x000000,0.07); g.drawEllipse(8,hy+12,5,13); g.endFill();

  // Eyes
  const ey=hy+12;
  g.lineStyle(1.8,hr,0.85); g.moveTo(-9,ey-7); g.lineTo(-3,ey-8); g.moveTo(3,ey-8); g.lineTo(9,ey-7); g.lineStyle(0);
  g.beginFill(0xffffff); g.drawEllipse(-6,ey,4.5,3.8); g.drawEllipse(6,ey,4.5,3.8); g.endFill();
  g.beginFill(ec); g.drawCircle(-6,ey,2.8); g.drawCircle(6,ey,2.8); g.endFill();
  g.beginFill(0x0a0a0a); g.drawCircle(-6,ey,1.4); g.drawCircle(6,ey,1.4); g.endFill();
  g.beginFill(0xffffff); g.drawCircle(-5,ey-1,0.7); g.drawCircle(7,ey-1,0.7); g.endFill();

  // Mouth
  g.lineStyle(1,sk===0xffcba4?0xd4a090:0x7a4030,0.4);
  g.moveTo(0,ey+3); g.lineTo(-2,ey+7); g.lineTo(2,ey+7); g.lineStyle(0);
  g.lineStyle(1.5,0x7a3020,0.8); g.arc(0,ey+10,5,0.15,Math.PI-0.15); g.lineStyle(0);
  g.beginFill(0xfafafa,0.6); g.drawRoundedRect(-3,ey+10,6,3,1); g.endFill();

  // Hair
  g.beginFill(hr);
  if (hs===0) {
    g.drawEllipse(0,hy+2,14,10); g.drawRect(-14,hy+2,28,10); g.drawRoundedRect(-13,hy-4,26,8,4);
  } else if (hs===1) {
    for (let i=-3;i<=3;i++){g.moveTo(i*4-2,hy+4);g.lineTo(i*4,hy-14-Math.abs(i)*2);g.lineTo(i*4+2,hy+4);}
    g.drawEllipse(0,hy+3,14,8);
  } else if (hs===2) {
    g.drawEllipse(0,hy+2,14,10); g.drawRect(-14,hy+2,28,8);
    g.drawRoundedRect(-16,hy+4,6,30,3); g.drawRoundedRect(10,hy+4,6,26,3);
  } else if (hs===3) {
    for (let i=-3;i<=3;i++){g.drawCircle(i*6,hy-2,6);g.drawCircle(i*6,hy-7,5);}
    g.drawRect(-14,hy+3,28,8);
  } else {
    g.drawEllipse(0,hy+2,14,9); g.drawRect(-14,hy+2,28,7);
    for(let i=-1;i<=1;i++){g.drawRoundedRect(i*3-2,hy-18,4,22,2);}
  }
  g.endFill();

  // Crown
  if (isMe) {
    const cy=hy-16;
    g.beginFill(0xffd700);
    g.moveTo(-10,cy+4); g.lineTo(-10,cy-6); g.lineTo(-5,cy-1); g.lineTo(0,cy-10);
    g.lineTo(5,cy-1); g.lineTo(10,cy-6); g.lineTo(10,cy+4); g.closePath(); g.endFill();
    g.lineStyle(0.8,0xaa8800,0.7); g.drawRect(-10,cy-6,20,10); g.lineStyle(0);
    g.beginFill(0xff3333); g.drawCircle(-6,cy-3,2); g.endFill();
    g.beginFill(0x3366ff); g.drawCircle(0,cy-6,2); g.endFill();
    g.beginFill(0x44dd44); g.drawCircle(6,cy-3,2); g.endFill();
    g.lineStyle(1.5,0xffd700,0.3); g.drawCircle(0,cy-4,18); g.lineStyle(0);
  }
}

function createCharacterContainer(userData, isMe) {
  const wrap = new PIXI.Container();
  wrap.sortableChildren = true;

  const glow = new PIXI.Graphics();
  glow.beginFill(isMe?0x4488ff:0xaa44ff,0.18); glow.drawEllipse(0,28,42,13); glow.endFill();
  glow.alpha=0; glow.zIndex=0;
  wrap.addChild(glow); wrap.glowCircle=glow;

  const ch = createCharacter(userData.userId||userData.socketId||userData.username||"x", isMe);
  ch.zIndex=1; wrap.addChild(ch); wrap._char=ch;

  const nameStr = (isMe?"★ ":"")+(userData.username||"User");
  const nameText = new PIXI.Text(nameStr,{
    fontSize:12, fontFamily:"Exo 2, sans-serif", fontWeight:"700",
    fill: isMe?0xffd700:0xffffff,
    dropShadow:true, dropShadowBlur:4, dropShadowColor:0x000000, dropShadowDistance:1,
  });
  nameText.anchor.set(0.5);
  const pad=10, tagH=20, tagW=nameText.width+pad*2, tagY=-100;
  const tag = new PIXI.Graphics();
  tag.beginFill(isMe?0x1a2050:0x0d1020,0.82);
  tag.drawRoundedRect(-tagW/2,tagY-tagH/2,tagW,tagH,tagH/2); tag.endFill();
  tag.lineStyle(1.2,isMe?0xffd700:0x4466aa,0.7);
  tag.drawRoundedRect(-tagW/2,tagY-tagH/2,tagW,tagH,tagH/2); tag.lineStyle(0);
  tag.zIndex=3; nameText.y=tagY; nameText.zIndex=4;
  wrap.addChild(tag); wrap.addChild(nameText);
  return wrap;
}

// ════════════════════════════════════════════════════════════════
//  LIGHT WORLD — Lush Town Square
// ════════════════════════════════════════════════════════════════
function buildLightWorld() {
  const root = new PIXI.Container();
  root.sortableChildren = true;
  const g = new PIXI.Graphics();

  // Sky void
  g.beginFill(0x87ceeb); g.drawRect(-3000,-3000,WORLD_W+6000,WORLD_H+6000); g.endFill();

  // Grass base
  g.beginFill(0x5aaa46); g.drawRect(0,0,WORLD_W,WORLD_H); g.endFill();

  // Vignette (darker edges)
  for(let i=0;i<5;i++){
    g.beginFill(0x3d8030,0.07*(5-i));
    g.drawRect(i*30,i*30,WORLD_W-i*60,WORLD_H-i*60); g.endFill();
  }

  // Grass patches
  const gr=seededRng(101);
  for(let i=0;i<120;i++){
    const gx=gr()*WORLD_W, gy=gr()*WORLD_H;
    g.beginFill(gr()>0.5?0x4e9a3a:0x6dbf52,0.4);
    g.drawEllipse(gx,gy,40+gr()*90,20+gr()*45); g.endFill();
  }

  // Cobblestone plaza (center)
  const pX=WORLD_W/2-350, pY=WORLD_H/2-350, pW=700, pH=700;
  g.beginFill(0xc8b89a); g.drawRoundedRect(pX,pY,pW,pH,30); g.endFill();
  const cr=seededRng(77);
  for(let row=0;row<pH/20;row++){
    const off=row%2===0?0:14;
    for(let col=0;col<pW/28+1;col++){
      const bx=pX+col*28+off, by=pY+row*20;
      if(bx>pX+2&&bx<pX+pW-20&&by>pY+2&&by<pY+pH-16){
        const shade=0xb0a080+Math.floor(cr()*0x181818);
        g.beginFill(shade); g.drawRoundedRect(bx+1,by+1,26,18,3); g.endFill();
        g.beginFill(0xffffff,0.1); g.drawRect(bx+1,by+1,26,4); g.endFill();
      }
    }
  }
  g.lineStyle(4,0xa09070,0.8); g.drawRoundedRect(pX,pY,pW,pH,30); g.lineStyle(0);
  g.lineStyle(2,0xe0d0b0,0.4); g.drawRoundedRect(pX+6,pY+6,pW-12,pH-12,26); g.lineStyle(0);

  // Paved cross paths
  g.beginFill(0xd4b87a); g.drawRect(0,WORLD_H/2-55,WORLD_W,110); g.endFill();
  g.beginFill(0xd4b87a); g.drawRect(WORLD_W/2-55,0,110,WORLD_H); g.endFill();
  g.lineStyle(2.5,0xb8983a,0.5);
  g.moveTo(0,WORLD_H/2-55); g.lineTo(WORLD_W,WORLD_H/2-55);
  g.moveTo(0,WORLD_H/2+55); g.lineTo(WORLD_W,WORLD_H/2+55);
  g.moveTo(WORLD_W/2-55,0); g.lineTo(WORLD_W/2-55,WORLD_H);
  g.moveTo(WORLD_W/2+55,0); g.lineTo(WORLD_W/2+55,WORLD_H);
  g.lineStyle(0);

  // Ponds
  const ponds=[[520,520,120,75],[WORLD_W-640,520,110,70],[520,WORLD_H-595,110,70],[WORLD_W-640,WORLD_H-595,120,75]];
  for(const[px,py,pw,ph] of ponds){
    g.beginFill(0x000000,0.08); g.drawEllipse(px+5,py+5,pw,ph); g.endFill();
    g.beginFill(0x3a8fcc); g.drawEllipse(px,py,pw,ph); g.endFill();
    g.beginFill(0x2266aa,0.5); g.drawEllipse(px+5,py+5,pw-15,ph-12); g.endFill();
    g.lineStyle(1.5,0xaaddff,0.5);
    g.drawEllipse(px-15,py-8,pw*0.4,ph*0.2);
    g.drawEllipse(px+20,py+10,pw*0.3,ph*0.15);
    g.lineStyle(0);
    // Lily pads
    const lr=seededRng(px|0);
    for(let l=0;l<6;l++){
      const lx=px+(lr()-0.5)*pw*1.3, ly=py+(lr()-0.5)*ph*1.2;
      g.beginFill(0x3d9e3a,0.9); g.drawCircle(lx,ly,5+lr()*4); g.endFill();
      g.beginFill(0xff6699,0.85); g.drawCircle(lx,ly,2); g.endFill();
    }
  }

  // Flower meadows
  const flowerCols=[0xff6688,0xffcc44,0xff8833,0xcc44ff,0x44aaff,0xff4455,0xffee55,0xffffff];
  for(const[mx,my] of [[300,300],[WORLD_W-500,300],[300,WORLD_H-500],[WORLD_W-500,WORLD_H-500]]){
    const fr=seededRng((mx+my)|0);
    g.beginFill(0x68c050,0.55); g.drawEllipse(mx,my,200,130); g.endFill();
    for(let f=0;f<40;f++){
      const fx=mx+(fr()-0.5)*350, fy=my+(fr()-0.5)*240;
      const fc=pick(flowerCols,Math.floor(fr()*100));
      g.lineStyle(1,0x3a7a2a,0.7); g.moveTo(fx,fy); g.lineTo(fx,fy+9); g.lineStyle(0);
      for(let p=0;p<5;p++){
        const pa=(p/5)*Math.PI*2;
        g.beginFill(fc,0.9); g.drawCircle(fx+Math.cos(pa)*4,fy+Math.sin(pa)*4,3); g.endFill();
      }
      g.beginFill(0xffee88); g.drawCircle(fx,fy,2.5); g.endFill();
    }
  }

  root.addChild(g); g.zIndex=0;

  // Trees
  const tr=seededRng(200);
  const treePts=[];
  for(let i=0;i<40;i++){
    let tx,ty;
    const side=i%4;
    if(side===0){tx=120+tr()*(WORLD_W-240);ty=80+tr()*180;}
    else if(side===1){tx=120+tr()*(WORLD_W-240);ty=WORLD_H-260+tr()*180;}
    else if(side===2){tx=80+tr()*180;ty=180+tr()*(WORLD_H-360);}
    else{tx=WORLD_W-260+tr()*180;ty=180+tr()*(WORLD_H-360);}
    treePts.push([tx,ty,0.8+tr()*0.6]);
  }
  for(let i=0;i<20;i++){
    const tx=500+tr()*(WORLD_W-1000), ty=500+tr()*(WORLD_H-1000);
    if(Math.abs(tx-WORLD_W/2)>300||Math.abs(ty-WORLD_H/2)>300) treePts.push([tx,ty,0.7+tr()*0.5]);
  }
  for(const[tx,ty,sc] of treePts){
    const t=buildTree(sc); t.x=tx; t.y=ty; t.zIndex=Math.floor(ty)+10; root.addChild(t);
  }

  // Buildings
  const buildings=[
    {x:240,y:320,w:170,h:130,roof:0xe74c3c,wall:0xf5e6c8,label:"☕ Café"},
    {x:WORLD_W-410,y:320,w:170,h:130,roof:0x3498db,wall:0xe8f4fd,label:"📚 Library"},
    {x:240,y:WORLD_H-450,w:160,h:120,roof:0x2ecc71,wall:0xeafaf1,label:"🏥 Clinic"},
    {x:WORLD_W-400,y:WORLD_H-450,w:160,h:120,roof:0xf39c12,wall:0xfef9e7,label:"🏪 Market"},
    {x:WORLD_W/2-100,y:220,w:200,h:130,roof:0x9b59b6,wall:0xf5eef8,label:"🎭 Theatre"},
  ];
  for(const b of buildings){
    const bld=buildBuilding(b); bld.x=b.x; bld.y=b.y; bld.zIndex=Math.floor(b.y)+5; root.addChild(bld);
  }

  // Fountain
  const fount=buildFountain();
  fount.x=WORLD_W/2; fount.y=WORLD_H/2; fount.zIndex=Math.floor(WORLD_H/2)+2;
  root.addChild(fount); root._fountain=fount;

  // Lamp posts
  const lampR=seededRng(777);
  for(let lx=280;lx<WORLD_W;lx+=320){
    for(const ly of [WORLD_H/2-95,WORLD_H/2+95]){
      const lamp=buildLampPost(false); lamp.x=lx; lamp.y=ly; lamp.zIndex=Math.floor(ly)+1; root.addChild(lamp);
    }
  }
  for(let ly=280;ly<WORLD_H;ly+=320){
    for(const lx of [WORLD_W/2-95,WORLD_W/2+95]){
      const lamp=buildLampPost(false); lamp.x=lx; lamp.y=ly; lamp.zIndex=Math.floor(ly)+1; root.addChild(lamp);
    }
  }

  // Park benches near ponds
  for(const[px,py] of [[520,480],[WORLD_W-640,480],[520,WORLD_H-560],[WORLD_W-640,WORLD_H-560]]){
    const bench=buildBench(); bench.x=px+140; bench.y=py-30; bench.zIndex=Math.floor(py)+1; root.addChild(bench);
  }

  // BOUNDARY
  const bnd=new PIXI.Graphics();
  const BT=80;
  // Water moat
  bnd.beginFill(0x2a7abc);
  bnd.drawRect(-BT*4,-BT*4,WORLD_W+BT*8,BT*4);
  bnd.drawRect(-BT*4,WORLD_H,WORLD_W+BT*8,BT*4);
  bnd.drawRect(-BT*4,0,BT*4,WORLD_H);
  bnd.drawRect(WORLD_W,0,BT*4,WORLD_H);
  bnd.endFill();
  // Water detail
  const wr=seededRng(999);
  for(let i=0;i<100;i++){
    let wx,wy;
    const side=i%4;
    if(side===0){wx=wr()*WORLD_W;wy=-(BT*1.5+wr()*BT*2.5);}
    else if(side===1){wx=wr()*WORLD_W;wy=WORLD_H+BT+wr()*BT*2.5;}
    else if(side===2){wx=-(BT*1.5+wr()*BT*2.5);wy=wr()*WORLD_H;}
    else{wx=WORLD_W+BT+wr()*BT*2.5;wy=wr()*WORLD_H;}
    bnd.lineStyle(1.5,0xaaddff,0.25+wr()*0.45);
    bnd.drawEllipse(wx,wy,22+wr()*40,8+wr()*14); bnd.lineStyle(0);
  }
  // Stone wall
  const sw=54,sh=26;
  for(let bx=0;bx<WORLD_W;bx+=sw){
    bnd.beginFill(0x9a8a74); bnd.drawRoundedRect(bx+2,4,sw-4,sh-4,3); bnd.endFill();
    bnd.beginFill(0xc0b090,0.6); bnd.drawRect(bx+2,4,sw-4,7); bnd.endFill();
    bnd.beginFill(0x6a5a46,0.3); bnd.drawRect(bx+2,sh-2,sw-4,5); bnd.endFill();
    bnd.beginFill(0x9a8a74); bnd.drawRoundedRect(bx+2,WORLD_H-sh-2,sw-4,sh-4,3); bnd.endFill();
    bnd.beginFill(0xc0b090,0.55); bnd.drawRect(bx+2,WORLD_H-sh-2,sw-4,7); bnd.endFill();
  }
  for(let by=0;by<WORLD_H;by+=sw){
    bnd.beginFill(0x9a8a74); bnd.drawRoundedRect(4,by+2,sh-4,sw-4,3); bnd.endFill();
    bnd.beginFill(0xc0b090,0.5); bnd.drawRect(4,by+2,7,sw-4); bnd.endFill();
    bnd.beginFill(0x9a8a74); bnd.drawRoundedRect(WORLD_W-sh-2,by+2,sh-4,sw-4,3); bnd.endFill();
    bnd.beginFill(0xc0b090,0.5); bnd.drawRect(WORLD_W-sh-2,by+2,7,sw-4); bnd.endFill();
  }
  // Battlements
  for(let bx=20;bx<WORLD_W-20;bx+=80){
    bnd.beginFill(0x8a7a64); bnd.drawRect(bx,-14,36,20); bnd.endFill();
    bnd.beginFill(0xaa9878,0.5); bnd.drawRect(bx,-14,36,7); bnd.endFill();
    bnd.beginFill(0x8a7a64); bnd.drawRect(bx,WORLD_H-4,36,20); bnd.endFill();
  }
  for(let by=20;by<WORLD_H-20;by+=80){
    bnd.beginFill(0x8a7a64); bnd.drawRect(-14,by,20,36); bnd.endFill();
    bnd.beginFill(0x8a7a64); bnd.drawRect(WORLD_W-4,by,20,36); bnd.endFill();
  }
  // Corner towers
  for(const[cx,cy] of [[0,0],[WORLD_W,0],[0,WORLD_H],[WORLD_W,WORLD_H]]){
    const ox=cx===0?0:cx-100, oy=cy===0?0:cy-100;
    bnd.beginFill(0x7a6a54); bnd.drawRoundedRect(ox,oy,100,100,10); bnd.endFill();
    bnd.beginFill(0xa09070); bnd.drawRoundedRect(ox+8,oy+8,84,28,6); bnd.endFill();
    bnd.beginFill(0x2a1a0a); bnd.drawRect(ox+44,oy+30,12,32); bnd.endFill();
    bnd.beginFill(0x5a4a34); bnd.drawRect(ox+48,oy-32,4,36); bnd.endFill();
    bnd.beginFill(0xe74c3c); bnd.moveTo(ox+52,oy-32); bnd.lineTo(ox+78,oy-20); bnd.lineTo(ox+52,oy-10); bnd.endFill();
    // Tower merlons
    for(let m=0;m<3;m++){bnd.beginFill(0x8a7a64);bnd.drawRect(ox+10+m*28,oy-14,18,18);bnd.endFill();}
  }
  // Inner hedge border
  bnd.lineStyle(9,0x2d8020,0.65); bnd.drawRect(sh+5,sh+5,WORLD_W-(sh+5)*2,WORLD_H-(sh+5)*2); bnd.lineStyle(0);
  bnd.zIndex=1; root.addChild(bnd);

  return root;
}

// ════════════════════════════════════════════════════════════════
//  DARK WORLD — Cyber Space Station
// ════════════════════════════════════════════════════════════════
function buildDarkWorld() {
  const root = new PIXI.Container();
  root.sortableChildren = true;
  const g = new PIXI.Graphics();

  // Outer space
  g.beginFill(0x010508); g.drawRect(-4000,-4000,WORLD_W+8000,WORLD_H+8000); g.endFill();

  // Stars
  const sr=seededRng(321);
  for(let i=0;i<500;i++){
    let sx,sy;
    const side=i%4;
    if(side===0){sx=sr()*WORLD_W;sy=-(200+sr()*1800);}
    else if(side===1){sx=sr()*WORLD_W;sy=WORLD_H+200+sr()*1800;}
    else if(side===2){sx=-(200+sr()*1800);sy=sr()*WORLD_H;}
    else{sx=WORLD_W+200+sr()*1800;sy=sr()*WORLD_H;}
    g.beginFill(0xffffff,0.3+sr()*0.7); g.drawCircle(sx,sy,sr()*2+0.3); g.endFill();
  }

  // Station floor
  g.beginFill(0x080f1a); g.drawRect(0,0,WORLD_W,WORLD_H); g.endFill();

  // Hex tile floor
  const hexR=55, hexW=hexR*Math.sqrt(3), hexH=hexR*2;
  for(let row=-1;row<WORLD_H/(hexH*0.75)+2;row++){
    for(let col=-1;col<WORLD_W/hexW+2;col++){
      const hx=col*hexW+(row%2)*hexW/2, hy=row*hexH*0.75;
      const hr2=seededRng((row*99+col)|0);
      const shade=hr2()>0.88?0x182e48:hr2()>0.72?0x0f2035:0x0b1824;
      g.beginFill(shade); drawHex(g,hx,hy,hexR-1.5); g.endFill();
      g.lineStyle(0.6,0x162840,0.9); drawHex(g,hx,hy,hexR-1.5); g.lineStyle(0);
    }
  }

  // Grid overlay
  g.lineStyle(0.4,0x0a2850,0.7);
  for(let x=0;x<=WORLD_W;x+=80){g.moveTo(x,0);g.lineTo(x,WORLD_H);}
  for(let y=0;y<=WORLD_H;y+=80){g.moveTo(0,y);g.lineTo(WORLD_W,y);}
  g.lineStyle(0);

  // Diagonal tech lines
  g.lineStyle(0.8,0x0033aa,0.1);
  for(let d=-WORLD_H;d<WORLD_W;d+=350){g.moveTo(d,0);g.lineTo(d+WORLD_H,WORLD_H);}
  g.lineStyle(0);

  // Glowing lanes
  const laneCols=[0x0088ff,0x00ffaa,0xff0088,0xaa44ff,0xff8800];
  for(let i=0;i<10;i++){
    const ly=(i+1)*(WORLD_H/11);
    const lc=pick(laneCols,i);
    g.lineStyle(1.5,lc,0.1); g.moveTo(0,ly); g.lineTo(WORLD_W,ly); g.lineStyle(0);
  }

  // Zone rings
  const zones=[
    {x:WORLD_W*0.25,y:WORLD_H*0.25,col:0x0088ff,label:"⬡ SECTOR ALPHA"},
    {x:WORLD_W*0.75,y:WORLD_H*0.25,col:0xff0066,label:"⬡ SECTOR BETA"},
    {x:WORLD_W*0.25,y:WORLD_H*0.75,col:0x00ffaa,label:"⬡ SECTOR GAMMA"},
    {x:WORLD_W*0.75,y:WORLD_H*0.75,col:0xaa44ff,label:"⬡ SECTOR DELTA"},
    {x:WORLD_W*0.5, y:WORLD_H*0.5, col:0xffcc00,label:"⬡ CORE NEXUS"},
  ];
  for(const z of zones){
    for(let r=0;r<4;r++){
      g.lineStyle(r===0?2:1,z.col,0.5-r*0.1); g.drawCircle(z.x,z.y,90+r*30); g.lineStyle(0);
    }
    g.beginFill(z.col,0.04); g.drawCircle(z.x,z.y,85); g.endFill();
    const zt=new PIXI.Text(z.label,{
      fontSize:11,fontFamily:"Orbitron, monospace",fontWeight:"700",
      fill:z.col,dropShadow:true,dropShadowBlur:10,dropShadowColor:z.col,dropShadowDistance:0,
    });
    zt.anchor.set(0.5); zt.x=z.x; zt.y=z.y-120; zt.zIndex=2; root.addChild(zt);
  }

  root.addChild(g); g.zIndex=0;

  // Sci-fi props
  const pr=seededRng(555);
  for(let i=0;i<80;i++){
    const px=100+pr()*(WORLD_W-200), py=100+pr()*(WORLD_H-200);
    const prop=buildScifiProp(Math.floor(pr()*7),pr);
    prop.x=px; prop.y=py; prop.zIndex=Math.floor(py)+5; root.addChild(prop);
  }

  // Neon lamp posts
  for(let lx=250;lx<WORLD_W;lx+=320){
    for(const ly of [WORLD_H*0.28,WORLD_H*0.72]){
      const lamp=buildLampPost(true); lamp.x=lx; lamp.y=ly; lamp.zIndex=Math.floor(ly)+1; root.addChild(lamp);
    }
  }
  for(let ly=250;ly<WORLD_H;ly+=320){
    for(const lx of [WORLD_W*0.28,WORLD_W*0.72]){
      const lamp=buildLampPost(true); lamp.x=lx; lamp.y=ly; lamp.zIndex=Math.floor(ly)+1; root.addChild(lamp);
    }
  }

  // BOUNDARY — Hull
  const bnd=new PIXI.Graphics();
  const WT=70;
  bnd.beginFill(0x0d2040);
  bnd.drawRect(-WT,-WT,WORLD_W+WT*2,WT);
  bnd.drawRect(-WT,WORLD_H,WORLD_W+WT*2,WT);
  bnd.drawRect(-WT,0,WT,WORLD_H);
  bnd.drawRect(WORLD_W,0,WT,WORLD_H);
  bnd.endFill();
  // Riveted panels
  for(let bx=0;bx<WORLD_W;bx+=120){
    bnd.beginFill(0x152a48); bnd.drawRect(bx+2,-WT+2,116,WT-4); bnd.endFill();
    bnd.beginFill(0x1a3860,0.6); bnd.drawRect(bx+2,-WT+2,116,12); bnd.endFill();
    bnd.beginFill(0x152a48); bnd.drawRect(bx+2,WORLD_H+2,116,WT-4); bnd.endFill();
    for(let rv=0;rv<4;rv++){
      bnd.beginFill(0x3a5a80); bnd.drawCircle(bx+18+rv*28,-WT/2,4); bnd.endFill();
      bnd.beginFill(0x5a7aa0,0.5); bnd.drawCircle(bx+16+rv*28,-WT/2-2,1.5); bnd.endFill();
      bnd.beginFill(0x3a5a80); bnd.drawCircle(bx+18+rv*28,WORLD_H+WT/2,4); bnd.endFill();
    }
  }
  for(let by=0;by<WORLD_H;by+=120){
    bnd.beginFill(0x152a48); bnd.drawRect(-WT+2,by+2,WT-4,116); bnd.endFill();
    bnd.beginFill(0x152a48); bnd.drawRect(WORLD_W+2,by+2,WT-4,116); bnd.endFill();
    for(let rv=0;rv<4;rv++){
      bnd.beginFill(0x3a5a80); bnd.drawCircle(-WT/2,by+18+rv*28,4); bnd.endFill();
      bnd.beginFill(0x3a5a80); bnd.drawCircle(WORLD_W+WT/2,by+18+rv*28,4); bnd.endFill();
    }
  }
  // Glowing trims
  for(let i=0;i<3;i++){
    const cols=[0x2266cc,0x44aaff,0x88ccff];
    const alphas=[0.95,0.5,0.2];
    const off=i*8;
    bnd.lineStyle(i===0?3:1,cols[i],alphas[i]);
    bnd.drawRect(off,off,WORLD_W-off*2,WORLD_H-off*2); bnd.lineStyle(0);
  }
  // Hazard stripes
  for(let bx=0;bx<WORLD_W;bx+=80){
    bnd.beginFill(0xffaa00,0.15);
    bnd.moveTo(bx,0);bnd.lineTo(bx+44,0);bnd.lineTo(bx+24,22);bnd.lineTo(bx-20,22);bnd.endFill();
    bnd.beginFill(0xffaa00,0.15);
    bnd.moveTo(bx,WORLD_H);bnd.lineTo(bx+44,WORLD_H);bnd.lineTo(bx+24,WORLD_H-22);bnd.lineTo(bx-20,WORLD_H-22);bnd.endFill();
  }
  for(let by=0;by<WORLD_H;by+=80){
    bnd.beginFill(0xffaa00,0.15);
    bnd.moveTo(0,by);bnd.lineTo(0,by+44);bnd.lineTo(22,by+24);bnd.lineTo(22,by-20);bnd.endFill();
    bnd.beginFill(0xffaa00,0.15);
    bnd.moveTo(WORLD_W,by);bnd.lineTo(WORLD_W,by+44);bnd.lineTo(WORLD_W-22,by+24);bnd.lineTo(WORLD_W-22,by-20);bnd.endFill();
  }
  // Corner panels
  for(const[cx,cy] of [[0,0],[WORLD_W,0],[0,WORLD_H],[WORLD_W,WORLD_H]]){
    const ox=cx===0?0:cx-110, oy=cy===0?0:cy-110;
    bnd.beginFill(0x1a3a60); bnd.drawRoundedRect(ox,oy,110,110,8); bnd.endFill();
    bnd.beginFill(0x254a80,0.8); bnd.drawRoundedRect(ox+8,oy+8,94,26,4); bnd.endFill();
    for(let li=0;li<3;li++){
      const lc=[0x00ff88,0x44aaff,0xffcc00][li];
      bnd.beginFill(lc,0.9); bnd.drawCircle(ox+22+li*24,oy+22,6); bnd.endFill();
      bnd.beginFill(0xffffff,0.4); bnd.drawCircle(ox+20+li*24,oy+20,2); bnd.endFill();
    }
    bnd.beginFill(0x0a2040); bnd.drawRect(ox+40,oy+48,30,40); bnd.endFill();
    bnd.beginFill(0x1166aa,0.6); bnd.drawRect(ox+42,oy+50,26,18); bnd.endFill();
  }
  bnd.zIndex=1; root.addChild(bnd);

  return root;
}

// ════════════════════════════════════════════════════════════════
//  PROP BUILDERS
// ════════════════════════════════════════════════════════════════
function drawHex(g,cx,cy,r){
  const pts=[];
  for(let i=0;i<6;i++){const a=(Math.PI/3)*i-Math.PI/6;pts.push(cx+r*Math.cos(a),cy+r*Math.sin(a));}
  g.moveTo(pts[0],pts[1]);
  for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
  g.closePath();
}

function buildTree(scale=1){
  const c=new PIXI.Container(), g=new PIXI.Graphics(), s=scale;
  g.beginFill(0x000000,0.12); g.drawEllipse(0,8*s,28*s,9*s); g.endFill();
  g.beginFill(0x6b4226); g.drawRoundedRect(-6*s,-30*s,12*s,38*s,3); g.endFill();
  g.beginFill(0x4a2d18,0.5); g.drawRect(2*s,-28*s,5*s,34*s); g.endFill();
  const greens=[0x2d6e2d,0x3d8a3d,0x4aa04a,0x5cba5c];
  for(let layer=0;layer<4;layer++){
    const ls=(1-layer*0.22)*s, ly=(-28-layer*18)*s;
    g.beginFill(greens[layer]); g.drawEllipse(0,ly,32*ls,22*ls); g.endFill();
    g.beginFill(0x000000,0.1); g.drawEllipse(8*ls,ly+3,14*ls,12*ls); g.endFill();
    g.beginFill(0xffffff,0.08); g.drawEllipse(-4*ls,ly-5,12*ls,8*ls); g.endFill();
  }
  c.addChild(g); return c;
}

function buildBuilding(b){
  const c=new PIXI.Container(), g=new PIXI.Graphics(), {w,h,roof,wall}=b;
  g.beginFill(0x000000,0.14); g.drawEllipse(w/2,h+10,w*0.5,14); g.endFill();
  g.beginFill(wall); g.drawRect(0,0,w,h); g.endFill();
  g.beginFill(0x000000,0.12); g.drawRect(w,0,18,h+4); g.endFill();
  g.beginFill(roof); g.moveTo(0,0);g.lineTo(w,0);g.lineTo(w+18,-16);g.lineTo(18,-16); g.endFill();
  g.beginFill(0x000000,0.12); g.drawRect(0,0,w,4); g.endFill();
  // Windows
  for(let wr=0;wr<2;wr++)for(let wc=0;wc<3;wc++){
    const wx=16+wc*(w-16)/3, wy=18+wr*(h-28)/2;
    g.beginFill(0x87ceeb,0.85); g.drawRect(wx,wy,28,22); g.endFill();
    g.beginFill(0xffffff,0.3); g.drawRect(wx,wy,28,8); g.endFill();
    g.lineStyle(0.8,0x8888aa,0.4); g.drawRect(wx,wy,28,22); g.lineStyle(0);
    g.beginFill(0xffd700,0.2); g.drawRect(wx,wy,10,22); g.endFill();
  }
  g.beginFill(0x8b4513); g.drawRoundedRect(w/2-14,h-36,28,36,3); g.endFill();
  g.beginFill(0x6b3410,0.5); g.drawRect(w/2,h-36,14,36); g.endFill();
  g.beginFill(0xffd700,0.9); g.drawCircle(w/2+10,h-18,3); g.endFill();
  g.beginFill(0xffffff,0.9); g.drawRoundedRect(w/2-36,h-56,72,16,4); g.endFill();
  const lbl=new PIXI.Text(b.label,{fontSize:9,fontFamily:"Exo 2, sans-serif",fontWeight:"700",fill:0x222222});
  lbl.anchor.set(0.5); lbl.x=w/2; lbl.y=h-48;
  c.addChild(g); c.addChild(lbl); return c;
}

function buildFountain(){
  const c=new PIXI.Container(), g=new PIXI.Graphics();
  g.beginFill(0xb8a888); g.drawEllipse(0,10,90,32); g.endFill();
  g.beginFill(0xd4c8a0,0.5); g.drawEllipse(0,10,80,26); g.endFill();
  g.beginFill(0x3a8fcc,0.85); g.drawEllipse(0,10,74,22); g.endFill();
  g.beginFill(0x88ccff,0.3); g.drawEllipse(-10,6,30,10); g.endFill();
  g.beginFill(0xc8b890); g.drawRect(-8,-42,16,54); g.endFill();
  g.beginFill(0xddd0a8,0.6); g.drawRect(-8,-42,6,52); g.endFill();
  g.beginFill(0xb8a888); g.drawEllipse(0,-44,32,11); g.endFill();
  g.beginFill(0x3a8fcc,0.7); g.drawEllipse(0,-44,24,7); g.endFill();
  for(let j=0;j<8;j++){
    const ja=(j/8)*Math.PI*2;
    const jx=Math.cos(ja)*20, jy=Math.sin(ja)*7;
    g.lineStyle(1.5,0xaaddff,0.7); g.moveTo(0,-44); g.lineTo(jx,jy-60); g.lineStyle(0);
    g.beginFill(0x88ccff,0.75); g.drawCircle(jx,jy-62,3.5); g.endFill();
  }
  g.lineStyle(3,0xa09070,0.7); g.drawEllipse(0,10,90,32); g.lineStyle(0);
  const lbl=new PIXI.Text("🏙 Town Centre",{
    fontSize:11,fontFamily:"Exo 2, sans-serif",fontWeight:"700",
    fill:0x2a5a1a,dropShadow:true,dropShadowBlur:3,dropShadowColor:0xffffff,dropShadowDistance:1,
  });
  lbl.anchor.set(0.5); lbl.y=-80;
  c.addChild(g); c.addChild(lbl); return c;
}

function buildBench(){
  const c=new PIXI.Container(), g=new PIXI.Graphics();
  g.beginFill(0x9b7a3a); g.drawRoundedRect(-24,-14,48,5,2); g.drawRect(-22,-10,44,5); g.endFill();
  g.beginFill(0x7a5a20); g.drawRect(-20,-9,5,16); g.drawRect(15,-9,5,16); g.endFill();
  g.beginFill(0x8b6914,0.7); g.drawRoundedRect(-24,-14,48,5,2); g.endFill();
  c.addChild(g); return c;
}

function buildLampPost(isDark){
  const c=new PIXI.Container(), g=new PIXI.Graphics();
  if(isDark){
    g.beginFill(0x1a2a3a); g.drawRect(-4,-58,8,63); g.endFill();
    g.beginFill(0x254060,0.5); g.drawRect(-2,-56,3,60); g.endFill();
    g.lineStyle(1.5,0x0088ff,0.85); g.moveTo(0,-50); g.lineTo(20,-64); g.lineStyle(0);
    g.beginFill(0x00aaff,0.95); g.drawEllipse(20,-64,10,6); g.endFill();
    g.beginFill(0x44ccff,0.3); g.drawEllipse(20,-64,22,16); g.endFill();
    g.beginFill(0x1a3050); g.drawRect(-12,5,24,5); g.endFill();
  } else {
    g.beginFill(0x4a4a5a); g.drawRect(-3.5,-58,7,63); g.endFill();
    g.beginFill(0x6a6a7a,0.35); g.drawRect(-1,-56,2.5,60); g.endFill();
    g.lineStyle(2.2,0x5a5a6a); g.moveTo(0,-50); g.lineTo(18,-62); g.lineStyle(0);
    g.beginFill(0xffeeaa,0.95); g.drawEllipse(18,-62,9,5.5); g.endFill();
    g.beginFill(0xffd700,0.22); g.drawEllipse(18,-62,20,14); g.endFill();
    g.beginFill(0x5a5a6a); g.drawRect(-12,5,24,5); g.endFill();
  }
  c.addChild(g); return c;
}

function buildScifiProp(type,rng){
  const g=new PIXI.Graphics();
  if(type===0){
    g.beginFill(0x0d2040); g.drawRoundedRect(-15,-40,30,50,4); g.endFill();
    g.beginFill(0x1166bb,0.9); g.drawRect(-12,-36,24,22); g.endFill();
    g.beginFill(0x44aaff,0.6); g.drawRect(-10,-34,20,18); g.endFill();
    g.beginFill(0x00ccff); g.drawRect(-12,-10,8,3); g.endFill();
    g.beginFill(0x00ff88); g.drawRect(-2,-10,8,3); g.endFill();
    g.beginFill(0xff4444); g.drawRect(8,-10,8,3); g.endFill();
    g.beginFill(0x0a1525); g.drawRoundedRect(-18,10,36,8,2); g.endFill();
  } else if(type===1){
    g.beginFill(0x1a2a4a); g.moveTo(0,-65);g.lineTo(-13,-13);g.lineTo(13,-13); g.endFill();
    g.beginFill(0x2244aa,0.5); g.drawRect(-8,-62,16,50); g.endFill();
    g.beginFill(0x44aaff,0.9); g.drawRect(-3.5,-64,7,52); g.endFill();
    g.beginFill(0x99eeff); g.drawCircle(0,-68,8); g.endFill();
    g.beginFill(0xffffff,0.8); g.drawCircle(0,-68,4.5); g.endFill();
    g.lineStyle(1.2,0x44aaff,0.45); g.drawCircle(0,-68,16); g.lineStyle(0);
    g.beginFill(0x0d1e30); g.drawRect(-15,-11,30,9); g.endFill();
  } else if(type===2){
    const cols=[0x88eeff,0xaa88ff,0xff88cc,0xffee88];
    for(let cr=0;cr<4;cr++){
      const ca=(cr/4)*Math.PI*2+rng()*0.5;
      const cx2=Math.cos(ca)*9, cy2=Math.sin(ca)*5;
      const ch=22+rng()*14, cw=5+rng()*4;
      const col=pick(cols,Math.floor(rng()*10));
      g.beginFill(col,0.8); g.moveTo(cx2,cy2-ch);g.lineTo(cx2-cw,cy2);g.lineTo(cx2+cw,cy2); g.endFill();
      g.beginFill(col,0.3); g.moveTo(cx2,cy2+9);g.lineTo(cx2-cw,cy2);g.lineTo(cx2+cw,cy2); g.endFill();
      g.lineStyle(0.8,0xffffff,0.5); g.moveTo(cx2-cw*0.3,cy2-ch*0.7);g.lineTo(cx2,cy2-ch); g.lineStyle(0);
    }
    g.beginFill(0x2a3445); g.drawEllipse(0,6,20,7); g.endFill();
  } else if(type===3){
    g.beginFill(0x0055aa,0.1); g.drawRect(-30,-45,60,55); g.endFill();
    g.lineStyle(1.2,0x0088ff,0.8); g.drawRect(-30,-45,60,55); g.lineStyle(0);
    g.beginFill(0x00ccff,0.65); g.drawRect(-24,-38,48,2); g.endFill();
    for(let row=0;row<5;row++){
      const rw=(0.35+rng()*0.55)*44;
      g.beginFill(0x44ffaa,0.45); g.drawRect(-24,-32+row*7,rw,3); g.endFill();
    }
    g.beginFill(0x1a3060); g.drawRect(-5,10,10,18); g.endFill();
    g.beginFill(0x112240); g.drawRect(-16,28,32,5); g.endFill();
  } else if(type===4){
    for(let cr=0;cr<2;cr++){
      const cy=cr*-30;
      g.beginFill(0x1a3050); g.drawRect(-20,cy-26,40,28); g.endFill();
      g.beginFill(0x254570); g.drawRect(-20,cy-30,40,6); g.endFill();
      g.beginFill(0x0f2035,0.5); g.drawRect(11,cy-26,9,28); g.endFill();
      g.lineStyle(0.8,0x3366aa,0.5); g.drawRect(-20,cy-26,40,28); g.lineStyle(0);
      g.beginFill(0x44aaff,0.9); g.drawRect(-5,cy-14,10,5); g.endFill();
    }
  } else if(type===5){
    g.beginFill(0x1a3a1a); g.drawEllipse(0,5,22,8); g.endFill();
    g.beginFill(0x225522); g.drawRect(-3.5,-22,7,28); g.endFill();
    for(let l=0;l<5;l++){
      const la=l%2===0?-1:1, ly=-4-l*7;
      g.beginFill(0x33aa55,0.88); g.moveTo(0,ly);g.lineTo(la*20,ly-4);g.lineTo(la*13,ly+7); g.endFill();
    }
    g.beginFill(0xaaff44,0.98); g.drawCircle(0,-26,5.5); g.endFill();
    g.beginFill(0xffffff,0.5); g.drawCircle(-2,-28,2); g.endFill();
  } else {
    g.beginFill(0x0a1525); g.drawRect(-4,-32,8,34); g.endFill();
    g.beginFill(0x1a3050); g.drawRect(-14,2,28,5); g.endFill();
    const col=pick([0xff4488,0x44aaff,0xffaa00,0x44ff88],Math.floor(rng()*10));
    g.beginFill(col,0.12); g.drawCircle(0,-40,20); g.endFill();
    g.beginFill(col,0.4); g.drawCircle(0,-40,13); g.endFill();
    g.beginFill(col,0.85); g.drawCircle(0,-40,7); g.endFill();
    g.beginFill(0xffffff,0.65); g.drawCircle(-3,-43,2.5); g.endFill();
    g.lineStyle(1.2,col,0.55); g.drawCircle(0,-40,22); g.lineStyle(0);
    g.lineStyle(0.6,col,0.28); g.drawCircle(0,-40,30); g.lineStyle(0);
  }
  return g;
}

// ════════════════════════════════════════════════════════════════
//  MAIN COMPONENT
// ════════════════════════════════════════════════════════════════
export default function CosmosCanvas() {
  const mountRef    = useRef(null);
  const appRef      = useRef(null);
  const avatarsRef  = useRef({});
  const myPosRef    = useRef({ x: WORLD_W/2, y: WORLD_H/2 });
  const myContRef   = useRef(null);
  const viewportRef = useRef({ x: 0, y: 0 });

  const { users, nearbyUsers } = useCosmosStore();
  const { user }    = useAuthStore();
  const { isDark }  = useThemeStore();

  const nearbyRef = useRef(nearbyUsers);
  const usersRef  = useRef(users);
  useEffect(()=>{ nearbyRef.current=nearbyUsers; },[nearbyUsers]);
  useEffect(()=>{ usersRef.current=users; },[users]);

  useEffect(()=>{
    if(!mountRef.current) return;

    const app = new PIXI.Application({
      width: window.innerWidth, height: window.innerHeight,
      backgroundColor: isDark ? 0x010508 : 0x87ceeb,
      antialias: true,
      resolution: Math.min(window.devicePixelRatio||1, 2),
      autoDensity: true,
    });
    mountRef.current.appendChild(app.view);
    appRef.current = app;

    const world = new PIXI.Container();
    world.sortableChildren = true;
    app.stage.addChild(world);
    appRef.current.world = world;

    const env = isDark ? buildDarkWorld() : buildLightWorld();
    env.zIndex = 0; world.addChild(env);
    appRef.current.envContainer = env;

    const startX = WORLD_W/2 + (Math.random()-0.5)*200;
    const startY = WORLD_H/2 + (Math.random()-0.5)*200;
    myPosRef.current = { x: startX, y: startY };

    const me = createCharacterContainer(user, true);
    me.x=startX; me.y=startY; me.zIndex=Math.floor(startY);
    world.addChild(me); myContRef.current=me;

    const pRing = new PIXI.Graphics();
    pRing.lineStyle(2, isDark?0x0088ff:0x44aa44, 0.4);
    pRing.drawEllipse(0,28,162,54); pRing.lineStyle(0);
    me.addChildAt(pRing,0); me.proxRing=pRing;

    let lx=startX, ly=startY;
    app.ticker.add(()=>{
      const W=app.renderer.width, H=app.renderer.height;
      const mp=myPosRef.current, t=Date.now()*0.001;

      const tvx=W/2-mp.x, tvy=H/2-mp.y+80;
      viewportRef.current.x=lerp(viewportRef.current.x,tvx,0.07);
      viewportRef.current.y=lerp(viewportRef.current.y,tvy,0.07);
      world.x=viewportRef.current.x; world.y=viewportRef.current.y;

      me.x=mp.x; me.y=mp.y; me.zIndex=Math.floor(mp.y)+1;

      const moving=mp.x!==lx||mp.y!==ly; lx=mp.x; ly=mp.y;
      if(me._char){ if(moving)me._char._ph+=0.2; drawChar(me._char,moving?me._char._ph:0); }

      if(me.proxRing){
        me.proxRing.alpha=0.22+0.14*Math.sin(t*2.6);
        const ps=1+0.022*Math.sin(t*2.1);
        me.proxRing.scale.set(ps);
      }

      for(const d of Object.values(avatarsRef.current)){
        const px=d.container.x, py=d.container.y;
        d.container.x=lerp(px,d.targetX,0.13);
        d.container.y=lerp(py,d.targetY,0.13);
        d.container.zIndex=Math.floor(d.container.y);
        const mv=Math.abs(d.container.x-px)>0.4||Math.abs(d.container.y-py)>0.4;
        if(d.container._char){ if(mv)d.container._char._ph+=0.2; drawChar(d.container._char,mv?d.container._char._ph:0); }
        if(d.container.glowCircle){
          const nb=!!nearbyRef.current[d.socketId];
          d.container.glowCircle.alpha=nb
            ?0.4+0.22*Math.sin(t*2.8+d.socketId.charCodeAt(0)*0.3)
            :lerp(d.container.glowCircle.alpha,0,0.08);
        }
      }
    });

    const onResize=()=>app.renderer.resize(window.innerWidth,window.innerHeight);
    window.addEventListener("resize",onResize);

    return ()=>{
      window.removeEventListener("resize",onResize);
      app.destroy(true,{children:true});
      appRef.current=null; avatarsRef.current={};
    };
  },[]);

  useEffect(()=>{
    if(!appRef.current) return;
    appRef.current.renderer.backgroundColor=isDark?0x010508:0x87ceeb;
    const world=appRef.current.world;
    if(appRef.current.envContainer){
      world.removeChild(appRef.current.envContainer);
      appRef.current.envContainer.destroy({children:true});
    }
    const env=isDark?buildDarkWorld():buildLightWorld();
    env.zIndex=0; world.addChild(env);
    appRef.current.envContainer=env;
  },[isDark]);

  useEffect(()=>{
    const world=appRef.current?.world;
    if(!world) return;
    const currentIds=new Set(Object.keys(users));

    for(const[socketId,ud] of Object.entries(users)){
      if(avatarsRef.current[socketId]){
        avatarsRef.current[socketId].targetX=ud.position?.x??1200;
        avatarsRef.current[socketId].targetY=ud.position?.y??1200;
        continue;
      }
      const cont=createCharacterContainer(ud,false);
      cont.x=ud.position?.x??1200; cont.y=ud.position?.y??1200;
      cont.zIndex=Math.floor(cont.y); world.addChild(cont);
      avatarsRef.current[socketId]={container:cont,socketId,targetX:cont.x,targetY:cont.y};
    }

    for(const sid of Object.keys(avatarsRef.current)){
      if(!currentIds.has(sid)){
        const{container}=avatarsRef.current[sid];
        world.removeChild(container); container.destroy({children:true});
        delete avatarsRef.current[sid];
      }
    }
  },[users]);

  const onPositionChange=useCallback((x,y)=>{ myPosRef.current={x,y}; },[]);
  useMovement(myPosRef,onPositionChange);

  return (
    <div ref={mountRef} className="absolute inset-0" style={{ cursor:"grab" }} />
  );
}