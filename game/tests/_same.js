// 난수를 고정하고 화면의 점, 상태를 숫자 하나로 줄임. 정리 전후에 돌려 값이 같으면 결과가 완전히 같은 것
export default function (G) {
const out=[];let seed=7;Math.random=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const {S,step,draw,cv,Boss}=G,F=1/60;let h=0;const c=cv.getContext('2d');const add=v=>{h=Math.imul(h^v,16777619)>>>0};
const key=(k,d)=>cv.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:k,bubbles:true})),mouse=(b,d)=>(d?cv:window).dispatchEvent(new MouseEvent(d?'mousedown':'mouseup',{button:b,bubbles:true}));
const run=(name,secs,each)=>{for(let i=0;i<secs*30;i++){S.on=true;
 if(i%17===0){for(const k of ['KeyW','KeyA','KeyS','KeyD'])key(k,Math.random()<.4);if(Math.random()<.2)key('Space',true);else if(Math.random()<.4)key('Space',false);const b=Math.random()<.5?0:2;mouse(b,true);if(Math.random()<.6)mouse(b,false);if(Math.random()<.2)key(Math.random()<.5?'Digit1':'Digit2',true);const e=S.foes[0];S.mx=e?e.x-S.cx:300;S.my=e?e.y*.6-S.cy-20:200}
 each&&each(i);step(F);if(i%3===0){draw();if(i%60===0){const d=new Uint32Array(c.getImageData(0,0,cv.width,cv.height).data.buffer);for(let q=0;q<d.length;q+=5)add(d[q])}}}
 add(Math.round(S.x*1000));add(Math.round(S.hp*1000));add(S.foes.length);out.push(name+' '+h.toString(16)+' x '+S.x.toFixed(4)+' hp '+S.hp.toFixed(2)+' foes '+S.foes.map(e=>e.kind[0]+e.hp+e.state).join('/')+' seed '+seed)};
S.keys.clear();S.weapon=1;/* 처음 무기가 라이플이던 때의 값과 견줌 */G.restart(4);
run('boss start',14,()=>{if(S.hp<40)S.hp=100});
G.restart(1);run('wave 2',12,()=>{if(S.hp<40)S.hp=100});
Boss.demo();run('rage',16,()=>{if(S.hp<40)S.hp=100});
{const e=S.foes[0];if(e){e.hp=1;G.hitFoe(e,3,0,0,'cut')}}run('after',9,()=>{});
G.restart();S.scene=null;S.foes=[];S.bossUp=true;run('normal foes',22,i=>{if(i%50===0&&S.foes.length<6)G.spawn(i%100?'shoot':'charge');if(S.hp<20)S.hp=70});
S.hp=5;run('die',12,i=>{if(i%50===0&&S.foes.length<6)G.spawn(i%100?'shoot':'charge')});
out.forEach(G.note);
}
