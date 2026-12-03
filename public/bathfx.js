/* Hiệu ứng tắm: chậu tắm nhỏ có nước, bọt biển chà lưng, bọt xà phòng dạng mây (vẽ theo hình bé đang hiện) */
(function (root) {
  'use strict';
  const OL = '#4a2c2a', FS = '#86bfd8';
  const RS=(s=>()=>(s=(s*16807)%2147483647)/2147483647);

const mk=(seed)=>{const rs=RS(seed);const R=(a,b)=>a+(b-a)*rs();
 /* bọt: các vòng tròn hợp lại thành MỘT đám mây có một đường viền chung, bên trong đổ bóng nhẹ */
 const cloud=(list)=>{let s='';list.forEach(([x,y,r])=>s+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#fff" stroke="'+FS+'" stroke-width="3.4"/>');
  list.forEach(([x,y,r])=>s+='<circle cx="'+x+'" cy="'+y+'" r="'+(r-.3)+'" fill="#fff"/>');
  list.forEach(([x,y,r])=>s+='<path d="M'+(x-r*.72)+' '+(y+r*.45)+' Q'+x+' '+(y+r*1.02)+' '+(x+r*.72)+' '+(y+r*.45)+' Q'+x+' '+(y+r*.78)+' '+(x-r*.72)+' '+(y+r*.45)+'Z" fill="#d8edf8" opacity=".75"/>');
  list.forEach(([x,y,r])=>{if(r>6.5)s+='<path d="M'+(x-r*.55)+' '+(y-r*.12)+' A'+(r*.62)+' '+(r*.62)+' 0 0 1 '+(x-r*.05)+' '+(y-r*.58)+'" stroke="#fff" stroke-width="'+Math.max(1.4,r*.17)+'" fill="none" stroke-linecap="round" opacity=".95"/>'});
  return s};
 const lump=(cx,cy,rx,ry,n,rmin,rmax)=>{const a=[];for(let i=0;i<n;i++){const t=rs()*6.283,u=Math.pow(rs(),.6);a.push([cx+Math.cos(t)*rx*u,cy+Math.sin(t)*ry*u,R(rmin,rmax)])}a.sort((p,q)=>p[1]-q[1]);return a};
 const bub=(x,y,r)=>'<g><circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="url(#bIr)" stroke="#8cc8ea" stroke-width="1.2"/><path d="M'+(x-r*.55)+' '+(y-r*.05)+' A'+(r*.6)+' '+(r*.6)+' 0 0 1 '+(x-r*.05)+' '+(y-r*.6)+'" stroke="#fff" stroke-width="'+Math.max(1.2,r*.18)+'" fill="none" stroke-linecap="round"/></g>';
 const spark=(x,y,s)=>'<path transform="translate('+x+' '+y+') scale('+s+')" d="M0 -8 L2 -2 L8 0 L2 2 L0 8 L-2 2 L-8 0 L-2 -2Z" fill="#fff6b0" stroke="#e0b030" stroke-width=".8"/>';
 const sponge=(x,y,rot)=>{let s='<g transform="translate('+x+' '+y+') rotate('+rot+')">';
  s+='<rect x="-30" y="-17" width="60" height="34" rx="13" fill="#e9a920" stroke="'+OL+'" stroke-width="2.6"/>';
  s+='<rect x="-30" y="-17" width="60" height="28" rx="13" fill="url(#bSpg)" stroke="'+OL+'" stroke-width="2.6"/>';
  s+='<path d="M-22 -9 Q0 -15 22 -9" stroke="#fff3b0" stroke-width="3" fill="none" stroke-linecap="round" opacity=".85"/>';
  [[-18,-1,3.6,2.6],[-6,6,3.2,2.3],[7,-3,4,2.8],[18,4,3,2.2],[-1,-8,2.6,1.9],[-22,8,2.4,1.8],[24,-6,2.4,1.8],[10,9,2.6,1.9]].forEach(([px,py,rx,ry])=>s+='<ellipse cx="'+px+'" cy="'+(py+.8)+'" rx="'+rx+'" ry="'+ry+'" fill="#fff0a8" opacity=".8"/><ellipse cx="'+px+'" cy="'+py+'" rx="'+rx+'" ry="'+ry+'" fill="#c98a12" stroke="#a96c0c" stroke-width=".8"/>');
  s+='</g>';return s};
 return {R,cloud,lump,bub,spark,sponge,rs}};

  const frame = (P, seed) => {
    const m = mk(seed), { R, cloud, lump, bub, spark, sponge } = m, cx = P.x + P.w / 2, rimY = P.y + P.h * .66, rx = P.w * .56, ry = rx * .27, bot = rimY + ry * 1.9;
    const ft = (x, y, w, h, tilt) => { const t = w * .5, bw = w * .36; return '<g transform="rotate(' + tilt + ' ' + x + ' ' + y + ')"><path d="M' + (x - t) + ' ' + y + ' Q' + (x - t * 1.15) + ' ' + (y + h * .75) + ' ' + (x - bw) + ' ' + (y + h) + ' Q' + x + ' ' + (y + h * 1.12) + ' ' + (x + bw) + ' ' + (y + h) + ' Q' + (x + t * 1.15) + ' ' + (y + h * .75) + ' ' + (x + t) + ' ' + y + 'Z" fill="#f2c25a" stroke="' + OL + '" stroke-width="2.4" stroke-linejoin="round"/><path d="M' + (x - t * .5) + ' ' + (y + h * .25) + ' Q' + (x - t * .6) + ' ' + (y + h * .6) + ' ' + (x - bw * .6) + ' ' + (y + h * .8) + '" stroke="#fff6c8" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".9"/></g>'; };
    let back = '<g class="bt-tub">';
    back += '<ellipse cx="' + cx + '" cy="' + (bot + ry * .9) + '" rx="' + (rx * .9) + '" ry="' + (ry * .5) + '" fill="#000" opacity=".12"/>';
    back += '<ellipse cx="' + cx + '" cy="' + rimY + '" rx="' + rx + '" ry="' + ry + '" fill="#8fc6e6" stroke="' + OL + '" stroke-width="3"/>';
    back += '<ellipse cx="' + cx + '" cy="' + (rimY + 1) + '" rx="' + (rx * .86) + '" ry="' + (ry * .74) + '" fill="url(#bWat)" stroke="#2f7fae" stroke-width="2"/>';
    back += '<path d="M' + (cx - rx * .5) + ' ' + (rimY + 2) + ' q6 -3 12 0 t12 0 M' + (cx + rx * .1) + ' ' + (rimY + 5) + ' q6 -3 12 0 t12 0" stroke="#d6f2ff" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>';
    // chân đế: nhỏ (hẹp < 1/2), chĩa ra ngoài ~10°; 2 chân sau sát 2 chân trước hơn
    const fw = 5.5, fh = 12;
    let tubF = ft(cx - rx * .8, bot - ry * .5, fw, fh, 10) + ft(cx + rx * .8, bot - ry * .5, fw, fh, -10) + ft(cx - rx * .58, bot + ry * .18, fw * 1.2, fh, 10) + ft(cx + rx * .58, bot + ry * .18, fw * 1.2, fh, -10);
    tubF += '<path d="M' + (cx - rx) + ' ' + rimY + ' Q' + (cx - rx) + ' ' + (bot + ry * .6) + ' ' + cx + ' ' + (bot + ry * .6) + ' Q' + (cx + rx) + ' ' + (bot + ry * .6) + ' ' + (cx + rx) + ' ' + rimY + ' Q' + cx + ' ' + (rimY + ry * 2) + ' ' + (cx - rx) + ' ' + rimY + 'Z" fill="#cfeafa" stroke="' + OL + '" stroke-width="3" stroke-linejoin="round"/>';
    tubF += '<path d="M' + (cx - rx) + ' ' + rimY + ' Q' + cx + ' ' + (rimY + ry * 2) + ' ' + (cx + rx) + ' ' + rimY + ' Q' + cx + ' ' + (rimY + ry * 1.55) + ' ' + (cx - rx) + ' ' + rimY + 'Z" fill="#8fc6e6" stroke="' + OL + '" stroke-width="3" stroke-linejoin="round"/>';
    tubF += '<path d="M' + (cx - rx * .8) + ' ' + (rimY + ry * 1.55) + ' Q' + (cx - rx * .78) + ' ' + bot + ' ' + (cx - rx * .35) + ' ' + (bot + ry * .35) + '" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round" opacity=".7"/>';
    const foams = [lump(cx - rx * .5, rimY + 2, rx * .25, 3, 6, 5, 8), lump(cx + rx * .5, rimY + 3, rx * .25, 3, 6, 5, 8), lump(cx, P.y + P.h * .14, P.w * .28, P.h * .06, 8, 6, 10), lump(cx - P.w * .04, P.y + P.h * .44, P.w * .32, P.h * .08, 12, 6, 10)].map(l => cloud(l));
    const sx = cx + P.w * .12, sy = P.y + P.h * .38;
    const bubs = [], sparks = [];
    for (let i = 0; i < 7; i++) bubs.push(bub(P.x + R(-20, P.w + 20), P.y + R(-30, P.h * .5), R(3.5, 8)));
    for (let i = 0; i < 4; i++) sparks.push(spark(P.x + R(-10, P.w + 10), P.y + R(-22, P.h * .4), R(.6, 1)));
    return { back, tubF, foams, sponge: sponge(sx, sy, -16) + cloud(lump(sx - 12, sy + 10, 16, 7, 6, 5, 8)), sx, sy, bubs, sparks };
  };
  root.BathFX = { frame };
})(window);
