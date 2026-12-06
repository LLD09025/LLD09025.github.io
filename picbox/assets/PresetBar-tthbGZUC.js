import{b as lt}from"./segment-8a1FZyQh.js";import{r as F,j as A,t as B}from"./index-BaVv0dBS.js";import{l as ht,s as mt,d as ft,r as gt,e as xt,i as pt}from"./userPresets-SLz1hsVf.js";const tt=.2126,et=.7152,nt=.0722,O=1e-5,vt=5e5,Mt=.45,it=.03,dt=.19,Y=.5,bt=[.46,.54],Tt=.05,ot=1.5,Et=.88,St=1.28,Lt=.96,At=1.07,j=.85,W=1.18,Rt=16e6,wt=8192,It={exposure:0,contrast:0,saturation:0,temperature:0},R=(e,a,t)=>e<a?a:e>t?t:e,y=e=>e<0?0:e>1?1:e;function H(e,a,t){if(!(a>0))return 0;const r=y(t)*a;let n=0;for(let i=0;i<e.length;i++)if(n+=e[i],n>=r)return(i+.5)/e.length;return(e.length-.5)/e.length}function Ht(e,a=vt){const{width:t,height:r,data:n}=e,i=Math.max(1,t*r),c=Math.max(1,Math.round(Math.sqrt(i/Math.max(1,a)))),g=new Uint32Array(256),u=new Uint32Array(256),o=new Uint32Array(256),p=new Uint32Array(256),s=new Float64Array(256),m=new Float64Array(256),l=new Float64Array(256),h=[0,0,0],x=[0,0,0];let f=0,d=0,M=0,b=0;for(let w=0;w<r;w+=c){const D=w*t*4;for(let _=0;_<t;_+=c){const U=D+_*4;if(n[U+3]<8)continue;const G=n[U]/255,C=n[U+1]/255,P=n[U+2]/255;g[n[U]]++,u[n[U+1]]++,o[n[U+2]]++,h[0]+=G,h[1]+=C,h[2]+=P,x[0]+=G*G,x[1]+=C*C,x[2]+=P*P;const q=tt*G+et*C+nt*P;f+=q,d+=q*q;const V=Math.min(255,Math.max(0,Math.round(q*255)));p[V]++,s[V]+=G,m[V]+=C,l[V]+=P,M+=Math.max(G,C,P)-Math.min(G,C,P),b++}}const v=Math.max(1,b),E=[0,1,2].map(w=>{const D=h[w]/v,_=Math.sqrt(Math.max(0,x[w]/v-D*D));return{hist:[g,u,o][w],mean:D,std:_}}),T=f/v,L=Math.sqrt(Math.max(0,d/v-T*T)),N=H(p,b,.5),k=H(p,b,.01),Z=H(p,b,.99),K=H(p,b,1-it),z=Math.max(1,Math.round(b*it));let $=z,at=0,st=0,rt=0;for(let w=255;w>=0&&$>0;w--){const D=p[w];if(!D)continue;const _=Math.min(D,$);at+=s[w]/D*_,st+=m[w]/D*_,rt+=l[w]/D*_,$-=_}const J=Math.max(1,z-$),ut=[at/J,st/J,rt/J];return{width:t,height:r,sampled:b,channels:E,lumaHist:p,lumaMean:T,lumaStd:L,medianLuma:N,p01:k,p99:Z,avgChroma:M/v,highlight:ut,highlightThreshold:K,lumaBinR:s,lumaBinG:m,lumaBinB:l}}function yt(e){const[a,t,r]=e.channels,n=Math.max(a.mean,O),i=Math.max(t.mean,O),c=Math.max(r.mean,O),g=R(i/n,j,W),u=R(i/c,j,W),o=[1+(g-1)*Y,1,1+(u-1)*Y],[p,s,m]=e.highlight,l=Math.max(s,O),h=[1+(R(p/l,j,W)-1)*Y,1,1+(R(m/l,j,W)-1)*Y],x=Math.max(...e.highlight)-Math.min(...e.highlight),f=y((e.avgChroma-x)/Math.max(e.avgChroma,.05)),d=Math.max(Math.abs(h[0]-1),Math.abs(h[2]-1));let M=Mt*(.5+f);d>.6&&(M=Math.min(M,.25)),M=R(M,.1,.8);const b=1-M,v=[R(b*o[0]+M*h[0],j,W),1,R(b*o[2]+M*h[2],j,W)];return{grayWorld:o,highlightGain:h,gains:v,highlightWeight:M}}function jt(e,a){const{grayWorld:t,highlightGain:r,gains:n,highlightWeight:i}=yt(e),c=new Float64Array(256);let g=0;for(let T=0;T<256;T++){const L=e.lumaHist[T];if(!L)continue;const N=e.lumaBinR[T]/L*n[0],k=e.lumaBinG[T]/L,Z=e.lumaBinB[T]/L*n[2],K=tt*N+et*k+nt*Z,z=Math.min(255,Math.max(0,Math.round(K*255)));c[z]+=L,g+=L}const u=H(c,g,.5),o=H(c,g,.01),p=H(c,g,.99),m=.006+Math.max(0,p-o)*Tt;let l=y(o-m),h=y(p+m);if(h-l<.02){const T=(l+h)/2;l=y(T-.1),h=y(T+.1)}let x=1/Math.max(h-l,O);if(x>ot){const T=(l+h)/2;x=ot,l=y(T-.5/x),h=y(T+.5/x)}const f=y((u-l)*x),[d,M]=bt,b=R(.5+(.5-f)*.3,d,M),v=R(Math.log(Math.max(f,.02))/Math.log(b),Et,St),E=R(dt/Math.max(e.avgChroma,.03),Lt,At);return{stats:e,refStats:a,gains:n,grayWorld:t,highlightGain:r,highlightWeight:i,gamma:v,targetLuma:b,medianLuma:e.medianLuma,medianAfterWb:u,p01:e.p01,p99:e.p99,contrastLo:l,contrastHi:h,contrastScale:x,saturation:E,avgChroma:e.avgChroma}}function Dt(e){return{exposureEv:R(e.exposure,-100,100)/100*.6,contrastScale:1+R(e.contrast,-100,100)/100*.6,saturationScale:1+R(e.saturation,-100,100)/100*.6,temperature:R(e.temperature,-100,100)/100}}function Wt(e,a){const t=Math.max(0,Math.min(1,a));if(t>=.999)return e;const r=(n,i)=>i+(n-i)*t;return{...e,gains:[r(e.gains[0],1),1,r(e.gains[2],1)],gamma:r(e.gamma,1),contrastLo:r(e.contrastLo,0),contrastHi:r(e.contrastHi,1),contrastScale:r(e.contrastScale,1),saturation:r(e.saturation,1)}}function Xt(e,a){const{exposureEv:t,contrastScale:r,saturationScale:n,temperature:i}=Dt(a),c=Math.pow(2,t),g=[1+.16*i,1+.02*i,1-.14*i],u=R(e.saturation*n,.1,2.4),o=[];for(let m=0;m<3;m++){const l=new Float32Array(256);for(let h=0;h<256;h++){let x=h/255;x*=e.gains[m],x=y((x-e.contrastLo)*e.contrastScale),x=Math.pow(x,1/e.gamma),x*=c*g[m],x=.5+(x-.5)*r,l[h]=y(x)}o.push(l)}const p=e.refStats;if(p){const m=[e.stats.channels[0].hist,e.stats.channels[1].hist,e.stats.channels[2].hist],l=Math.max(1,e.stats.sampled);for(let h=0;h<3;h++){const x=o[h],f=m[h];let d=0,M=0;for(let L=0;L<256;L++){const N=f[L];if(!N)continue;const k=x[L];d+=k*N,M+=k*k*N}const b=d/l,v=Math.sqrt(Math.max(0,M/l-b*b)),E=p.channels[h].mean,T=p.channels[h].std;if(!(v<.01||T<1e-4))for(let L=0;L<256;L++)x[L]=y((x[L]-b)/v*T+E)}}const s=m=>{const l=new Uint8ClampedArray(256);for(let h=0;h<256;h++)l[h]=Math.round(y(m[h])*255);return l};return{r:s(o[0]),g:s(o[1]),b:s(o[2]),saturation:u}}function Ft(e,a,t=0,r=e.length/4){const{r:n,g:i,b:c,saturation:g}=a;let u=Math.max(0,Math.floor(t))*4;const o=Math.min(e.length,Math.ceil(r)*4);if(g===1){for(;u<o;u+=4)e[u]=n[e[u]],e[u+1]=i[e[u+1]],e[u+2]=c[e[u+2]];return}const p=1-g;for(;u<o;u+=4){const s=n[e[u]],m=i[e[u+1]],l=c[e[u+2]],h=tt*s+et*m+nt*l;e[u]=h*p+s*g,e[u+1]=h*p+m*g,e[u+2]=h*p+l*g}}function Ot(e,a){const t=Math.max(1,e*a),r=Math.sqrt(Rt/t),n=wt/Math.max(e,a);return Math.min(1,r,n)}const S=e=>({subject:0,bg:0,rim:0,curve:.35,sat:1,warm:0,vignette:0,lift:0,roll:0,grain:0,strength:1,...e}),ct=[S({id:"none",name:"不改",hint:"只用数据推算的结果",group:"clean",strength:0,curve:0}),S({id:"leica-classic",name:"徕卡经典",hint:"暗部压沉、中间调厚实、绿色微冷，像 M 系直出",group:"leica",curve:.52,sat:.94,warm:.035,vignette:.2,lift:-.05,roll:.22,grain:.01,strength:1}),S({id:"leica-vivid",name:"徕卡鲜艳",hint:"饱和度上来但不刺眼，红色有厚度",group:"leica",curve:.42,sat:1.08,warm:.05,vignette:.14,lift:.02,roll:.18,grain:.008,strength:1}),S({id:"leica-mono",name:"徕卡黑白",hint:"黑白里保留层次，不是死灰一片",group:"leica",curve:.6,sat:0,vignette:.22,lift:-.04,roll:.16,grain:.012,strength:1}),S({id:"leica-night",name:"徕卡夜",hint:"夜景专用：压噪、保高光、暗部留一点蓝",group:"leica",curve:.45,sat:.98,warm:-.02,vignette:.24,lift:.04,roll:.3,grain:.008,denoise:.4,strength:1}),S({id:"pop",name:"主体提亮",hint:"背景压暗、人物提亮，人一下从画面里跳出来",group:"portrait",subject:.45,bg:.72,rim:.16,curve:.38,sat:1.02,vignette:.16,lift:-.02,strength:.95}),S({id:"pop-hard",name:"背景压黑",hint:"背景几乎压到黑，只留人物，海报感",group:"portrait",subject:.5,bg:.92,rim:.2,curve:.48,sat:1.05,warm:.04,vignette:.26,lift:-.06,roll:.18,grain:.02,strength:1}),S({id:"studio",name:"棚拍人像",hint:"干净的亮人物 + 柔和背景，像补了反光板",group:"portrait",subject:.4,bg:.24,rim:.14,curve:.22,sat:.99,warm:.03,lift:.1,roll:.22,strength:.9}),S({id:"rim",name:"轮廓光",hint:"人物边缘一圈亮，背景压沉，电影海报常用",group:"portrait",subject:.3,bg:.86,rim:.5,curve:.45,sat:1.02,warm:-.04,vignette:.22,lift:-.06,grain:.02,strength:1}),S({id:"backlight",name:"逆光救回",hint:"背景高光滚降、人物脸提亮，欠曝的人像能救",group:"portrait",subject:.7,bg:.12,rim:.15,curve:.2,sat:1.02,warm:.05,lift:.12,roll:.45,strength:1}),S({id:"cine",name:"电影感",hint:"低饱和、压黑位、高光滚降，稳",group:"cinema",curve:.48,sat:.94,warm:-.02,vignette:.2,lift:.02,roll:.3,grain:.03,strength:1}),S({id:"teal",name:"青橙",hint:"阴影走青、高光走橙，好莱坞那味",group:"cinema",curve:.44,sat:1.04,warm:.06,vignette:.22,lift:.03,roll:.26,grain:.025,strength:1}),S({id:"noir",name:"黑白电影",hint:"彻底去色 + 强对比 + 明显的颗粒",group:"cinema",curve:.75,sat:0,vignette:.34,lift:-.12,grain:.012,strength:1}),S({id:"noir-subject",name:"黑白 + 人物",hint:"黑白底子，只把人物提出来提亮",group:"cinema",subject:.4,bg:.5,rim:.3,curve:.6,sat:0,vignette:.26,lift:-.08,grain:.02,strength:1}),S({id:"clean",name:"干净通透",hint:"提亮中间调、去掉灰雾，适合日常",group:"clean",curve:.24,sat:1.03,lift:.1,roll:.16,strength:.9}),S({id:"fresh",name:"日系清透",hint:"偏亮、低反差、微冷，空气感",group:"clean",curve:.18,sat:.96,warm:-.06,lift:.14,roll:.18,strength:.9}),S({id:"film",name:"胶片",hint:"褪色、绿阴影、颗粒",group:"clean",curve:.3,sat:.9,warm:.05,lift:.14,vignette:.12,grain:.045,roll:.2,strength:1}),S({id:"cyber",name:"赛博霓虹",hint:"品红配青，夜街和招牌最合适",group:"mood",curve:.5,sat:1.25,warm:-.03,vignette:.28,lift:.05,roll:.25,grain:.012,strength:1}),S({id:"gold",name:"黑金夜景",hint:"暗部压死、高光出金，城市夜景",group:"mood",curve:.65,sat:1.06,warm:.1,vignette:.32,lift:-.14,roll:.3,grain:.015,strength:1}),S({id:"vintage",name:"复古暖调",hint:"发黄、褪色，像老照片",group:"mood",curve:.32,sat:.82,warm:.16,lift:.16,vignette:.2,grain:.012,strength:1}),S({id:"moody",name:"情绪暗调",hint:"整体压暗、留一点暖，适合夜色和人像",group:"mood",subject:.3,bg:.35,curve:.5,sat:.92,warm:.05,vignette:.3,lift:-.08,roll:.25,grain:.015,strength:1})];function zt(e){return ct.find(a=>a.id===e)??ct[0]}function _t(e,a,t){if(!e||e.length!==a*t)return null;const r=new Float32Array(a*t),n=3,i=new Float32Array(a*t);for(let c=0;c<t;c++){let g=0;const u=c*a;for(let o=-n;o<=n;o++)g+=e[u+Math.min(a-1,Math.max(0,o))]/255;for(let o=0;o<a;o++){i[u+o]=g/(2*n+1);const p=Math.max(0,Math.min(a-1,o-n)),s=Math.max(0,Math.min(a-1,o+n+1));g+=(e[u+s]-e[u+p])/255}}for(let c=0;c<a;c++){let g=0;for(let u=-n;u<=n;u++)g+=i[Math.min(t-1,Math.max(0,u))*a+c]/(2*n+1);for(let u=0;u<t;u++){r[u*a+c]=g;const o=Math.max(0,u-n),p=Math.min(t-1,u+n+1);g+=i[p*a+c]/(2*n+1)-i[o*a+c]/(2*n+1)}}return r}function Q(e,a){return a<=0?e:e+Math.sin((e-.5)*Math.PI)*(e-.5)*a*.9}function I(e,a,t){const r=Math.max(0,Math.min(1,(t-e)/(a-e)));return r*r*(3-2*r)}function $t(e,a,t,r,n){if(n.strength<=0)return;const i=_t(r,a,t),c=a/2,g=t/2,u=Math.hypot(c,g),o=Math.max(0,Math.min(1,n.strength)),p=n.exposure??1;for(let s=0;s<t;s++)for(let m=0;m<a;m++){const l=(s*a+m)*4;if(e[l+3]===0)continue;let h=e[l]/255*p,x=e[l+1]/255*p,f=e[l+2]/255*p;const d=i?Math.min(1,i[s*a+m]):0,M=1-d;if(n.subject>0&&d>0){const v=1+n.subject*d*.32*(1-I(.45,.95,.299*h+.587*x+.114*f));h*=v,x*=v,f*=v}if(n.bg>0&&i){const v=1-n.bg*I(0,.75,M)*.88;h*=v,x*=v,f*=v;const E=.299*h+.587*x+.114*f,T=n.bg*M*.35;h+=(E-h)*T,x+=(E-x)*T,f+=(E-f)*T}const b=.299*h+.587*x+.114*f;if(n.lift!==0){const v=n.lift*(1-I(0,.6,b));h+=v,x+=v,f+=v}if(n.roll>0){const v=1-n.roll*I(.55,1,b)*.45;h*=v,x*=v,f*=v}if(n.curve>0&&(h=Q(h,n.curve),x=Q(x,n.curve),f=Q(f,n.curve)),n.warm!==0&&(h+=n.warm*.07,f-=n.warm*.07),n.sat!==1){const v=.299*h+.587*x+.114*f;h=v+(h-v)*n.sat,x=v+(x-v)*n.sat,f=v+(f-v)*n.sat}if(n.rim>0&&i){const v=Math.max(0,Math.min(1,I(.3,.5,d)*(1-I(.5,.8,d))));if(v>0){const E=n.rim*v*.22;h+=E,x+=E,f+=E}}if(n.vignette>0){const v=Math.hypot(m-c,s-g)/u,E=1-n.vignette*I(.45,1,v);h*=E,x*=E,f*=E}if(n.grain>0){const E=(((m*73856093^s*19349663)&1023)/1023-.5)*n.grain*.16;h+=E,x+=E,f+=E}e[l]=e[l]+(h*255-e[l])*o,e[l+1]=e[l+1]+(x*255-e[l+1])*o,e[l+2]=e[l+2]+(f*255-e[l+2])*o}}const X=e=>Math.max(0,Math.min(1,e));function Ut(e){const t=Math.max(1,Math.round(e.height/e.width*160)),r=document.createElement("canvas");r.width=160,r.height=t;const n=r.getContext("2d",{willReadFrequently:!0});if(!n)return 0;n.drawImage(e.bitmap,0,0,160,t);const i=n.getImageData(0,0,160,t).data,c=new Float32Array(160*t);for(let o=0,p=0;o<i.length;o+=4,p++)c[p]=(.299*i[o]+.587*i[o+1]+.114*i[o+2])/255;let g=0,u=0;for(let o=1;o<t-1;o++)for(let p=1;p<159;p++){const s=o*160+p,m=-c[s-160-1]-2*c[s-1]-c[s+160-1]+c[s-160+1]+2*c[s+1]+c[s+160+1],l=-c[s-160-1]-2*c[s-160]-c[s-160+1]+c[s+160-1]+2*c[s+160]+c[s+160+1],h=Math.hypot(m,l);if(h<.12)continue;const x=Math.atan2(m,Math.abs(l)+1e-6)*180/Math.PI;Math.abs(x)>25||(g+=x*h,u+=h)}return u<1?0:Math.max(-20,Math.min(20,g/u))}function Nt(e,a){const t=[.3333333333333333,.6666666666666666],r=[1/3];let n=0;for(const i of t)for(const c of r){const g=Math.hypot((e-i)*1.2,a-c);n=Math.max(n,1-X(g/.28))}return n}async function qt(e){let a=[];try{a=await lt(e)}catch{a=[]}const t=Ut(e),r=e.width,n=e.height,i=a[0]??null,c=i?(i.x+i.w/2)/r:.5,g=i?(i.y+i.h/2)/n:.5,u=i?i.h/n:0,o=i?i.y/n:0,p=i?Nt(c,g*1.05):.5,s=[];let m=100;i?(o<.04?(s.push({level:"bad",text:`头顶几乎贴边（${(o*100).toFixed(0)}%），容易显压抑`}),m-=18):o>.3?(s.push({level:"warn",text:`头顶空了 ${(o*100).toFixed(0)}%，剪一刀会更紧`}),m-=10):s.push({level:"ok",text:`头顶留白 ${(o*100).toFixed(0)}%，舒服`}),u>.72?(s.push({level:"warn",text:"脸太满，肩膀容易出画"}),m-=8):u<.1&&(s.push({level:"warn",text:`脸只占 ${(u*100).toFixed(0)}%，人太小`}),m-=12),p>.6?s.push({level:"ok",text:"脸基本落在三分位，构图稳"}):c>.44&&c<.56?(s.push({level:"warn",text:"人在正中间，稍微偏一点会更有故事感"}),m-=6):(s.push({level:"warn",text:"主体位置略偏，可以往三分线挪"}),m-=8),m+=p*20):(s.push({level:"bad",text:"没找到人脸：构图只能按整体画面判断"}),m-=30),Math.abs(t)>1.6?(s.push({level:Math.abs(t)>5?"bad":"warn",text:`画面斜了约 ${t.toFixed(1)}°，校正一下更专业`}),m-=Math.min(20,Math.abs(t)*2.5)):s.push({level:"ok",text:"水平基本正"});let l=null;if(i&&(o<.06||o>.24||p<.5)){const x=X(u*1.55),f=X(o+u/2-x/2-(.1-o)*.5),d=4/5;let M=x*d*(n/r);M=X(M);let b=X(c-M/2);const v=X(f);l={x:b,y:v,w:M,h:x},(l.w<.25||l.h<.25)&&(l=null)}return{faceCount:a.length,faceCx:c,faceCy:g,faceRatio:u,headroom:o,thirds:p,tilt:t,crop:l,tips:s,score:Math.max(0,Math.min(100,Math.round(m)))}}function Vt(e,a){const t=Math.round(a.x*e.width),r=Math.round(a.y*e.height),n=Math.max(16,Math.round(a.w*e.width)),i=Math.max(16,Math.round(a.h*e.height)),c=document.createElement("canvas");c.width=n,c.height=i;const g=c.getContext("2d");return g&&(g.imageSmoothingQuality="high",g.drawImage(e.bitmap,t,r,n,i,0,0,n,i)),c}function Yt(e,a){const t=a*Math.PI/180,r=Math.abs(Math.sin(t)),n=Math.abs(Math.cos(t)),i=Math.round(e.width*n+e.height*r),c=Math.round(e.width*r+e.height*n),g=document.createElement("canvas");g.width=i,g.height=c;const u=g.getContext("2d");return u&&(u.translate(i/2,c/2),u.rotate(t),u.drawImage(e.bitmap,-e.width/2,-e.height/2)),g}const kt=`
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2((aPos.x + 1.0) * 0.5, 1.0 - (aPos.y + 1.0) * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,Gt=`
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
}`;class Zt{constructor(a){this.uni={},this.hasMask=!1,this.lastMask=null,this.lastLut=null,this.lastLut3d=null,this.canvas=a??document.createElement("canvas");const t=this.canvas.getContext("webgl",{alpha:!1,antialias:!1,preserveDrawingBuffer:!0});if(!t)throw new Error("浏览器没开 WebGL，调色只能用降级模式");this.gl=t;const r=(o,p)=>{const s=t.createShader(o);if(t.shaderSource(s,p),t.compileShader(s),!t.getShaderParameter(s,t.COMPILE_STATUS))throw new Error("着色器编译失败："+(t.getShaderInfoLog(s)||""));return s},n=t.createProgram();if(t.attachShader(n,r(t.VERTEX_SHADER,kt)),t.attachShader(n,r(t.FRAGMENT_SHADER,Gt)),t.linkProgram(n),!t.getProgramParameter(n,t.LINK_STATUS))throw new Error("着色器链接失败："+(t.getProgramInfoLog(n)||""));this.program=n,t.useProgram(n);const i=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,i),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),t.STATIC_DRAW);const c=t.getAttribLocation(n,"aPos");t.enableVertexAttribArray(c),t.vertexAttribPointer(c,2,t.FLOAT,!1,0,0);const g=o=>{const p=t.createTexture();return t.activeTexture(t.TEXTURE0+o),t.bindTexture(t.TEXTURE_2D,p),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),p};this.tex=g(0),this.lutTex=g(1),this.maskTex=g(2),this.lut3dTex=g(3);for(const o of["uTex","uLut","uMask","uHasMask","uSatLut","uStrength","uSubject","uBg","uRim","uCurve","uWarm","uSat","uVig","uLift","uRoll","uGrain","uFlipX","uDenoise","uSharpen","uTint","uHdr","uHasLut3d","uLut3dSize","uLut3dAmount","uLut3d","uTexSize","uExp","uZoom"])this.uni[o]=t.getUniformLocation(n,o);t.uniform1i(this.uni.uTex,0),t.uniform1i(this.uni.uLut,1),t.uniform1i(this.uni.uMask,2),t.uniform1i(this.uni.uLut3d,3),t.uniform1f(this.uni.uHasLut3d,0);const u=new Uint8Array(256*4);for(let o=0;o<256;o++)u[o*4]=o,u[o*4+1]=o,u[o*4+2]=o,u[o*4+3]=255;this.setLutRaw(u)}isLost(){return this.gl.isContextLost()}maskActive(){return this.hasMask}setLutRaw(a){const t=this.gl;t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,this.lutTex),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,256,1,0,t.RGBA,t.UNSIGNED_BYTE,a)}setLut(a){if(this.lastLut===a)return;this.lastLut=a;const t=new Uint8Array(256*4);for(let r=0;r<256;r++)t[r*4]=a.r[r],t[r*4+1]=a.g[r],t[r*4+2]=a.b[r],t[r*4+3]=255;this.setLutRaw(t)}setMask(a,t,r){const n=this.gl;if(!a||a.length!==t*r){this.hasMask=!1,this.lastMask=null;return}if(this.lastMask===a&&this.hasMask)return;this.lastMask=a;const i=new Uint8Array(t*r*4);for(let c=0;c<t*r;c++)i[c*4+3]=a[c],i[c*4]=255,i[c*4+1]=255,i[c*4+2]=255;n.activeTexture(n.TEXTURE2),n.bindTexture(n.TEXTURE_2D,this.maskTex),n.texImage2D(n.TEXTURE_2D,0,n.RGBA,t,r,0,n.RGBA,n.UNSIGNED_BYTE,i),this.hasMask=!0}setLut3d(a,t){const r=this.gl;if(!a){r.uniform1f(this.uni.uHasLut3d,0),this.lastLut3d=null;return}if(this.lastLut3d===a.pixels){r.uniform1f(this.uni.uHasLut3d,1),r.uniform1f(this.uni.uLut3dSize,t);return}this.lastLut3d=a.pixels,r.activeTexture(r.TEXTURE3),r.bindTexture(r.TEXTURE_2D,this.lut3dTex),r.pixelStorei(r.UNPACK_ALIGNMENT,1),r.texImage2D(r.TEXTURE_2D,0,r.RGBA,a.width,a.height,0,r.RGBA,r.UNSIGNED_BYTE,a.pixels),r.uniform1f(this.uni.uHasLut3d,1),r.uniform1f(this.uni.uLut3dSize,t)}setLut3dAmount(a){this.gl.uniform1f(this.uni.uLut3dAmount,Math.max(0,Math.min(1,a)))}render(a,t,r,n,i,c=!1,g=0,u=0,o=1,p=1){const s=this.gl;if(s.isContextLost())throw new Error("WebGL 上下文丢了");(this.canvas.width!==t||this.canvas.height!==r)&&(this.canvas.width=t,this.canvas.height=r),s.viewport(0,0,t,r),s.useProgram(this.program),s.uniform2f(this.uni.uTexSize,t,r),s.uniform1f(this.uni.uExp,o),s.uniform1f(this.uni.uZoom,p),s.activeTexture(s.TEXTURE0),s.bindTexture(s.TEXTURE_2D,this.tex),s.texImage2D(s.TEXTURE_2D,0,s.RGBA,s.RGBA,s.UNSIGNED_BYTE,a),this.setLut(n);const m=this.uni,l=i.strength>0;return s.uniform1f(m.uHasMask,this.hasMask&&l?1:0),s.uniform1f(m.uSatLut,n.saturation),s.uniform1f(m.uStrength,l?i.strength:1),s.uniform1f(m.uSubject,l?i.subject:0),s.uniform1f(m.uBg,l?i.bg:0),s.uniform1f(m.uRim,l?i.rim:0),s.uniform1f(m.uCurve,l?i.curve:0),s.uniform1f(m.uWarm,l?i.warm:0),s.uniform1f(m.uSat,l?i.sat:1),s.uniform1f(m.uVig,l?i.vignette:0),s.uniform1f(m.uLift,l?i.lift:0),s.uniform1f(m.uRoll,l?i.roll:0),s.uniform1f(m.uGrain,l?i.grain:0),s.uniform1f(m.uFlipX,c?1:0),s.uniform1f(m.uDenoise,l?i.denoise??0:0),s.uniform1f(m.uSharpen,g),s.uniform1f(m.uTint,l?i.tint??0:0),s.uniform1f(m.uHdr,u),s.drawArrays(s.TRIANGLE_STRIP,0,4),this.canvas}toBlob(a,t){return new Promise((r,n)=>{this.canvas.toBlob(i=>i?r(i):n(new Error("导出失败")),a,t)})}dispose(){this.gl.isContextLost()||this.gl.getExtension("WEBGL_lose_context")?.loseContext()}}function Kt({kind:e,current:a,onApply:t,compact:r=!1}){const[n,i]=F.useState([]),[c,g]=F.useState(""),[u,o]=F.useState(!1),p=F.useCallback(()=>i(ht(e)),[e]);F.useEffect(()=>{p()},[p]);const s=()=>{if(!c.trim()){B("先给预设起个名字");return}mt(c,a,e),g(""),p(),o(!0),B(`已保存预设「${c.trim()}」`)},m=f=>{ft(f.id),p(),B(`已删除「${f.name}」`)},l=f=>{const d=window.prompt("改个名字",f.name);d&&(gt(f.id,d),p())},h=()=>{const f=xt(),d=new Blob([f],{type:"application/json"}),M=URL.createObjectURL(d),b=document.createElement("a");b.href=M,b.download="图匣-预设.json",b.click(),window.setTimeout(()=>URL.revokeObjectURL(M),2e3),B("已导出预设文件")},x=f=>{f.text().then(d=>{try{const M=pt(d);p(),B(`导入了 ${M} 个预设`)}catch(M){B(M instanceof Error?M.message:"导入失败")}})};return A.jsxs("div",{className:"upb"+(r?" upb-compact":""),children:[A.jsxs("div",{className:"upb-row",children:[A.jsx("input",{className:"upb-name",value:c,placeholder:"给这套参数起个名字",maxLength:20,onChange:f=>g(f.target.value),onKeyDown:f=>{f.key==="Enter"&&s()}}),A.jsx("button",{className:"rt-btn",onClick:s,children:"存为预设"}),A.jsxs("button",{className:"rt-btn"+(u?" on":""),onClick:()=>o(f=>!f),children:["我的预设 ",n.length?`(${n.length})`:""]})]}),u&&A.jsxs(A.Fragment,{children:[A.jsxs("div",{className:"upb-list",children:[n.length===0&&A.jsx("span",{className:"upb-empty",children:"还没有预设：调好参数后点「存为预设」"}),n.map(f=>A.jsxs("span",{className:"upb-chip",children:[A.jsx("button",{className:"upb-apply",onClick:()=>{t(f),B(`已套用「${f.name}」`)},onContextMenu:d=>{d.preventDefault(),l(f)},title:"点击套用",children:f.name}),A.jsx("button",{className:"upb-ren","aria-label":`重命名 ${f.name}`,onClick:()=>l(f),children:"✎"}),A.jsx("button",{className:"upb-del","aria-label":`删除 ${f.name}`,onClick:()=>m(f),children:"×"})]},f.id))]}),A.jsxs("div",{className:"upb-row upb-io",children:[A.jsx("button",{className:"rt-btn",onClick:h,children:"导出全部"}),A.jsxs("label",{className:"rt-btn upb-import",children:["导入",A.jsx("input",{type:"file",accept:"application/json,.json",onChange:f=>{const d=f.currentTarget.files?.[0];d&&x(d),f.currentTarget.value=""}})]}),A.jsx("span",{className:"upb-hint",children:"存在本机，换手机用导出/导入搬过去"})]})]})]})}export{It as D,ct as L,Zt as P,Xt as a,Wt as b,Ft as c,jt as d,$t as e,zt as f,Ht as g,qt as h,Ot as i,Dt as j,Kt as k,Vt as l,Yt as r};
