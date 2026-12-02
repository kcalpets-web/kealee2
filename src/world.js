// Kealee2 · ฉาก low-poly (เกาะวาเนยา · หน้าเริ่มกลางคืน) · ย้ายมาจาก tools/art/mock.html
import * as THREE from '../lib/three.module.min.js';
let S;
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const hsh=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)};
function jit(g,a){g=g.index?g.toNonIndexed():g;const p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=Math.round(x*100)+Math.round(y*100)*.37+Math.round(z*100)*.71;
    p.setXYZ(i,x+(hsh(k,1,2)-.5)*a,y+(hsh(k,3,4)-.5)*a,z+(hsh(k,5,6)-.5)*a)}g.computeVertexNormals();return g}
const M=(c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,flatShading:true,roughness:.92,metalness:0},o));
function mesh(g,c,o){const m=new THREE.Mesh(g,typeof c==='object'&&c.isMaterial?c:M(c,o));m.castShadow=true;m.receiveShadow=true;return m}
export function at(o,x,y,z,s=1,ry=0){o.position.set(x,y,z);o.scale.setScalar(s);o.rotation.y=ry;S.add(o);return o}
const G=()=>new THREE.Group();
// ---------- props ----------
function pine(s=1,c=0x2f6b4a){const g=G();g.add(at(mesh(new THREE.CylinderGeometry(.08,.12,.5,5),0x6b4a2e),0,.25,0));
  [[.9,1.0,.75],[.7,.85,1.25],[.45,.7,1.7]].forEach(([r,h,y],i)=>{const m=mesh(jit(new THREE.ConeGeometry(r,h,6),.08),new THREE.Color(c).offsetHSL(0,0,i*.04));m.position.y=y;g.add(m)});S.remove(g.children[0]);g.scale.setScalar(s);return g}
function tree(s=1,c=0x5a9a3c){const g=G();const t=mesh(new THREE.CylinderGeometry(.09,.14,.8,5),0x7a5434);t.position.y=.4;g.add(t);
  const b=mesh(jit(new THREE.IcosahedronGeometry(.7,0),.15),c);b.position.y=1.15;b.scale.set(1,.85,1);g.add(b);
  const b2=mesh(jit(new THREE.IcosahedronGeometry(.45,0),.1),new THREE.Color(c).offsetHSL(0,0,.06));b2.position.set(.35,1.45,.15);g.add(b2);g.scale.setScalar(s);return g}
function palm(s=1){const g=G();for(let i=0;i<5;i++){const t=mesh(new THREE.CylinderGeometry(.08-i*.008,.1-i*.008,.42,5),0x9a7048);t.position.set(i*i*.025,.21+i*.4,0);t.rotation.z=-i*.07;g.add(t)}
  for(let i=0;i<6;i++){const l=mesh(new THREE.ConeGeometry(.16,1.3,3),0x4f9a3a);l.position.set(.4,2.05,0);l.rotation.z=Math.PI/2+.5;const p=G();p.add(l);p.rotation.y=i*Math.PI/3;p.position.y=0;g.add(p)}g.scale.setScalar(s);return g}
function rock(s=1,c=0x8a8f98){return mesh(jit(new THREE.DodecahedronGeometry(.5,0),.25),c)}
function bush(c=0x4c8a34){return mesh(jit(new THREE.IcosahedronGeometry(.35,0),.12),c)}
function flower(c){const g=G();const st=mesh(new THREE.CylinderGeometry(.015,.015,.22,3),0x3f7a2c);st.position.y=.11;g.add(st);const h=mesh(new THREE.OctahedronGeometry(.07,0),c);h.position.y=.24;g.add(h);return g}
function house(w,d,wall,roof){const g=G();const b=mesh(new THREE.BoxGeometry(w,1.1,d),wall);b.position.y=.55;g.add(b);
  const r=mesh(new THREE.CylinderGeometry(0,w*.78,.8,4,1),roof);r.rotation.y=Math.PI/4;r.scale.set(1,1,d/w);r.position.y=1.5;g.add(r);
  const dr=mesh(new THREE.BoxGeometry(.3,.5,.05),0x5a3a22);dr.position.set(0,.25,d/2+.01);g.add(dr);
  const wn=mesh(new THREE.BoxGeometry(.22,.22,.05),0xffd98a,{emissive:0x6a4a10});wn.position.set(w*.28,.65,d/2+.01);g.add(wn);return g}
function boat(c=0xb0452e,sail=0xf3ead2){const g=G();const h=mesh(jit(new THREE.CylinderGeometry(.5,.32,.35,6,1),.03),0x7a4f30);h.scale.set(2.4,1,.8);h.position.y=.1;g.add(h);
  const st=mesh(new THREE.BoxGeometry(2,.06,.6),0x9a6a40);st.position.y=.28;g.add(st);
  const m=mesh(new THREE.CylinderGeometry(.04,.05,1.8,4),0x5a3a22);m.position.y=1.15;g.add(m);
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute([0,.4,0, 0,2,0, .95,.45,0],3));sg.computeVertexNormals();
  const s=mesh(sg,sail,{side:THREE.DoubleSide});s.position.x=.05;g.add(s);const f=mesh(new THREE.BoxGeometry(.3,.15,.02),c);f.position.set(.15,2.0,0);g.add(f);return g}
function barrel(){return mesh(new THREE.CylinderGeometry(.17,.17,.38,7),0x8a5a32)}
function crate(){return mesh(new THREE.BoxGeometry(.4,.4,.4),0xb08048)}
function island({size=40,seg=56,hf,col,water=0x2a8fb0}){
  let g=new THREE.PlaneGeometry(size,size,seg,seg);g.rotateX(-Math.PI/2);g=g.toNonIndexed();const p=g.attributes.position,cs=[];
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);const jx=(hsh(Math.round(x*10),Math.round(z*10),1)-.5)*.35,jz=(hsh(Math.round(x*10),Math.round(z*10),2)-.5)*.35;p.setXYZ(i,x+jx,hf(x,z),z+jz)}
  for(let i=0;i<p.count;i+=3){const y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3,x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3;
    const c=new THREE.Color(col(y,x,z));c.offsetHSL(0,0,(hsh(i,7,9)-.5)*.05);for(let k=0;k<3;k++)cs.push(c.r,c.g,c.b)}
  g.setAttribute('color',new THREE.Float32BufferAttribute(cs,3));g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.95}));m.receiveShadow=true;S.add(m);
  let wg=new THREE.PlaneGeometry(size*3,size*3,70,70);wg.rotateX(-Math.PI/2);wg=jit(wg,.0);const wp=wg.attributes.position;
  for(let i=0;i<wp.count;i++){const x=wp.getX(i),z=wp.getZ(i);wp.setY(i,(hsh(Math.round(x*7),Math.round(z*7),3)-.5)*.22)}wg.computeVertexNormals();
  const w=new THREE.Mesh(wg,new THREE.MeshStandardMaterial({color:water,flatShading:true,roughness:.35,metalness:.1,transparent:true,opacity:.92}));w.position.y=-.05;w.receiveShadow=true;S.add(w);return m}
function lights(sky,ground,sun,si,pos,amb=.55){S.add(new THREE.HemisphereLight(sky,ground,amb));
  const d=new THREE.DirectionalLight(sun,si);d.position.set(...pos);d.castShadow=true;d.shadow.mapSize.set(2048,2048);
  Object.assign(d.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:60});d.shadow.bias=-.0006;S.add(d);return d}
// ---- เกาะวาเนยา (ฉากสู้) ----
export const islandH=(x,z)=>{const r=Math.hypot(x*.9,(z+1)*1.05);let h=2.2-r*.16+Math.sin(x*.5)*.25+Math.cos(z*.6+x*.2)*.2;
    if(Math.abs(x-.3+Math.sin(z*.3)*1.2)<1.2&&z<6)h=Math.min(h,.95+.02*z);return Math.max(h,-1.2)-1.1};
export function buildIsland(scene){S=scene;seed=7;const hf=islandH;
  S.background=new THREE.Color(0x8fd3e8);S.fog=new THREE.Fog(0x8fd3e8,26,48);
  island({size:44,seg:62,hf,col:(y,x,z)=>y<.05?0xe9d49a:y<.25?0xd9c288:(Math.abs(x-.3+Math.sin(z*.3)*1.2)<1.0&&z<6)?0xc9a66b:y>.9?0x5d9e3e:0x74b648});
  const sun=lights(0xcfefff,0x5a7a3a,0xfff1d6,2.2,[8,16,9],.9);
  // scenery
  [[-6,-5,1.2],[-7.5,-2,1],[-5.5,-8,1.3],[6.5,-6,1.1],[7.8,-3.5,.9],[-8,2.5,1.1],[5.8,-9,1.2],[-3.5,-9.5,1],[0.5,-10,1.2],[3,-9.3,.9]].forEach(([x,z,s],i)=>at(i%3?pine(s):tree(s),x,hf(x,z)-.05,z,1,rnd()*6));
  [[6.5,4.5],[-6.8,6.2],[7.6,1.2]].forEach(([x,z])=>at(palm(.95),x,hf(x,z),z,1,rnd()*6));
  [[-4,-3,.9],[4.6,2.8,.7],[-5,1,.6],[3.8,-5.5,1.1],[-1.8,-6,.7]].forEach(([x,z,s])=>at(rock(),x,hf(x,z)+.1,z,s,rnd()*6));
  for(let i=0;i<26;i++){const x=(rnd()-.5)*14,z=(rnd()-.5)*12-1;if(Math.hypot(x-.5,z)<3.2)continue;at(rnd()<.55?bush(rnd()<.5?0x4c8a34:0x5e9c3a):flower([0xff7aa8,0xffe066,0xffffff,0xb48cff][i%4]),x,hf(x,z),z,.6+rnd()*.6,rnd()*6)}
  // signpost + ruined wall (story: abandoned island)
  const wall=G();[0,.6,1.2].forEach((x,i)=>{const b=mesh(jit(new THREE.BoxGeometry(.55,.4,.4),.06),0xb3aa98);b.position.set(x,.2+(i==1?.4:0),0);wall.add(b)});at(wall,-4.6,hf(-4.6,-1.2),-1.2,1,.4);
  return sun}
// ---- หน้าเริ่ม: หน้าผากลางคืน + เมฆทมิฬ ----
export function buildNight(scene){S=scene;seed=7;
  S.background=new THREE.Color(0x14203f);S.fog=new THREE.Fog(0x1a2850,30,70);
  // sky gradient dome
  const sk=new THREE.Mesh(new THREE.SphereGeometry(90,16,10),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){float h=normalize(p).y;vec3 a=vec3(.08,.11,.25),b=vec3(.36,.30,.55),c=vec3(.95,.62,.55);vec3 col=mix(c,b,smoothstep(-.02,.12,h));col=mix(col,a,smoothstep(.12,.55,h));gl_FragColor=vec4(col,1.);}'}));S.add(sk);
  S.add(new THREE.HemisphereLight(0x8a9ad8,0x1a1a30,.9));
  const moonL=new THREE.DirectionalLight(0xbfd2ff,1.6);moonL.position.set(-6,10,-20);moonL.castShadow=true;moonL.shadow.mapSize.set(2048,2048);Object.assign(moonL.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:1,far:60});S.add(moonL);
  
  // moon (low-poly)
  const moon=new THREE.Mesh(new THREE.IcosahedronGeometry(3.4,1),new THREE.MeshBasicMaterial({color:0xfff3d6,fog:false}));moon.position.set(-19,6.5,-60);S.add(moon);
  const halo=new THREE.Mesh(new THREE.CircleGeometry(9,10),new THREE.MeshBasicMaterial({color:0xfff3d6,transparent:true,opacity:.12,fog:false}));halo.position.set(-19,6.5,-61);S.add(halo);
  // stars
  for(let i=0;i<110;i++){const s=new THREE.Mesh(new THREE.OctahedronGeometry(.08+rnd()*.12,0),new THREE.MeshBasicMaterial({color:0xffffff,fog:false}));s.position.set((rnd()-.5)*120,18+rnd()*55,-70);S.add(s)}
  // sea with moon-path
  let wg=new THREE.PlaneGeometry(220,140,90,60);wg.rotateX(-Math.PI/2);wg=wg.toNonIndexed();const wp=wg.attributes.position,wc=[];
  for(let i=0;i<wp.count;i++){const x=wp.getX(i),z=wp.getZ(i);wp.setY(i,(hsh(Math.round(x*4),Math.round(z*4),3)-.5)*.35)}
  for(let i=0;i<wp.count;i+=3){const x=(wp.getX(i)+wp.getX(i+1)+wp.getX(i+2))/3,z=(wp.getZ(i)+wp.getZ(i+1)+wp.getZ(i+2))/3;
    const path=Math.max(0,1-Math.abs(x-(-19)*(-z/60)-(z<0?0:99))/(1.2+(-z)*.06))*(z<5?1:0);const c=new THREE.Color(0x1c3460).lerp(new THREE.Color(0xd8e0ff),path*(hsh(i,1,1)>.35?.5:.18));for(let k=0;k<3;k++)wc.push(c.r,c.g,c.b)}
  wg.setAttribute('color',new THREE.Float32BufferAttribute(wc,3));wg.computeVertexNormals();
  const sea=new THREE.Mesh(wg,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.75,metalness:0}));sea.position.set(0,-1.6,-50);S.add(sea);
  // cliff (foreground, right side)
  let cg=new THREE.CylinderGeometry(5.5,7,6,9,4);cg=jit(cg,.9);const cliff=mesh(cg,0x4a4560);at(cliff,4.2,0,1.5);
  const top=mesh(jit(new THREE.CylinderGeometry(5.6,5.6,.6,9,1),.5),0x2f5a48);at(top,4.2,3.1,1.5);
  const cl2=mesh(jit(new THREE.CylinderGeometry(3,4.6,9,7,3),.8),0x3e3a55);at(cl2,-9,-1,-10);
  const t2=mesh(jit(new THREE.CylinderGeometry(3.05,3.05,.5,7,1),.4),0x2a4d40);at(t2,-9,3.55,-10);
  [[-10,-11,1.4],[-8,-9,1.1]].forEach(([x,z,s])=>{const p=pine(s,0x1f3f38);at(p,x,3.8,z,1,rnd()*6)});
}
