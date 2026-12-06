import{b as gt}from"./segment-8a1FZyQh.js";import{r as O,j as L,t as I}from"./index-BdUObPvU.js";const nt=.2126,at=.7152,rt=.0722,z=1e-5,xt=5e5,pt=.45,ct=.03,vt=.19,K=.5,dt=[.46,.54],Mt=.05,ut=1.5,bt=.88,Tt=1.28,St=.96,Et=1.07,j=.85,W=1.18,At=16e6,Lt=8192,Xt={exposure:0,contrast:0,saturation:0,temperature:0},y=(e,a,t)=>e<a?a:e>t?t:e,R=e=>e<0?0:e>1?1:e;function H(e,a,t){if(!(a>0))return 0;const r=R(t)*a;let n=0;for(let s=0;s<e.length;s++)if(n+=e[s],n>=r)return(s+.5)/e.length;return(e.length-.5)/e.length}function Ft(e,a=xt){const{width:t,height:r,data:n}=e,s=Math.max(1,t*r),o=Math.max(1,Math.round(Math.sqrt(s/Math.max(1,a)))),f=new Uint32Array(256),u=new Uint32Array(256),c=new Uint32Array(256),p=new Uint32Array(256),i=new Float64Array(256),m=new Float64Array(256),l=new Float64Array(256),h=[0,0,0],x=[0,0,0];let g=0,M=0,d=0,b=0;for(let w=0;w<r;w+=o){const D=w*t*4;for(let _=0;_<t;_+=o){const U=D+_*4;if(n[U+3]<8)continue;const G=n[U]/255,P=n[U+1]/255,C=n[U+2]/255;f[n[U]]++,u[n[U+1]]++,c[n[U+2]]++,h[0]+=G,h[1]+=P,h[2]+=C,x[0]+=G*G,x[1]+=P*P,x[2]+=C*C;const J=nt*G+at*P+rt*C;g+=J,M+=J*J;const Y=Math.min(255,Math.max(0,Math.round(J*255)));p[Y]++,i[Y]+=G,m[Y]+=P,l[Y]+=C,d+=Math.max(G,P,C)-Math.min(G,P,C),b++}}const v=Math.max(1,b),S=[0,1,2].map(w=>{const D=h[w]/v,_=Math.sqrt(Math.max(0,x[w]/v-D*D));return{hist:[f,u,c][w],mean:D,std:_}}),T=g/v,A=Math.sqrt(Math.max(0,M/v-T*T)),N=H(p,b,.5),k=H(p,b,.01),Z=H(p,b,.99),Q=H(p,b,1-ct),q=Math.max(1,Math.round(b*ct));let V=q,st=0,ot=0,it=0;for(let w=255;w>=0&&V>0;w--){const D=p[w];if(!D)continue;const _=Math.min(D,V);st+=i[w]/D*_,ot+=m[w]/D*_,it+=l[w]/D*_,V-=_}const tt=Math.max(1,q-V),ft=[st/tt,ot/tt,it/tt];return{width:t,height:r,sampled:b,channels:S,lumaHist:p,lumaMean:T,lumaStd:A,medianLuma:N,p01:k,p99:Z,avgChroma:d/v,highlight:ft,highlightThreshold:Q,lumaBinR:i,lumaBinG:m,lumaBinB:l}}function yt(e){const[a,t,r]=e.channels,n=Math.max(a.mean,z),s=Math.max(t.mean,z),o=Math.max(r.mean,z),f=y(s/n,j,W),u=y(s/o,j,W),c=[1+(f-1)*K,1,1+(u-1)*K],[p,i,m]=e.highlight,l=Math.max(i,z),h=[1+(y(p/l,j,W)-1)*K,1,1+(y(m/l,j,W)-1)*K],x=Math.max(...e.highlight)-Math.min(...e.highlight),g=R((e.avgChroma-x)/Math.max(e.avgChroma,.05)),M=Math.max(Math.abs(h[0]-1),Math.abs(h[2]-1));let d=pt*(.5+g);M>.6&&(d=Math.min(d,.25)),d=y(d,.1,.8);const b=1-d,v=[y(b*c[0]+d*h[0],j,W),1,y(b*c[2]+d*h[2],j,W)];return{grayWorld:c,highlightGain:h,gains:v,highlightWeight:d}}function Ot(e,a){const{grayWorld:t,highlightGain:r,gains:n,highlightWeight:s}=yt(e),o=new Float64Array(256);let f=0;for(let T=0;T<256;T++){const A=e.lumaHist[T];if(!A)continue;const N=e.lumaBinR[T]/A*n[0],k=e.lumaBinG[T]/A,Z=e.lumaBinB[T]/A*n[2],Q=nt*N+at*k+rt*Z,q=Math.min(255,Math.max(0,Math.round(Q*255)));o[q]+=A,f+=A}const u=H(o,f,.5),c=H(o,f,.01),p=H(o,f,.99),m=.006+Math.max(0,p-c)*Mt;let l=R(c-m),h=R(p+m);if(h-l<.02){const T=(l+h)/2;l=R(T-.1),h=R(T+.1)}let x=1/Math.max(h-l,z);if(x>ut){const T=(l+h)/2;x=ut,l=R(T-.5/x),h=R(T+.5/x)}const g=R((u-l)*x),[M,d]=dt,b=y(.5+(.5-g)*.3,M,d),v=y(Math.log(Math.max(g,.02))/Math.log(b),bt,Tt),S=y(vt/Math.max(e.avgChroma,.03),St,Et);return{stats:e,refStats:a,gains:n,grayWorld:t,highlightGain:r,highlightWeight:s,gamma:v,targetLuma:b,medianLuma:e.medianLuma,medianAfterWb:u,p01:e.p01,p99:e.p99,contrastLo:l,contrastHi:h,contrastScale:x,saturation:S,avgChroma:e.avgChroma}}function wt(e){return{exposureEv:y(e.exposure,-100,100)/100*.6,contrastScale:1+y(e.contrast,-100,100)/100*.6,saturationScale:1+y(e.saturation,-100,100)/100*.6,temperature:y(e.temperature,-100,100)/100}}function zt(e,a){const t=Math.max(0,Math.min(1,a));if(t>=.999)return e;const r=(n,s)=>s+(n-s)*t;return{...e,gains:[r(e.gains[0],1),1,r(e.gains[2],1)],gamma:r(e.gamma,1),contrastLo:r(e.contrastLo,0),contrastHi:r(e.contrastHi,1),contrastScale:r(e.contrastScale,1),saturation:r(e.saturation,1)}}function $t(e,a){const{exposureEv:t,contrastScale:r,saturationScale:n,temperature:s}=wt(a),o=Math.pow(2,t),f=[1+.16*s,1+.02*s,1-.14*s],u=y(e.saturation*n,.1,2.4),c=[];for(let m=0;m<3;m++){const l=new Float32Array(256);for(let h=0;h<256;h++){let x=h/255;x*=e.gains[m],x=R((x-e.contrastLo)*e.contrastScale),x=Math.pow(x,1/e.gamma),x*=o*f[m],x=.5+(x-.5)*r,l[h]=R(x)}c.push(l)}const p=e.refStats;if(p){const m=[e.stats.channels[0].hist,e.stats.channels[1].hist,e.stats.channels[2].hist],l=Math.max(1,e.stats.sampled);for(let h=0;h<3;h++){const x=c[h],g=m[h];let M=0,d=0;for(let A=0;A<256;A++){const N=g[A];if(!N)continue;const k=x[A];M+=k*N,d+=k*k*N}const b=M/l,v=Math.sqrt(Math.max(0,d/l-b*b)),S=p.channels[h].mean,T=p.channels[h].std;if(!(v<.01||T<1e-4))for(let A=0;A<256;A++)x[A]=R((x[A]-b)/v*T+S)}}const i=m=>{const l=new Uint8ClampedArray(256);for(let h=0;h<256;h++)l[h]=Math.round(R(m[h])*255);return l};return{r:i(c[0]),g:i(c[1]),b:i(c[2]),saturation:u}}function qt(e,a,t=0,r=e.length/4){const{r:n,g:s,b:o,saturation:f}=a;let u=Math.max(0,Math.floor(t))*4;const c=Math.min(e.length,Math.ceil(r)*4);if(f===1){for(;u<c;u+=4)e[u]=n[e[u]],e[u+1]=s[e[u+1]],e[u+2]=o[e[u+2]];return}const p=1-f;for(;u<c;u+=4){const i=n[e[u]],m=s[e[u+1]],l=o[e[u+2]],h=nt*i+at*m+rt*l;e[u]=h*p+i*f,e[u+1]=h*p+m*f,e[u+2]=h*p+l*f}}function Vt(e,a){const t=Math.max(1,e*a),r=Math.sqrt(At/t),n=Lt/Math.max(e,a);return Math.min(1,r,n)}const E=e=>({subject:0,bg:0,rim:0,curve:.35,sat:1,warm:0,vignette:0,lift:0,roll:0,grain:0,strength:1,...e}),lt=[E({id:"none",name:"不改",hint:"只用数据推算的结果",group:"clean",strength:0,curve:0}),E({id:"leica-classic",name:"徕卡经典",hint:"暗部压沉、中间调厚实、绿色微冷，像 M 系直出",group:"leica",curve:.52,sat:.94,warm:.035,vignette:.2,lift:-.05,roll:.22,grain:.01,strength:1}),E({id:"leica-vivid",name:"徕卡鲜艳",hint:"饱和度上来但不刺眼，红色有厚度",group:"leica",curve:.42,sat:1.08,warm:.05,vignette:.14,lift:.02,roll:.18,grain:.008,strength:1}),E({id:"leica-mono",name:"徕卡黑白",hint:"黑白里保留层次，不是死灰一片",group:"leica",curve:.6,sat:0,vignette:.22,lift:-.04,roll:.16,grain:.012,strength:1}),E({id:"leica-night",name:"徕卡夜",hint:"夜景专用：压噪、保高光、暗部留一点蓝",group:"leica",curve:.45,sat:.98,warm:-.02,vignette:.24,lift:.04,roll:.3,grain:.008,denoise:.4,strength:1}),E({id:"pop",name:"主体提亮",hint:"背景压暗、人物提亮，人一下从画面里跳出来",group:"portrait",subject:.45,bg:.72,rim:.16,curve:.38,sat:1.02,vignette:.16,lift:-.02,strength:.95}),E({id:"pop-hard",name:"背景压黑",hint:"背景几乎压到黑，只留人物，海报感",group:"portrait",subject:.5,bg:.92,rim:.2,curve:.48,sat:1.05,warm:.04,vignette:.26,lift:-.06,roll:.18,grain:.02,strength:1}),E({id:"studio",name:"棚拍人像",hint:"干净的亮人物 + 柔和背景，像补了反光板",group:"portrait",subject:.4,bg:.24,rim:.14,curve:.22,sat:.99,warm:.03,lift:.1,roll:.22,strength:.9}),E({id:"rim",name:"轮廓光",hint:"人物边缘一圈亮，背景压沉，电影海报常用",group:"portrait",subject:.3,bg:.86,rim:.5,curve:.45,sat:1.02,warm:-.04,vignette:.22,lift:-.06,grain:.02,strength:1}),E({id:"backlight",name:"逆光救回",hint:"背景高光滚降、人物脸提亮，欠曝的人像能救",group:"portrait",subject:.7,bg:.12,rim:.15,curve:.2,sat:1.02,warm:.05,lift:.12,roll:.45,strength:1}),E({id:"cine",name:"电影感",hint:"低饱和、压黑位、高光滚降，稳",group:"cinema",curve:.48,sat:.94,warm:-.02,vignette:.2,lift:.02,roll:.3,grain:.03,strength:1}),E({id:"teal",name:"青橙",hint:"阴影走青、高光走橙，好莱坞那味",group:"cinema",curve:.44,sat:1.04,warm:.06,vignette:.22,lift:.03,roll:.26,grain:.025,strength:1}),E({id:"noir",name:"黑白电影",hint:"彻底去色 + 强对比 + 明显的颗粒",group:"cinema",curve:.75,sat:0,vignette:.34,lift:-.12,grain:.012,strength:1}),E({id:"noir-subject",name:"黑白 + 人物",hint:"黑白底子，只把人物提出来提亮",group:"cinema",subject:.4,bg:.5,rim:.3,curve:.6,sat:0,vignette:.26,lift:-.08,grain:.02,strength:1}),E({id:"clean",name:"干净通透",hint:"提亮中间调、去掉灰雾，适合日常",group:"clean",curve:.24,sat:1.03,lift:.1,roll:.16,strength:.9}),E({id:"fresh",name:"日系清透",hint:"偏亮、低反差、微冷，空气感",group:"clean",curve:.18,sat:.96,warm:-.06,lift:.14,roll:.18,strength:.9}),E({id:"film",name:"胶片",hint:"褪色、绿阴影、颗粒",group:"clean",curve:.3,sat:.9,warm:.05,lift:.14,vignette:.12,grain:.045,roll:.2,strength:1}),E({id:"cyber",name:"赛博霓虹",hint:"品红配青，夜街和招牌最合适",group:"mood",curve:.5,sat:1.25,warm:-.03,vignette:.28,lift:.05,roll:.25,grain:.012,strength:1}),E({id:"gold",name:"黑金夜景",hint:"暗部压死、高光出金，城市夜景",group:"mood",curve:.65,sat:1.06,warm:.1,vignette:.32,lift:-.14,roll:.3,grain:.015,strength:1}),E({id:"vintage",name:"复古暖调",hint:"发黄、褪色，像老照片",group:"mood",curve:.32,sat:.82,warm:.16,lift:.16,vignette:.2,grain:.012,strength:1}),E({id:"moody",name:"情绪暗调",hint:"整体压暗、留一点暖，适合夜色和人像",group:"mood",subject:.3,bg:.35,curve:.5,sat:.92,warm:.05,vignette:.3,lift:-.08,roll:.25,grain:.015,strength:1})];function Jt(e){return lt.find(a=>a.id===e)??lt[0]}function Rt(e,a,t){if(!e||e.length!==a*t)return null;const r=new Float32Array(a*t),n=3,s=new Float32Array(a*t);for(let o=0;o<t;o++){let f=0;const u=o*a;for(let c=-n;c<=n;c++)f+=e[u+Math.min(a-1,Math.max(0,c))]/255;for(let c=0;c<a;c++){s[u+c]=f/(2*n+1);const p=Math.max(0,Math.min(a-1,c-n)),i=Math.max(0,Math.min(a-1,c+n+1));f+=(e[u+i]-e[u+p])/255}}for(let o=0;o<a;o++){let f=0;for(let u=-n;u<=n;u++)f+=s[Math.min(t-1,Math.max(0,u))*a+o]/(2*n+1);for(let u=0;u<t;u++){r[u*a+o]=f;const c=Math.max(0,u-n),p=Math.min(t-1,u+n+1);f+=s[p*a+o]/(2*n+1)-s[c*a+o]/(2*n+1)}}return r}function et(e,a){return a<=0?e:e+Math.sin((e-.5)*Math.PI)*(e-.5)*a*.9}function B(e,a,t){const r=Math.max(0,Math.min(1,(t-e)/(a-e)));return r*r*(3-2*r)}function Yt(e,a,t,r,n){if(n.strength<=0)return;const s=Rt(r,a,t),o=a/2,f=t/2,u=Math.hypot(o,f),c=Math.max(0,Math.min(1,n.strength)),p=n.exposure??1;for(let i=0;i<t;i++)for(let m=0;m<a;m++){const l=(i*a+m)*4;if(e[l+3]===0)continue;let h=e[l]/255*p,x=e[l+1]/255*p,g=e[l+2]/255*p;const M=s?Math.min(1,s[i*a+m]):0,d=1-M;if(n.subject>0&&M>0){const v=1+n.subject*M*.32*(1-B(.45,.95,.299*h+.587*x+.114*g));h*=v,x*=v,g*=v}if(n.bg>0&&s){const v=1-n.bg*B(0,.75,d)*.88;h*=v,x*=v,g*=v;const S=.299*h+.587*x+.114*g,T=n.bg*d*.35;h+=(S-h)*T,x+=(S-x)*T,g+=(S-g)*T}const b=.299*h+.587*x+.114*g;if(n.lift!==0){const v=n.lift*(1-B(0,.6,b));h+=v,x+=v,g+=v}if(n.roll>0){const v=1-n.roll*B(.55,1,b)*.45;h*=v,x*=v,g*=v}if(n.curve>0&&(h=et(h,n.curve),x=et(x,n.curve),g=et(g,n.curve)),n.warm!==0&&(h+=n.warm*.07,g-=n.warm*.07),n.sat!==1){const v=.299*h+.587*x+.114*g;h=v+(h-v)*n.sat,x=v+(x-v)*n.sat,g=v+(g-v)*n.sat}if(n.rim>0&&s){const v=Math.max(0,Math.min(1,B(.3,.5,M)*(1-B(.5,.8,M))));if(v>0){const S=n.rim*v*.22;h+=S,x+=S,g+=S}}if(n.vignette>0){const v=Math.hypot(m-o,i-f)/u,S=1-n.vignette*B(.45,1,v);h*=S,x*=S,g*=S}if(n.grain>0){const S=(((m*73856093^i*19349663)&1023)/1023-.5)*n.grain*.16;h+=S,x+=S,g+=S}e[l]=e[l]+(h*255-e[l])*c,e[l+1]=e[l+1]+(x*255-e[l+1])*c,e[l+2]=e[l+2]+(g*255-e[l+2])*c}}const X=e=>Math.max(0,Math.min(1,e));function Dt(e){const t=Math.max(1,Math.round(e.height/e.width*160)),r=document.createElement("canvas");r.width=160,r.height=t;const n=r.getContext("2d",{willReadFrequently:!0});if(!n)return 0;n.drawImage(e.bitmap,0,0,160,t);const s=n.getImageData(0,0,160,t).data,o=new Float32Array(160*t);for(let c=0,p=0;c<s.length;c+=4,p++)o[p]=(.299*s[c]+.587*s[c+1]+.114*s[c+2])/255;let f=0,u=0;for(let c=1;c<t-1;c++)for(let p=1;p<159;p++){const i=c*160+p,m=-o[i-160-1]-2*o[i-1]-o[i+160-1]+o[i-160+1]+2*o[i+1]+o[i+160+1],l=-o[i-160-1]-2*o[i-160]-o[i-160+1]+o[i+160-1]+2*o[i+160]+o[i+160+1],h=Math.hypot(m,l);if(h<.12)continue;const x=Math.atan2(m,Math.abs(l)+1e-6)*180/Math.PI;Math.abs(x)>25||(f+=x*h,u+=h)}return u<1?0:Math.max(-20,Math.min(20,f/u))}function _t(e,a){const t=[.3333333333333333,.6666666666666666],r=[1/3];let n=0;for(const s of t)for(const o of r){const f=Math.hypot((e-s)*1.2,a-o);n=Math.max(n,1-X(f/.28))}return n}async function Kt(e){let a=[];try{a=await gt(e)}catch{a=[]}const t=Dt(e),r=e.width,n=e.height,s=a[0]??null,o=s?(s.x+s.w/2)/r:.5,f=s?(s.y+s.h/2)/n:.5,u=s?s.h/n:0,c=s?s.y/n:0,p=s?_t(o,f*1.05):.5,i=[];let m=100;s?(c<.04?(i.push({level:"bad",text:`头顶几乎贴边（${(c*100).toFixed(0)}%），容易显压抑`}),m-=18):c>.3?(i.push({level:"warn",text:`头顶空了 ${(c*100).toFixed(0)}%，剪一刀会更紧`}),m-=10):i.push({level:"ok",text:`头顶留白 ${(c*100).toFixed(0)}%，舒服`}),u>.72?(i.push({level:"warn",text:"脸太满，肩膀容易出画"}),m-=8):u<.1&&(i.push({level:"warn",text:`脸只占 ${(u*100).toFixed(0)}%，人太小`}),m-=12),p>.6?i.push({level:"ok",text:"脸基本落在三分位，构图稳"}):o>.44&&o<.56?(i.push({level:"warn",text:"人在正中间，稍微偏一点会更有故事感"}),m-=6):(i.push({level:"warn",text:"主体位置略偏，可以往三分线挪"}),m-=8),m+=p*20):(i.push({level:"bad",text:"没找到人脸：构图只能按整体画面判断"}),m-=30),Math.abs(t)>1.6?(i.push({level:Math.abs(t)>5?"bad":"warn",text:`画面斜了约 ${t.toFixed(1)}°，校正一下更专业`}),m-=Math.min(20,Math.abs(t)*2.5)):i.push({level:"ok",text:"水平基本正"});let l=null;if(s&&(c<.06||c>.24||p<.5)){const x=X(u*1.55),g=X(c+u/2-x/2-(.1-c)*.5),M=4/5;let d=x*M*(n/r);d=X(d);let b=X(o-d/2);const v=X(g);l={x:b,y:v,w:d,h:x},(l.w<.25||l.h<.25)&&(l=null)}return{faceCount:a.length,faceCx:o,faceCy:f,faceRatio:u,headroom:c,thirds:p,tilt:t,crop:l,tips:i,score:Math.max(0,Math.min(100,Math.round(m)))}}function Zt(e,a){const t=Math.round(a.x*e.width),r=Math.round(a.y*e.height),n=Math.max(16,Math.round(a.w*e.width)),s=Math.max(16,Math.round(a.h*e.height)),o=document.createElement("canvas");o.width=n,o.height=s;const f=o.getContext("2d");return f&&(f.imageSmoothingQuality="high",f.drawImage(e.bitmap,t,r,n,s,0,0,n,s)),o}function Qt(e,a){const t=a*Math.PI/180,r=Math.abs(Math.sin(t)),n=Math.abs(Math.cos(t)),s=Math.round(e.width*n+e.height*r),o=Math.round(e.width*r+e.height*n),f=document.createElement("canvas");f.width=s,f.height=o;const u=f.getContext("2d");return u&&(u.translate(s/2,o/2),u.rotate(t),u.drawImage(e.bitmap,-e.width/2,-e.height/2)),f}const Ut=`
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2((aPos.x + 1.0) * 0.5, 1.0 - (aPos.y + 1.0) * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,Nt=`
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
}`;class te{constructor(a){this.uni={},this.hasMask=!1,this.lastMask=null,this.lastLut=null,this.lastLut3d=null,this.canvas=a??document.createElement("canvas");const t=this.canvas.getContext("webgl",{alpha:!1,antialias:!1,preserveDrawingBuffer:!0});if(!t)throw new Error("浏览器没开 WebGL，调色只能用降级模式");this.gl=t;const r=(c,p)=>{const i=t.createShader(c);if(t.shaderSource(i,p),t.compileShader(i),!t.getShaderParameter(i,t.COMPILE_STATUS))throw new Error("着色器编译失败："+(t.getShaderInfoLog(i)||""));return i},n=t.createProgram();if(t.attachShader(n,r(t.VERTEX_SHADER,Ut)),t.attachShader(n,r(t.FRAGMENT_SHADER,Nt)),t.linkProgram(n),!t.getProgramParameter(n,t.LINK_STATUS))throw new Error("着色器链接失败："+(t.getProgramInfoLog(n)||""));this.program=n,t.useProgram(n);const s=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,s),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),t.STATIC_DRAW);const o=t.getAttribLocation(n,"aPos");t.enableVertexAttribArray(o),t.vertexAttribPointer(o,2,t.FLOAT,!1,0,0);const f=c=>{const p=t.createTexture();return t.activeTexture(t.TEXTURE0+c),t.bindTexture(t.TEXTURE_2D,p),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),p};this.tex=f(0),this.lutTex=f(1),this.maskTex=f(2),this.lut3dTex=f(3);for(const c of["uTex","uLut","uMask","uHasMask","uSatLut","uStrength","uSubject","uBg","uRim","uCurve","uWarm","uSat","uVig","uLift","uRoll","uGrain","uFlipX","uDenoise","uSharpen","uTint","uHdr","uHasLut3d","uLut3dSize","uLut3dAmount","uLut3d","uTexSize","uExp","uZoom"])this.uni[c]=t.getUniformLocation(n,c);t.uniform1i(this.uni.uTex,0),t.uniform1i(this.uni.uLut,1),t.uniform1i(this.uni.uMask,2),t.uniform1i(this.uni.uLut3d,3),t.uniform1f(this.uni.uHasLut3d,0);const u=new Uint8Array(256*4);for(let c=0;c<256;c++)u[c*4]=c,u[c*4+1]=c,u[c*4+2]=c,u[c*4+3]=255;this.setLutRaw(u)}isLost(){return this.gl.isContextLost()}maskActive(){return this.hasMask}setLutRaw(a){const t=this.gl;t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,this.lutTex),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,256,1,0,t.RGBA,t.UNSIGNED_BYTE,a)}setLut(a){if(this.lastLut===a)return;this.lastLut=a;const t=new Uint8Array(256*4);for(let r=0;r<256;r++)t[r*4]=a.r[r],t[r*4+1]=a.g[r],t[r*4+2]=a.b[r],t[r*4+3]=255;this.setLutRaw(t)}setMask(a,t,r){const n=this.gl;if(!a||a.length!==t*r){this.hasMask=!1,this.lastMask=null;return}if(this.lastMask===a&&this.hasMask)return;this.lastMask=a;const s=new Uint8Array(t*r*4);for(let o=0;o<t*r;o++)s[o*4+3]=a[o],s[o*4]=255,s[o*4+1]=255,s[o*4+2]=255;n.activeTexture(n.TEXTURE2),n.bindTexture(n.TEXTURE_2D,this.maskTex),n.texImage2D(n.TEXTURE_2D,0,n.RGBA,t,r,0,n.RGBA,n.UNSIGNED_BYTE,s),this.hasMask=!0}setLut3d(a,t){const r=this.gl;if(!a){r.uniform1f(this.uni.uHasLut3d,0),this.lastLut3d=null;return}if(this.lastLut3d===a.pixels){r.uniform1f(this.uni.uHasLut3d,1),r.uniform1f(this.uni.uLut3dSize,t);return}this.lastLut3d=a.pixels,r.activeTexture(r.TEXTURE3),r.bindTexture(r.TEXTURE_2D,this.lut3dTex),r.pixelStorei(r.UNPACK_ALIGNMENT,1),r.texImage2D(r.TEXTURE_2D,0,r.RGBA,a.width,a.height,0,r.RGBA,r.UNSIGNED_BYTE,a.pixels),r.uniform1f(this.uni.uHasLut3d,1),r.uniform1f(this.uni.uLut3dSize,t)}setLut3dAmount(a){this.gl.uniform1f(this.uni.uLut3dAmount,Math.max(0,Math.min(1,a)))}render(a,t,r,n,s,o=!1,f=0,u=0,c=1,p=1){const i=this.gl;if(i.isContextLost())throw new Error("WebGL 上下文丢了");(this.canvas.width!==t||this.canvas.height!==r)&&(this.canvas.width=t,this.canvas.height=r),i.viewport(0,0,t,r),i.useProgram(this.program),i.uniform2f(this.uni.uTexSize,t,r),i.uniform1f(this.uni.uExp,c),i.uniform1f(this.uni.uZoom,p),i.activeTexture(i.TEXTURE0),i.bindTexture(i.TEXTURE_2D,this.tex),i.texImage2D(i.TEXTURE_2D,0,i.RGBA,i.RGBA,i.UNSIGNED_BYTE,a),this.setLut(n);const m=this.uni,l=s.strength>0;return i.uniform1f(m.uHasMask,this.hasMask&&l?1:0),i.uniform1f(m.uSatLut,n.saturation),i.uniform1f(m.uStrength,l?s.strength:1),i.uniform1f(m.uSubject,l?s.subject:0),i.uniform1f(m.uBg,l?s.bg:0),i.uniform1f(m.uRim,l?s.rim:0),i.uniform1f(m.uCurve,l?s.curve:0),i.uniform1f(m.uWarm,l?s.warm:0),i.uniform1f(m.uSat,l?s.sat:1),i.uniform1f(m.uVig,l?s.vignette:0),i.uniform1f(m.uLift,l?s.lift:0),i.uniform1f(m.uRoll,l?s.roll:0),i.uniform1f(m.uGrain,l?s.grain:0),i.uniform1f(m.uFlipX,o?1:0),i.uniform1f(m.uDenoise,l?s.denoise??0:0),i.uniform1f(m.uSharpen,f),i.uniform1f(m.uTint,l?s.tint??0:0),i.uniform1f(m.uHdr,u),i.drawArrays(i.TRIANGLE_STRIP,0,4),this.canvas}toBlob(a,t){return new Promise((r,n)=>{this.canvas.toBlob(s=>s?r(s):n(new Error("导出失败")),a,t)})}dispose(){this.gl.isContextLost()||this.gl.getExtension("WEBGL_lose_context")?.loseContext()}}const ht="picbox.presets.v1",kt=60;function mt(){return"p"+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}function F(){try{const e=localStorage.getItem(ht);if(!e)return[];const a=JSON.parse(e);return Array.isArray(a)?a.filter(t=>!!t&&typeof t.id=="string"&&typeof t.name=="string"):[]}catch{return[]}}function $(e){try{localStorage.setItem(ht,JSON.stringify(e.slice(0,kt)))}catch{}}function Gt(e){const a=F().sort((t,r)=>r.updatedAt-t.updatedAt);return e?a.filter(t=>t.kind===e):a}function Pt(e,a,t){const r=e.trim().slice(0,20)||"未命名预设",n=F(),s=Date.now(),o=n.find(u=>u.kind===t&&u.name===r);if(o)return o.payload=a,o.updatedAt=s,$(n),o;const f={id:mt(),name:r,kind:t,createdAt:s,updatedAt:s,payload:a};return $([f,...n]),f}function Ct(e,a){const t=F(),r=t.find(n=>n.id===e);return r?(r.name=a.trim().slice(0,20)||r.name,r.updatedAt=Date.now(),$(t),!0):!1}function It(e){const a=F(),t=a.filter(r=>r.id!==e);return t.length===a.length?!1:($(t),!0)}function Bt(){return JSON.stringify({app:"picbox",version:1,presets:F()},null,2)}function Ht(e){let a;try{a=JSON.parse(e)}catch{throw new Error("不是合法的 JSON")}const t=a?.presets;if(!Array.isArray(t))throw new Error("文件里没有 presets 列表");const r=F();let n=0;for(const s of t){const o=s;if(!o||typeof o.name!="string"||!o.payload||typeof o.payload!="object")continue;const f=o.kind==="camera"||o.kind==="color"?o.kind:"retouch",u=r.find(c=>c.kind===f&&c.name===o.name);u?(u.payload=o.payload,u.updatedAt=Date.now()):r.unshift({id:mt(),name:o.name.slice(0,20),kind:f,createdAt:Date.now(),updatedAt:Date.now(),payload:o.payload}),n++}return $(r),n}function ee({kind:e,current:a,onApply:t,compact:r=!1}){const[n,s]=O.useState([]),[o,f]=O.useState(""),[u,c]=O.useState(!1),p=O.useCallback(()=>s(Gt(e)),[e]);O.useEffect(()=>{p()},[p]);const i=()=>{if(!o.trim()){I("先给预设起个名字");return}Pt(o,a,e),f(""),p(),c(!0),I(`已保存预设「${o.trim()}」`)},m=g=>{It(g.id),p(),I(`已删除「${g.name}」`)},l=g=>{const M=window.prompt("改个名字",g.name);M&&(Ct(g.id,M),p())},h=()=>{const g=Bt(),M=new Blob([g],{type:"application/json"}),d=URL.createObjectURL(M),b=document.createElement("a");b.href=d,b.download="图匣-预设.json",b.click(),window.setTimeout(()=>URL.revokeObjectURL(d),2e3),I("已导出预设文件")},x=g=>{g.text().then(M=>{try{const d=Ht(M);p(),I(`导入了 ${d} 个预设`)}catch(d){I(d instanceof Error?d.message:"导入失败")}})};return L.jsxs("div",{className:"upb"+(r?" upb-compact":""),children:[L.jsxs("div",{className:"upb-row",children:[L.jsx("input",{className:"upb-name",value:o,placeholder:"给这套参数起个名字",maxLength:20,onChange:g=>f(g.target.value),onKeyDown:g=>{g.key==="Enter"&&i()}}),L.jsx("button",{className:"rt-btn",onClick:i,children:"存为预设"}),L.jsxs("button",{className:"rt-btn"+(u?" on":""),onClick:()=>c(g=>!g),children:["我的预设 ",n.length?`(${n.length})`:""]})]}),u&&L.jsxs(L.Fragment,{children:[L.jsxs("div",{className:"upb-list",children:[n.length===0&&L.jsx("span",{className:"upb-empty",children:"还没有预设：调好参数后点「存为预设」"}),n.map(g=>L.jsxs("span",{className:"upb-chip",children:[L.jsx("button",{className:"upb-apply",onClick:()=>{t(g),I(`已套用「${g.name}」`)},onContextMenu:M=>{M.preventDefault(),l(g)},title:"点击套用，长按/右键改名",children:g.name}),L.jsx("button",{className:"upb-del","aria-label":`删除 ${g.name}`,onClick:()=>m(g),children:"×"})]},g.id))]}),L.jsxs("div",{className:"upb-row upb-io",children:[L.jsx("button",{className:"rt-btn",onClick:h,children:"导出全部"}),L.jsxs("label",{className:"rt-btn upb-import",children:["导入",L.jsx("input",{type:"file",accept:"application/json,.json",onChange:g=>{const M=g.currentTarget.files?.[0];M&&x(M),g.currentTarget.value=""}})]}),L.jsx("span",{className:"upb-hint",children:"存在本机，换手机用导出/导入搬过去"})]})]})]})}export{Xt as D,lt as L,te as P,$t as a,zt as b,qt as c,Ot as d,Yt as e,Jt as f,Ft as g,Kt as h,Vt as i,wt as j,ee as k,Zt as l,Qt as r};
