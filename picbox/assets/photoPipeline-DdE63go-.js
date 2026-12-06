import{b as st}from"./segment-8a1FZyQh.js";const K=.2126,J=.7152,Q=.0722,X=1e-5,ut=5e5,ct=.45,at=.03,ht=.19,q=.5,lt=[.46,.54],mt=.05,it=1.5,ft=.88,gt=1.28,xt=.96,vt=1.07,N=.85,W=1.18,pt=16e6,Mt=8192,wt={exposure:0,contrast:0,saturation:0,temperature:0},A=(e,a,t)=>e<a?a:e>t?t:e,w=e=>e<0?0:e>1?1:e;function P(e,a,t){if(!(a>0))return 0;const r=w(t)*a;let n=0;for(let o=0;o<e.length;o++)if(n+=e[o],n>=r)return(o+.5)/e.length;return(e.length-.5)/e.length}function yt(e,a=ut){const{width:t,height:r,data:n}=e,o=Math.max(1,t*r),u=Math.max(1,Math.round(Math.sqrt(o/Math.max(1,a)))),g=new Uint32Array(256),c=new Uint32Array(256),s=new Uint32Array(256),x=new Uint32Array(256),i=new Float64Array(256),m=new Float64Array(256),h=new Float64Array(256),l=[0,0,0],f=[0,0,0];let p=0,L=0,M=0,T=0;for(let R=0;R<r;R+=u){const y=R*t*4;for(let D=0;D<t;D+=u){const _=y+D*4;if(n[_+3]<8)continue;const k=n[_]/255,B=n[_+1]/255,H=n[_+2]/255;g[n[_]]++,c[n[_+1]]++,s[n[_+2]]++,l[0]+=k,l[1]+=B,l[2]+=H,f[0]+=k*k,f[1]+=B*B,f[2]+=H*H;const O=K*k+J*B+Q*H;p+=O,L+=O*O;const z=Math.min(255,Math.max(0,Math.round(O*255)));x[z]++,i[z]+=k,m[z]+=B,h[z]+=H,M+=Math.max(k,B,H)-Math.min(k,B,H),T++}}const v=Math.max(1,T),d=[0,1,2].map(R=>{const y=l[R]/v,D=Math.sqrt(Math.max(0,f[R]/v-y*y));return{hist:[g,c,s][R],mean:y,std:D}}),b=p/v,S=Math.sqrt(Math.max(0,L/v-b*b)),U=P(x,T,.5),G=P(x,T,.01),V=P(x,T,.99),Y=P(x,T,1-at),F=Math.max(1,Math.round(T*at));let j=F,tt=0,et=0,nt=0;for(let R=255;R>=0&&j>0;R--){const y=x[R];if(!y)continue;const D=Math.min(y,j);tt+=i[R]/y*D,et+=m[R]/y*D,nt+=h[R]/y*D,j-=D}const $=Math.max(1,F-j),ot=[tt/$,et/$,nt/$];return{width:t,height:r,sampled:T,channels:d,lumaHist:x,lumaMean:b,lumaStd:S,medianLuma:U,p01:G,p99:V,avgChroma:M/v,highlight:ot,highlightThreshold:Y,lumaBinR:i,lumaBinG:m,lumaBinB:h}}function Tt(e){const[a,t,r]=e.channels,n=Math.max(a.mean,X),o=Math.max(t.mean,X),u=Math.max(r.mean,X),g=A(o/n,N,W),c=A(o/u,N,W),s=[1+(g-1)*q,1,1+(c-1)*q],[x,i,m]=e.highlight,h=Math.max(i,X),l=[1+(A(x/h,N,W)-1)*q,1,1+(A(m/h,N,W)-1)*q],f=Math.max(...e.highlight)-Math.min(...e.highlight),p=w((e.avgChroma-f)/Math.max(e.avgChroma,.05)),L=Math.max(Math.abs(l[0]-1),Math.abs(l[2]-1));let M=ct*(.5+p);L>.6&&(M=Math.min(M,.25)),M=A(M,.1,.8);const T=1-M,v=[A(T*s[0]+M*l[0],N,W),1,A(T*s[2]+M*l[2],N,W)];return{grayWorld:s,highlightGain:l,gains:v,highlightWeight:M}}function Dt(e,a){const{grayWorld:t,highlightGain:r,gains:n,highlightWeight:o}=Tt(e),u=new Float64Array(256);let g=0;for(let b=0;b<256;b++){const S=e.lumaHist[b];if(!S)continue;const U=e.lumaBinR[b]/S*n[0],G=e.lumaBinG[b]/S,V=e.lumaBinB[b]/S*n[2],Y=K*U+J*G+Q*V,F=Math.min(255,Math.max(0,Math.round(Y*255)));u[F]+=S,g+=S}const c=P(u,g,.5),s=P(u,g,.01),x=P(u,g,.99),m=.006+Math.max(0,x-s)*mt;let h=w(s-m),l=w(x+m);if(l-h<.02){const b=(h+l)/2;h=w(b-.1),l=w(b+.1)}let f=1/Math.max(l-h,X);if(f>it){const b=(h+l)/2;f=it,h=w(b-.5/f),l=w(b+.5/f)}const p=w((c-h)*f),[L,M]=lt,T=A(.5+(.5-p)*.3,L,M),v=A(Math.log(Math.max(p,.02))/Math.log(T),ft,gt),d=A(ht/Math.max(e.avgChroma,.03),xt,vt);return{stats:e,refStats:a,gains:n,grayWorld:t,highlightGain:r,highlightWeight:o,gamma:v,targetLuma:T,medianLuma:e.medianLuma,medianAfterWb:c,p01:e.p01,p99:e.p99,contrastLo:h,contrastHi:l,contrastScale:f,saturation:d,avgChroma:e.avgChroma}}function bt(e){return{exposureEv:A(e.exposure,-100,100)/100*.6,contrastScale:1+A(e.contrast,-100,100)/100*.6,saturationScale:1+A(e.saturation,-100,100)/100*.6,temperature:A(e.temperature,-100,100)/100}}function _t(e,a){const t=Math.max(0,Math.min(1,a));if(t>=.999)return e;const r=(n,o)=>o+(n-o)*t;return{...e,gains:[r(e.gains[0],1),1,r(e.gains[2],1)],gamma:r(e.gamma,1),contrastLo:r(e.contrastLo,0),contrastHi:r(e.contrastHi,1),contrastScale:r(e.contrastScale,1),saturation:r(e.saturation,1)}}function Ut(e,a){const{exposureEv:t,contrastScale:r,saturationScale:n,temperature:o}=bt(a),u=Math.pow(2,t),g=[1+.16*o,1+.02*o,1-.14*o],c=A(e.saturation*n,.1,2.4),s=[];for(let m=0;m<3;m++){const h=new Float32Array(256);for(let l=0;l<256;l++){let f=l/255;f*=e.gains[m],f=w((f-e.contrastLo)*e.contrastScale),f=Math.pow(f,1/e.gamma),f*=u*g[m],f=.5+(f-.5)*r,h[l]=w(f)}s.push(h)}const x=e.refStats;if(x){const m=[e.stats.channels[0].hist,e.stats.channels[1].hist,e.stats.channels[2].hist],h=Math.max(1,e.stats.sampled);for(let l=0;l<3;l++){const f=s[l],p=m[l];let L=0,M=0;for(let S=0;S<256;S++){const U=p[S];if(!U)continue;const G=f[S];L+=G*U,M+=G*G*U}const T=L/h,v=Math.sqrt(Math.max(0,M/h-T*T)),d=x.channels[l].mean,b=x.channels[l].std;if(!(v<.01||b<1e-4))for(let S=0;S<256;S++)f[S]=w((f[S]-T)/v*b+d)}}const i=m=>{const h=new Uint8ClampedArray(256);for(let l=0;l<256;l++)h[l]=Math.round(w(m[l])*255);return h};return{r:i(s[0]),g:i(s[1]),b:i(s[2]),saturation:c}}function Gt(e,a,t=0,r=e.length/4){const{r:n,g:o,b:u,saturation:g}=a;let c=Math.max(0,Math.floor(t))*4;const s=Math.min(e.length,Math.ceil(r)*4);if(g===1){for(;c<s;c+=4)e[c]=n[e[c]],e[c+1]=o[e[c+1]],e[c+2]=u[e[c+2]];return}const x=1-g;for(;c<s;c+=4){const i=n[e[c]],m=o[e[c+1]],h=u[e[c+2]],l=K*i+J*m+Q*h;e[c]=l*x+i*g,e[c+1]=l*x+m*g,e[c+2]=l*x+h*g}}function kt(e,a){const t=Math.max(1,e*a),r=Math.sqrt(pt/t),n=Mt/Math.max(e,a);return Math.min(1,r,n)}const E=e=>({subject:0,bg:0,rim:0,curve:.35,sat:1,warm:0,vignette:0,lift:0,roll:0,grain:0,strength:1,...e}),rt=[E({id:"none",name:"不改",hint:"只用数据推算的结果",group:"clean",strength:0,curve:0}),E({id:"leica-classic",name:"徕卡经典",hint:"暗部压沉、中间调厚实、绿色微冷，像 M 系直出",group:"leica",curve:.52,sat:.94,warm:.035,vignette:.2,lift:-.05,roll:.22,grain:.01,strength:1}),E({id:"leica-vivid",name:"徕卡鲜艳",hint:"饱和度上来但不刺眼，红色有厚度",group:"leica",curve:.42,sat:1.08,warm:.05,vignette:.14,lift:.02,roll:.18,grain:.008,strength:1}),E({id:"leica-mono",name:"徕卡黑白",hint:"黑白里保留层次，不是死灰一片",group:"leica",curve:.6,sat:0,vignette:.22,lift:-.04,roll:.16,grain:.012,strength:1}),E({id:"leica-night",name:"徕卡夜",hint:"夜景专用：压噪、保高光、暗部留一点蓝",group:"leica",curve:.45,sat:.98,warm:-.02,vignette:.24,lift:.04,roll:.3,grain:.008,denoise:.4,strength:1}),E({id:"pop",name:"主体提亮",hint:"背景压暗、人物提亮，人一下从画面里跳出来",group:"portrait",subject:.45,bg:.72,rim:.16,curve:.38,sat:1.02,vignette:.16,lift:-.02,strength:.95}),E({id:"pop-hard",name:"背景压黑",hint:"背景几乎压到黑，只留人物，海报感",group:"portrait",subject:.5,bg:.92,rim:.2,curve:.48,sat:1.05,warm:.04,vignette:.26,lift:-.06,roll:.18,grain:.02,strength:1}),E({id:"studio",name:"棚拍人像",hint:"干净的亮人物 + 柔和背景，像补了反光板",group:"portrait",subject:.4,bg:.24,rim:.14,curve:.22,sat:.99,warm:.03,lift:.1,roll:.22,strength:.9}),E({id:"rim",name:"轮廓光",hint:"人物边缘一圈亮，背景压沉，电影海报常用",group:"portrait",subject:.3,bg:.86,rim:.5,curve:.45,sat:1.02,warm:-.04,vignette:.22,lift:-.06,grain:.02,strength:1}),E({id:"backlight",name:"逆光救回",hint:"背景高光滚降、人物脸提亮，欠曝的人像能救",group:"portrait",subject:.7,bg:.12,rim:.15,curve:.2,sat:1.02,warm:.05,lift:.12,roll:.45,strength:1}),E({id:"cine",name:"电影感",hint:"低饱和、压黑位、高光滚降，稳",group:"cinema",curve:.48,sat:.94,warm:-.02,vignette:.2,lift:.02,roll:.3,grain:.03,strength:1}),E({id:"teal",name:"青橙",hint:"阴影走青、高光走橙，好莱坞那味",group:"cinema",curve:.44,sat:1.04,warm:.06,vignette:.22,lift:.03,roll:.26,grain:.025,strength:1}),E({id:"noir",name:"黑白电影",hint:"彻底去色 + 强对比 + 明显的颗粒",group:"cinema",curve:.75,sat:0,vignette:.34,lift:-.12,grain:.012,strength:1}),E({id:"noir-subject",name:"黑白 + 人物",hint:"黑白底子，只把人物提出来提亮",group:"cinema",subject:.4,bg:.5,rim:.3,curve:.6,sat:0,vignette:.26,lift:-.08,grain:.02,strength:1}),E({id:"clean",name:"干净通透",hint:"提亮中间调、去掉灰雾，适合日常",group:"clean",curve:.24,sat:1.03,lift:.1,roll:.16,strength:.9}),E({id:"fresh",name:"日系清透",hint:"偏亮、低反差、微冷，空气感",group:"clean",curve:.18,sat:.96,warm:-.06,lift:.14,roll:.18,strength:.9}),E({id:"film",name:"胶片",hint:"褪色、绿阴影、颗粒",group:"clean",curve:.3,sat:.9,warm:.05,lift:.14,vignette:.12,grain:.045,roll:.2,strength:1}),E({id:"cyber",name:"赛博霓虹",hint:"品红配青，夜街和招牌最合适",group:"mood",curve:.5,sat:1.25,warm:-.03,vignette:.28,lift:.05,roll:.25,grain:.012,strength:1}),E({id:"gold",name:"黑金夜景",hint:"暗部压死、高光出金，城市夜景",group:"mood",curve:.65,sat:1.06,warm:.1,vignette:.32,lift:-.14,roll:.3,grain:.015,strength:1}),E({id:"vintage",name:"复古暖调",hint:"发黄、褪色，像老照片",group:"mood",curve:.32,sat:.82,warm:.16,lift:.16,vignette:.2,grain:.012,strength:1}),E({id:"moody",name:"情绪暗调",hint:"整体压暗、留一点暖，适合夜色和人像",group:"mood",subject:.3,bg:.35,curve:.5,sat:.92,warm:.05,vignette:.3,lift:-.08,roll:.25,grain:.015,strength:1})];function Bt(e){return rt.find(a=>a.id===e)??rt[0]}function dt(e,a,t){if(!e||e.length!==a*t)return null;const r=new Float32Array(a*t),n=3,o=new Float32Array(a*t);for(let u=0;u<t;u++){let g=0;const c=u*a;for(let s=-n;s<=n;s++)g+=e[c+Math.min(a-1,Math.max(0,s))]/255;for(let s=0;s<a;s++){o[c+s]=g/(2*n+1);const x=Math.max(0,Math.min(a-1,s-n)),i=Math.max(0,Math.min(a-1,s+n+1));g+=(e[c+i]-e[c+x])/255}}for(let u=0;u<a;u++){let g=0;for(let c=-n;c<=n;c++)g+=o[Math.min(t-1,Math.max(0,c))*a+u]/(2*n+1);for(let c=0;c<t;c++){r[c*a+u]=g;const s=Math.max(0,c-n),x=Math.min(t-1,c+n+1);g+=o[x*a+u]/(2*n+1)-o[s*a+u]/(2*n+1)}}return r}function Z(e,a){return a<=0?e:e+Math.sin((e-.5)*Math.PI)*(e-.5)*a*.9}function I(e,a,t){const r=Math.max(0,Math.min(1,(t-e)/(a-e)));return r*r*(3-2*r)}function Ht(e,a,t,r,n){if(n.strength<=0)return;const o=dt(r,a,t),u=a/2,g=t/2,c=Math.hypot(u,g),s=Math.max(0,Math.min(1,n.strength)),x=n.exposure??1;for(let i=0;i<t;i++)for(let m=0;m<a;m++){const h=(i*a+m)*4;if(e[h+3]===0)continue;let l=e[h]/255*x,f=e[h+1]/255*x,p=e[h+2]/255*x;const L=o?Math.min(1,o[i*a+m]):0,M=1-L;if(n.subject>0&&L>0){const v=1+n.subject*L*.32*(1-I(.45,.95,.299*l+.587*f+.114*p));l*=v,f*=v,p*=v}if(n.bg>0&&o){const v=1-n.bg*I(0,.75,M)*.88;l*=v,f*=v,p*=v;const d=.299*l+.587*f+.114*p,b=n.bg*M*.35;l+=(d-l)*b,f+=(d-f)*b,p+=(d-p)*b}const T=.299*l+.587*f+.114*p;if(n.lift!==0){const v=n.lift*(1-I(0,.6,T));l+=v,f+=v,p+=v}if(n.roll>0){const v=1-n.roll*I(.55,1,T)*.45;l*=v,f*=v,p*=v}if(n.curve>0&&(l=Z(l,n.curve),f=Z(f,n.curve),p=Z(p,n.curve)),n.warm!==0&&(l+=n.warm*.07,p-=n.warm*.07),n.sat!==1){const v=.299*l+.587*f+.114*p;l=v+(l-v)*n.sat,f=v+(f-v)*n.sat,p=v+(p-v)*n.sat}if(n.rim>0&&o){const v=Math.max(0,Math.min(1,I(.3,.5,L)*(1-I(.5,.8,L))));if(v>0){const d=n.rim*v*.22;l+=d,f+=d,p+=d}}if(n.vignette>0){const v=Math.hypot(m-u,i-g)/c,d=1-n.vignette*I(.45,1,v);l*=d,f*=d,p*=d}if(n.grain>0){const d=(((m*73856093^i*19349663)&1023)/1023-.5)*n.grain*.16;l+=d,f+=d,p+=d}e[h]=e[h]+(l*255-e[h])*s,e[h+1]=e[h+1]+(f*255-e[h+1])*s,e[h+2]=e[h+2]+(p*255-e[h+2])*s}}const C=e=>Math.max(0,Math.min(1,e));function Et(e){const t=Math.max(1,Math.round(e.height/e.width*160)),r=document.createElement("canvas");r.width=160,r.height=t;const n=r.getContext("2d",{willReadFrequently:!0});if(!n)return 0;n.drawImage(e.bitmap,0,0,160,t);const o=n.getImageData(0,0,160,t).data,u=new Float32Array(160*t);for(let s=0,x=0;s<o.length;s+=4,x++)u[x]=(.299*o[s]+.587*o[s+1]+.114*o[s+2])/255;let g=0,c=0;for(let s=1;s<t-1;s++)for(let x=1;x<159;x++){const i=s*160+x,m=-u[i-160-1]-2*u[i-1]-u[i+160-1]+u[i-160+1]+2*u[i+1]+u[i+160+1],h=-u[i-160-1]-2*u[i-160]-u[i-160+1]+u[i+160-1]+2*u[i+160]+u[i+160+1],l=Math.hypot(m,h);if(l<.12)continue;const f=Math.atan2(m,Math.abs(h)+1e-6)*180/Math.PI;Math.abs(f)>25||(g+=f*l,c+=l)}return c<1?0:Math.max(-20,Math.min(20,g/c))}function St(e,a){const t=[.3333333333333333,.6666666666666666],r=[1/3];let n=0;for(const o of t)for(const u of r){const g=Math.hypot((e-o)*1.2,a-u);n=Math.max(n,1-C(g/.28))}return n}async function It(e){let a=[];try{a=await st(e)}catch{a=[]}const t=Et(e),r=e.width,n=e.height,o=a[0]??null,u=o?(o.x+o.w/2)/r:.5,g=o?(o.y+o.h/2)/n:.5,c=o?o.h/n:0,s=o?o.y/n:0,x=o?St(u,g*1.05):.5,i=[];let m=100;o?(s<.04?(i.push({level:"bad",text:`头顶几乎贴边（${(s*100).toFixed(0)}%），容易显压抑`}),m-=18):s>.3?(i.push({level:"warn",text:`头顶空了 ${(s*100).toFixed(0)}%，剪一刀会更紧`}),m-=10):i.push({level:"ok",text:`头顶留白 ${(s*100).toFixed(0)}%，舒服`}),c>.72?(i.push({level:"warn",text:"脸太满，肩膀容易出画"}),m-=8):c<.1&&(i.push({level:"warn",text:`脸只占 ${(c*100).toFixed(0)}%，人太小`}),m-=12),x>.6?i.push({level:"ok",text:"脸基本落在三分位，构图稳"}):u>.44&&u<.56?(i.push({level:"warn",text:"人在正中间，稍微偏一点会更有故事感"}),m-=6):(i.push({level:"warn",text:"主体位置略偏，可以往三分线挪"}),m-=8),m+=x*20):(i.push({level:"bad",text:"没找到人脸：构图只能按整体画面判断"}),m-=30),Math.abs(t)>1.6?(i.push({level:Math.abs(t)>5?"bad":"warn",text:`画面斜了约 ${t.toFixed(1)}°，校正一下更专业`}),m-=Math.min(20,Math.abs(t)*2.5)):i.push({level:"ok",text:"水平基本正"});let h=null;if(o&&(s<.06||s>.24||x<.5)){const f=C(c*1.55),p=C(s+c/2-f/2-(.1-s)*.5),L=4/5;let M=f*L*(n/r);M=C(M);let T=C(u-M/2);const v=C(p);h={x:T,y:v,w:M,h:f},(h.w<.25||h.h<.25)&&(h=null)}return{faceCount:a.length,faceCx:u,faceCy:g,faceRatio:c,headroom:s,thirds:x,tilt:t,crop:h,tips:i,score:Math.max(0,Math.min(100,Math.round(m)))}}function Pt(e,a){const t=Math.round(a.x*e.width),r=Math.round(a.y*e.height),n=Math.max(16,Math.round(a.w*e.width)),o=Math.max(16,Math.round(a.h*e.height)),u=document.createElement("canvas");u.width=n,u.height=o;const g=u.getContext("2d");return g&&(g.imageSmoothingQuality="high",g.drawImage(e.bitmap,t,r,n,o,0,0,n,o)),u}function Nt(e,a){const t=a*Math.PI/180,r=Math.abs(Math.sin(t)),n=Math.abs(Math.cos(t)),o=Math.round(e.width*n+e.height*r),u=Math.round(e.width*r+e.height*n),g=document.createElement("canvas");g.width=o,g.height=u;const c=g.getContext("2d");return c&&(c.translate(o/2,u/2),c.rotate(t),c.drawImage(e.bitmap,-e.width/2,-e.height/2)),g}const Lt=`
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2((aPos.x + 1.0) * 0.5, 1.0 - (aPos.y + 1.0) * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,At=`
precision mediump float;
varying vec2 vUv;

uniform sampler2D uTex;
uniform sampler2D uLut;
uniform sampler2D uMask;
uniform float uHasMask;
uniform float uSatLut;

uniform float uStrength, uSubject, uBg, uRim, uCurve, uWarm, uSat, uVig, uLift, uRoll, uGrain;
uniform float uFlipX;
uniform float uDenoise;
uniform float uSharpen;
// WebGL1 的 GLSL ES 1.0 没有 textureSize()，纹理尺寸必须由 JS 传进来
uniform vec2 uTexSize;
uniform float uTint;
uniform float uHdr;
uniform float uHasLut3d;
uniform float uLut3dSize;
uniform float uLut3dAmount;
uniform sampler2D uLut3d;
uniform float uExp;   // 曝光倍率（EV → 2^ev）
uniform float uZoom;  // 数码变焦裁切，1 = 不裁

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

// ACES 风格的 filmic 曲线：亮部滚降自然，不再一刀切压
vec3 filmic(vec3 x, float strength) {
  vec3 a = x * (2.51 * x + 0.03);
  vec3 b = x * (2.43 * x + 0.59) + 0.14;
  return mix(x, clamp(a / b, 0.0, 1.0), strength);
}

// 肤色权重：色相落在橙红区、且有一定亮度时降低处理强度，避免把人调成塑料
float skinMask(vec3 c) {
  float mx = max(c.r, max(c.g, c.b));
  float mn = min(c.r, min(c.g, c.b));
  float sat = mx - mn;
  if (sat < 0.04) return 0.0;
  float hue = atan(c.g - c.b, c.r - c.g); // 近似色相
  float skin = smoothstep(-0.9, -0.3, hue) * (1.0 - smoothstep(0.9, 1.6, hue));
  float l = luma(c);
  return skin * smoothstep(0.12, 0.3, l) * (1.0 - smoothstep(0.85, 1.0, l)) * 0.75;
}

// 从 2D 图集里采样某个蓝层（三层之间手动插值）
vec3 lutSlice(vec2 rg, float slice, float N) {
  vec2 uv = vec2((rg.x * (N - 1.0) + 0.5) / N,
                 (slice * N + rg.y * (N - 1.0) + 0.5) / (N * N));
  return texture2D(uLut3d, uv).rgb;
}

void main() {
  vec2 uv = uFlipX > 0.5 ? vec2(1.0 - vUv.x, vUv.y) : vUv;
  // 数码变焦：只取中间一块，边缘由 CLAMP_TO_EDGE 兜住
  if (uZoom > 1.001) uv = (uv - 0.5) / uZoom + 0.5;
  vec3 src = texture2D(uTex, uv).rgb;

  // ---------- 0. 降噪：3x3 九点均值，按亮度加权（暗部噪点多，混得多）----------
  // 以前只采 4 邻域、系数也偏保守，暗光下噪点压不住；这里扩到 8 邻域并加强暗部落噪。
  if (uDenoise > 0.001) {
    vec2 px = vec2(1.0) / uTexSize;
    vec3 acc = src * 4.0;
    acc += texture2D(uTex, uv + vec2(px.x, 0.0)).rgb;
    acc += texture2D(uTex, uv - vec2(px.x, 0.0)).rgb;
    acc += texture2D(uTex, uv + vec2(0.0, px.y)).rgb;
    acc += texture2D(uTex, uv - vec2(0.0, px.y)).rgb;
    acc += texture2D(uTex, uv + px).rgb;
    acc += texture2D(uTex, uv - px).rgb;
    acc += texture2D(uTex, uv + vec2(px.x, -px.y)).rgb;
    acc += texture2D(uTex, uv + vec2(-px.x, px.y)).rgb;
    acc /= 12.0;
    float l = dot(src, vec3(0.299, 0.587, 0.114));
    float k = uDenoise * (1.0 - smoothstep(0.30, 0.78, l)) * 1.3;
    src = mix(src, acc, clamp(k, 0.0, 0.95));
  }

  // ---------- 1. 数据推算的 LUT（三通道各查一次表）----------
  vec3 c;
  c.r = texture2D(uLut, vec2(src.r, 0.5)).r;
  c.g = texture2D(uLut, vec2(src.g, 0.5)).g;
  c.b = texture2D(uLut, vec2(src.b, 0.5)).b;

  // LUT 里的饱和度
  float lg = luma(c);
  c = mix(vec3(lg), c, uSatLut);

  // ---------- 1.1 自定义 3D LUT ----------
  if (uHasLut3d > 0.5) {
    float N = uLut3dSize;
    vec3 cc = clamp(c, 0.0, 1.0);
    float bpos = cc.b * (N - 1.0);
    float b0 = floor(bpos);
    float b1 = min(b0 + 1.0, N - 1.0);
    vec3 s0 = lutSlice(cc.rg, b0, N);
    vec3 s1 = lutSlice(cc.rg, b1, N);
    vec3 lut = mix(s0, s1, bpos - b0);
    c = mix(c, lut, uLut3dAmount);
  }

  // ---------- 1.15 曝光补偿（EV）----------
  if (uExp != 1.0) c *= uExp;

  // ---------- 1.2 逆光 / HDR 压缩（小米那套「逆光之王」的思路）----------
  if (uHdr > 0.001) {
    float lh = dot(c, vec3(0.299, 0.587, 0.114));
    // 高光回收：亮部往 0.92 压，避免天空/窗口死白
    c *= 1.0 - uHdr * smoothstep(0.62, 1.0, lh) * 0.45;
    // 阴影提亮：暗部抬起来，同时保住对比
    c += uHdr * (1.0 - smoothstep(0.0, 0.55, lh)) * 0.16;
    // 局部对比（按亮度做 S 形），让提亮后不发灰
    c = c + (c - 0.5) * uHdr * 0.18 * (1.0 - smoothstep(0.55, 1.0, lh));
    // 逆光时人物容易偏灰：补一点饱和
    float lg3 = dot(c, vec3(0.299, 0.587, 0.114));
    c = mix(vec3(lg3), c, 1.0 + uHdr * 0.12);
  }

  // ---------- 1.5 锐化（反锐化遮罩）：只给成片用，预览不开 ----------
  if (uSharpen > 0.001) {
    vec2 sp = vec2(1.0) / uTexSize;
    vec3 blur =
      (texture2D(uTex, uv + vec2(sp.x, 0.0)).rgb +
       texture2D(uTex, uv - vec2(sp.x, 0.0)).rgb +
       texture2D(uTex, uv + vec2(0.0, sp.y)).rgb +
       texture2D(uTex, uv - vec2(0.0, sp.y)).rgb) * 0.25;
    c += (c - blur) * uSharpen * 1.6;
  }

  // ---------- 2. 主体权重（3x3 采样，把蒙版边缘揉软）----------
  float t = 0.0;
  if (uHasMask > 0.5) {
    // 蒙版是低分辨率纹理（GPU 双线性放大），按「画面像素」而不是「蒙版像素」
    // 取邻域，边缘过渡才不会被放大成大块光晕。
    vec2 px = vec2(1.0) / uTexSize;
    t += texture2D(uMask, uv).a;
    t += texture2D(uMask, uv + vec2(px.x, 0.0)).a;
    t += texture2D(uMask, uv - vec2(px.x, 0.0)).a;
    t += texture2D(uMask, uv + vec2(0.0, px.y)).a;
    t += texture2D(uMask, uv - vec2(0.0, px.y)).a;
    t += texture2D(uMask, uv + px).a;
    t += texture2D(uMask, uv - px).a;
    t += texture2D(uMask, uv + vec2(px.x, -px.y)).a;
    t += texture2D(uMask, uv + vec2(-px.x, px.y)).a;
    t /= 9.0;
  }
  float bgT = 1.0 - t;

  // ---------- 3. 主体提亮 / 背景压暗 ----------
  float l0 = luma(c);
  if (uSubject > 0.0 && t > 0.0) {
    float k = 1.0 + uSubject * t * 0.32 * (1.0 - smoothstep(0.45, 0.95, l0));
    c *= k;
  }
  if (uBg > 0.0 && uHasMask > 0.5) {
    float k = 1.0 - uBg * smoothstep(0.0, 0.75, bgT) * 0.88;
    c *= k;
    float g2 = luma(c);
    c = mix(c, vec3(g2), uBg * smoothstep(0.0, 0.75, bgT) * 0.35);
  }

  // ---------- 4. 阴影抬升 / 高光滚降 ----------
  float l1 = luma(c);
  if (uLift != 0.0) c += uLift * (1.0 - smoothstep(0.0, 0.6, l1));
  if (uRoll > 0.0) c *= 1.0 - uRoll * smoothstep(0.55, 1.0, l1) * 0.45;

  // ---------- 5. filmic 曲线（比线性 S 曲线自然）----------
  float skin0 = skinMask(c);
  if (uCurve > 0.0) {
    c = filmic(c, uCurve * 0.85);
    // 微对比：围绕中灰做一点点，让画面"立"起来
    c = 0.5 + (c - 0.5) * (1.0 + uCurve * 0.22 * (1.0 - skin0));
  }

  // ---------- 6. 暖调 / 饱和（vibrance：高饱和处少加，肤色保护）----------
  c.r += uWarm * 0.07;
  c.b -= uWarm * 0.07;
  c.g += uTint * 0.05;
  c.b -= uTint * 0.04;
  float lg2 = luma(c);
  vec3 gray = vec3(lg2);
  float satNow = distance(c, gray);
  // 已经很艳的地方不再猛加，避免溢出
  float vib = uSat * (1.0 - smoothstep(0.25, 0.7, satNow) * 0.55);
  vib = mix(vib, 1.0, skin0 * 0.6);
  c = mix(gray, c, vib);

  // ---------- 7. 轮廓光 ----------
  if (uRim > 0.0 && uHasMask > 0.5) {
    float edge = smoothstep(0.3, 0.5, t) * (1.0 - smoothstep(0.5, 0.8, t));
    c += uRim * edge * 0.22;
  }

  // ---------- 8. 暗角 ----------
  if (uVig > 0.0) {
    float d = distance(uv, vec2(0.5));
    c *= 1.0 - uVig * smoothstep(0.45, 1.0, d * 1.15);
  }

  // ---------- 9. 颗粒 ----------
  if (uGrain > 0.0) {
    float n = hash(uv * vec2(1920.0, 1080.0)) - 0.5;
    c += n * uGrain * 0.16;
  }

  c = mix(src, c, clamp(uStrength, 0.0, 1.0));
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;class Wt{constructor(a){this.uni={},this.hasMask=!1,this.lastMask=null,this.lastLut=null,this.lastLut3d=null,this.canvas=a??document.createElement("canvas");const t=this.canvas.getContext("webgl",{alpha:!1,antialias:!1,preserveDrawingBuffer:!0});if(!t)throw new Error("浏览器没开 WebGL，调色只能用降级模式");this.gl=t;const r=(s,x)=>{const i=t.createShader(s);if(t.shaderSource(i,x),t.compileShader(i),!t.getShaderParameter(i,t.COMPILE_STATUS))throw new Error("着色器编译失败："+(t.getShaderInfoLog(i)||""));return i},n=t.createProgram();if(t.attachShader(n,r(t.VERTEX_SHADER,Lt)),t.attachShader(n,r(t.FRAGMENT_SHADER,At)),t.linkProgram(n),!t.getProgramParameter(n,t.LINK_STATUS))throw new Error("着色器链接失败："+(t.getProgramInfoLog(n)||""));this.program=n,t.useProgram(n);const o=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,o),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),t.STATIC_DRAW);const u=t.getAttribLocation(n,"aPos");t.enableVertexAttribArray(u),t.vertexAttribPointer(u,2,t.FLOAT,!1,0,0);const g=s=>{const x=t.createTexture();return t.activeTexture(t.TEXTURE0+s),t.bindTexture(t.TEXTURE_2D,x),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),x};this.tex=g(0),this.lutTex=g(1),this.maskTex=g(2),this.lut3dTex=g(3);for(const s of["uTex","uLut","uMask","uHasMask","uSatLut","uStrength","uSubject","uBg","uRim","uCurve","uWarm","uSat","uVig","uLift","uRoll","uGrain","uFlipX","uDenoise","uSharpen","uTint","uHdr","uHasLut3d","uLut3dSize","uLut3dAmount","uLut3d","uTexSize","uExp","uZoom"])this.uni[s]=t.getUniformLocation(n,s);t.uniform1i(this.uni.uTex,0),t.uniform1i(this.uni.uLut,1),t.uniform1i(this.uni.uMask,2),t.uniform1i(this.uni.uLut3d,3),t.uniform1f(this.uni.uHasLut3d,0);const c=new Uint8Array(256*4);for(let s=0;s<256;s++)c[s*4]=s,c[s*4+1]=s,c[s*4+2]=s,c[s*4+3]=255;this.setLutRaw(c)}isLost(){return this.gl.isContextLost()}maskActive(){return this.hasMask}setLutRaw(a){const t=this.gl;t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,this.lutTex),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,256,1,0,t.RGBA,t.UNSIGNED_BYTE,a)}setLut(a){if(this.lastLut===a)return;this.lastLut=a;const t=new Uint8Array(256*4);for(let r=0;r<256;r++)t[r*4]=a.r[r],t[r*4+1]=a.g[r],t[r*4+2]=a.b[r],t[r*4+3]=255;this.setLutRaw(t)}setMask(a,t,r){const n=this.gl;if(!a||a.length!==t*r){this.hasMask=!1,this.lastMask=null;return}if(this.lastMask===a&&this.hasMask)return;this.lastMask=a;const o=new Uint8Array(t*r*4);for(let u=0;u<t*r;u++)o[u*4+3]=a[u],o[u*4]=255,o[u*4+1]=255,o[u*4+2]=255;n.activeTexture(n.TEXTURE2),n.bindTexture(n.TEXTURE_2D,this.maskTex),n.texImage2D(n.TEXTURE_2D,0,n.RGBA,t,r,0,n.RGBA,n.UNSIGNED_BYTE,o),this.hasMask=!0}setLut3d(a,t){const r=this.gl;if(!a){r.uniform1f(this.uni.uHasLut3d,0),this.lastLut3d=null;return}if(this.lastLut3d===a.pixels){r.uniform1f(this.uni.uHasLut3d,1),r.uniform1f(this.uni.uLut3dSize,t);return}this.lastLut3d=a.pixels,r.activeTexture(r.TEXTURE3),r.bindTexture(r.TEXTURE_2D,this.lut3dTex),r.pixelStorei(r.UNPACK_ALIGNMENT,1),r.texImage2D(r.TEXTURE_2D,0,r.RGBA,a.width,a.height,0,r.RGBA,r.UNSIGNED_BYTE,a.pixels),r.uniform1f(this.uni.uHasLut3d,1),r.uniform1f(this.uni.uLut3dSize,t)}setLut3dAmount(a){this.gl.uniform1f(this.uni.uLut3dAmount,Math.max(0,Math.min(1,a)))}render(a,t,r,n,o,u=!1,g=0,c=0,s=1,x=1){const i=this.gl;if(i.isContextLost())throw new Error("WebGL 上下文丢了");(this.canvas.width!==t||this.canvas.height!==r)&&(this.canvas.width=t,this.canvas.height=r),i.viewport(0,0,t,r),i.useProgram(this.program),i.uniform2f(this.uni.uTexSize,t,r),i.uniform1f(this.uni.uExp,s),i.uniform1f(this.uni.uZoom,x),i.activeTexture(i.TEXTURE0),i.bindTexture(i.TEXTURE_2D,this.tex),i.texImage2D(i.TEXTURE_2D,0,i.RGBA,i.RGBA,i.UNSIGNED_BYTE,a),this.setLut(n);const m=this.uni,h=o.strength>0;return i.uniform1f(m.uHasMask,this.hasMask&&h?1:0),i.uniform1f(m.uSatLut,n.saturation),i.uniform1f(m.uStrength,h?o.strength:1),i.uniform1f(m.uSubject,h?o.subject:0),i.uniform1f(m.uBg,h?o.bg:0),i.uniform1f(m.uRim,h?o.rim:0),i.uniform1f(m.uCurve,h?o.curve:0),i.uniform1f(m.uWarm,h?o.warm:0),i.uniform1f(m.uSat,h?o.sat:1),i.uniform1f(m.uVig,h?o.vignette:0),i.uniform1f(m.uLift,h?o.lift:0),i.uniform1f(m.uRoll,h?o.roll:0),i.uniform1f(m.uGrain,h?o.grain:0),i.uniform1f(m.uFlipX,u?1:0),i.uniform1f(m.uDenoise,h?o.denoise??0:0),i.uniform1f(m.uSharpen,g),i.uniform1f(m.uTint,h?o.tint??0:0),i.uniform1f(m.uHdr,c),i.drawArrays(i.TRIANGLE_STRIP,0,4),this.canvas}toBlob(a,t){return new Promise((r,n)=>{this.canvas.toBlob(o=>o?r(o):n(new Error("导出失败")),a,t)})}dispose(){this.gl.isContextLost()||this.gl.getExtension("WEBGL_lose_context")?.loseContext()}}export{wt as D,rt as L,Wt as P,Ut as a,_t as b,Gt as c,Dt as d,Ht as e,Bt as f,yt as g,It as h,kt as i,bt as j,Pt as k,Nt as r};
