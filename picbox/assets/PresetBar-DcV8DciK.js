import{b as lt}from"./segment-Bcv8tJV1.js";import{r as F,j as A,t as B}from"./index-DYWiJWJe.js";import{l as ht,s as mt,d as ft,r as gt,e as xt,i as vt}from"./userPresets-SLz1hsVf.js";const tt=.2126,et=.7152,nt=.0722,O=1e-5,pt=5e5,dt=.45,ot=.03,bt=.19,V=.5,Mt=[.46,.54],Tt=.05,it=1.5,Et=.88,St=1.28,Lt=.96,At=1.07,j=.85,W=1.18,Rt=16e6,wt=8192,It={exposure:0,contrast:0,saturation:0,temperature:0},R=(e,r,t)=>e<r?r:e>t?t:e,y=e=>e<0?0:e>1?1:e;function H(e,r,t){if(!(r>0))return 0;const s=y(t)*r;let n=0;for(let o=0;o<e.length;o++)if(n+=e[o],n>=s)return(o+.5)/e.length;return(e.length-.5)/e.length}function Ht(e,r=pt){const{width:t,height:s,data:n}=e,o=Math.max(1,t*s),u=Math.max(1,Math.round(Math.sqrt(o/Math.max(1,r)))),f=new Uint32Array(256),h=new Uint32Array(256),i=new Uint32Array(256),x=new Uint32Array(256),m=new Float64Array(256),v=new Float64Array(256),g=new Float64Array(256),a=[0,0,0],c=[0,0,0];let l=0,b=0,d=0,M=0;for(let w=0;w<s;w+=u){const D=w*t*4;for(let _=0;_<t;_+=u){const U=D+_*4;if(n[U+3]<8)continue;const P=n[U]/255,G=n[U+1]/255,C=n[U+2]/255;f[n[U]]++,h[n[U+1]]++,i[n[U+2]]++,a[0]+=P,a[1]+=G,a[2]+=C,c[0]+=P*P,c[1]+=G*G,c[2]+=C*C;const $=tt*P+et*G+nt*C;l+=$,b+=$*$;const q=Math.min(255,Math.max(0,Math.round($*255)));x[q]++,m[q]+=P,v[q]+=G,g[q]+=C,d+=Math.max(P,G,C)-Math.min(P,G,C),M++}}const p=Math.max(1,M),E=[0,1,2].map(w=>{const D=a[w]/p,_=Math.sqrt(Math.max(0,c[w]/p-D*D));return{hist:[f,h,i][w],mean:D,std:_}}),T=l/p,L=Math.sqrt(Math.max(0,b/p-T*T)),k=H(x,M,.5),N=H(x,M,.01),Y=H(x,M,.99),K=H(x,M,1-ot),z=Math.max(1,Math.round(M*ot));let Z=z,at=0,rt=0,st=0;for(let w=255;w>=0&&Z>0;w--){const D=x[w];if(!D)continue;const _=Math.min(D,Z);at+=m[w]/D*_,rt+=v[w]/D*_,st+=g[w]/D*_,Z-=_}const J=Math.max(1,z-Z),ut=[at/J,rt/J,st/J];return{width:t,height:s,sampled:M,channels:E,lumaHist:x,lumaMean:T,lumaStd:L,medianLuma:k,p01:N,p99:Y,avgChroma:d/p,highlight:ut,highlightThreshold:K,lumaBinR:m,lumaBinG:v,lumaBinB:g}}function yt(e){const[r,t,s]=e.channels,n=Math.max(r.mean,O),o=Math.max(t.mean,O),u=Math.max(s.mean,O),f=R(o/n,j,W),h=R(o/u,j,W),i=[1+(f-1)*V,1,1+(h-1)*V],[x,m,v]=e.highlight,g=Math.max(m,O),a=[1+(R(x/g,j,W)-1)*V,1,1+(R(v/g,j,W)-1)*V],c=Math.max(...e.highlight)-Math.min(...e.highlight),l=y((e.avgChroma-c)/Math.max(e.avgChroma,.05)),b=Math.max(Math.abs(a[0]-1),Math.abs(a[2]-1));let d=dt*(.5+l);b>.6&&(d=Math.min(d,.25)),d=R(d,.1,.8);const M=1-d,p=[R(M*i[0]+d*a[0],j,W),1,R(M*i[2]+d*a[2],j,W)];return{grayWorld:i,highlightGain:a,gains:p,highlightWeight:d}}function jt(e,r){const{grayWorld:t,highlightGain:s,gains:n,highlightWeight:o}=yt(e),u=new Float64Array(256);let f=0;for(let T=0;T<256;T++){const L=e.lumaHist[T];if(!L)continue;const k=e.lumaBinR[T]/L*n[0],N=e.lumaBinG[T]/L,Y=e.lumaBinB[T]/L*n[2],K=tt*k+et*N+nt*Y,z=Math.min(255,Math.max(0,Math.round(K*255)));u[z]+=L,f+=L}const h=H(u,f,.5),i=H(u,f,.01),x=H(u,f,.99),v=.006+Math.max(0,x-i)*Tt;let g=y(i-v),a=y(x+v);if(a-g<.02){const T=(g+a)/2;g=y(T-.1),a=y(T+.1)}let c=1/Math.max(a-g,O);if(c>it){const T=(g+a)/2;c=it,g=y(T-.5/c),a=y(T+.5/c)}const l=y((h-g)*c),[b,d]=Mt,M=R(.5+(.5-l)*.3,b,d),p=R(Math.log(Math.max(l,.02))/Math.log(M),Et,St),E=R(bt/Math.max(e.avgChroma,.03),Lt,At);return{stats:e,refStats:r,gains:n,grayWorld:t,highlightGain:s,highlightWeight:o,gamma:p,targetLuma:M,medianLuma:e.medianLuma,medianAfterWb:h,p01:e.p01,p99:e.p99,contrastLo:g,contrastHi:a,contrastScale:c,saturation:E,avgChroma:e.avgChroma}}function Dt(e){return{exposureEv:R(e.exposure,-100,100)/100*.6,contrastScale:1+R(e.contrast,-100,100)/100*.6,saturationScale:1+R(e.saturation,-100,100)/100*.6,temperature:R(e.temperature,-100,100)/100}}function Wt(e,r){const t=Math.max(0,Math.min(1,r));if(t>=.999)return e;const s=(n,o)=>o+(n-o)*t;return{...e,gains:[s(e.gains[0],1),1,s(e.gains[2],1)],gamma:s(e.gamma,1),contrastLo:s(e.contrastLo,0),contrastHi:s(e.contrastHi,1),contrastScale:s(e.contrastScale,1),saturation:s(e.saturation,1)}}function Xt(e,r){const{exposureEv:t,contrastScale:s,saturationScale:n,temperature:o}=Dt(r),u=Math.pow(2,t),f=[1+.16*o,1+.02*o,1-.14*o],h=R(e.saturation*n,.1,2.4),i=[];for(let v=0;v<3;v++){const g=new Float32Array(256);for(let a=0;a<256;a++){let c=a/255;c*=e.gains[v],c=y((c-e.contrastLo)*e.contrastScale),c=Math.pow(c,1/e.gamma),c*=u*f[v],c=.5+(c-.5)*s,g[a]=y(c)}i.push(g)}const x=e.refStats;if(x){const v=[e.stats.channels[0].hist,e.stats.channels[1].hist,e.stats.channels[2].hist],g=Math.max(1,e.stats.sampled);for(let a=0;a<3;a++){const c=i[a],l=v[a];let b=0,d=0;for(let L=0;L<256;L++){const k=l[L];if(!k)continue;const N=c[L];b+=N*k,d+=N*N*k}const M=b/g,p=Math.sqrt(Math.max(0,d/g-M*M)),E=x.channels[a].mean,T=x.channels[a].std;if(!(p<.01||T<1e-4))for(let L=0;L<256;L++)c[L]=y((c[L]-M)/p*T+E)}}const m=v=>{const g=new Uint8ClampedArray(256);for(let a=0;a<256;a++)g[a]=Math.round(y(v[a])*255);return g};return{r:m(i[0]),g:m(i[1]),b:m(i[2]),saturation:h}}function Ft(e,r,t=0,s=e.length/4){const{r:n,g:o,b:u,saturation:f}=r;let h=Math.max(0,Math.floor(t))*4;const i=Math.min(e.length,Math.ceil(s)*4);if(f===1){for(;h<i;h+=4)e[h]=n[e[h]],e[h+1]=o[e[h+1]],e[h+2]=u[e[h+2]];return}const x=1-f;for(;h<i;h+=4){const m=n[e[h]],v=o[e[h+1]],g=u[e[h+2]],a=tt*m+et*v+nt*g;e[h]=a*x+m*f,e[h+1]=a*x+v*f,e[h+2]=a*x+g*f}}function Ot(e,r){const t=Math.max(1,e*r),s=Math.sqrt(Rt/t),n=wt/Math.max(e,r);return Math.min(1,s,n)}const S=e=>({subject:0,bg:0,rim:0,curve:.35,sat:1,warm:0,vignette:0,lift:0,roll:0,grain:0,strength:1,...e}),ct=[S({id:"none",name:"不改",hint:"只用数据推算的结果",group:"clean",strength:0,curve:0}),S({id:"leica-classic",name:"徕卡经典",hint:"暗部压沉、中间调厚实、绿色微冷，像 M 系直出",group:"leica",curve:.52,sat:.94,warm:.035,vignette:.2,lift:-.05,roll:.22,grain:.01,strength:1}),S({id:"leica-vivid",name:"徕卡鲜艳",hint:"饱和度上来但不刺眼，红色有厚度",group:"leica",curve:.42,sat:1.08,warm:.05,vignette:.14,lift:.02,roll:.18,grain:.008,strength:1}),S({id:"leica-mono",name:"徕卡黑白",hint:"黑白里保留层次，不是死灰一片",group:"leica",curve:.6,sat:0,vignette:.22,lift:-.04,roll:.16,grain:.012,strength:1}),S({id:"leica-night",name:"徕卡夜",hint:"夜景专用：压噪、保高光、暗部留一点蓝",group:"leica",curve:.45,sat:.98,warm:-.02,vignette:.24,lift:.04,roll:.3,grain:.008,denoise:.4,strength:1}),S({id:"pop",name:"主体提亮",hint:"背景压暗、人物提亮，人一下从画面里跳出来",group:"portrait",subject:.45,bg:.72,rim:.16,curve:.38,sat:1.02,vignette:.16,lift:-.02,strength:.95}),S({id:"pop-hard",name:"背景压黑",hint:"背景几乎压到黑，只留人物，海报感",group:"portrait",subject:.5,bg:.92,rim:.2,curve:.48,sat:1.05,warm:.04,vignette:.26,lift:-.06,roll:.18,grain:.02,strength:1}),S({id:"studio",name:"棚拍人像",hint:"干净的亮人物 + 柔和背景，像补了反光板",group:"portrait",subject:.4,bg:.24,rim:.14,curve:.22,sat:.99,warm:.03,lift:.1,roll:.22,strength:.9}),S({id:"rim",name:"轮廓光",hint:"人物边缘一圈亮，背景压沉，电影海报常用",group:"portrait",subject:.3,bg:.86,rim:.5,curve:.45,sat:1.02,warm:-.04,vignette:.22,lift:-.06,grain:.02,strength:1}),S({id:"backlight",name:"逆光救回",hint:"背景高光滚降、人物脸提亮，欠曝的人像能救",group:"portrait",subject:.7,bg:.12,rim:.15,curve:.2,sat:1.02,warm:.05,lift:.12,roll:.45,strength:1}),S({id:"cine",name:"电影感",hint:"低饱和、压黑位、高光滚降，稳",group:"cinema",curve:.48,sat:.94,warm:-.02,vignette:.2,lift:.02,roll:.3,grain:.03,strength:1}),S({id:"teal",name:"青橙",hint:"阴影走青、高光走橙，好莱坞那味",group:"cinema",curve:.44,sat:1.04,warm:.06,vignette:.22,lift:.03,roll:.26,grain:.025,strength:1}),S({id:"noir",name:"黑白电影",hint:"彻底去色 + 强对比 + 明显的颗粒",group:"cinema",curve:.75,sat:0,vignette:.34,lift:-.12,grain:.012,strength:1}),S({id:"noir-subject",name:"黑白 + 人物",hint:"黑白底子，只把人物提出来提亮",group:"cinema",subject:.4,bg:.5,rim:.3,curve:.6,sat:0,vignette:.26,lift:-.08,grain:.02,strength:1}),S({id:"clean",name:"干净通透",hint:"提亮中间调、去掉灰雾，适合日常",group:"clean",curve:.24,sat:1.03,lift:.1,roll:.16,strength:.9}),S({id:"fresh",name:"日系清透",hint:"偏亮、低反差、微冷，空气感",group:"clean",curve:.18,sat:.96,warm:-.06,lift:.14,roll:.18,strength:.9}),S({id:"film",name:"胶片",hint:"褪色、绿阴影、颗粒",group:"clean",curve:.3,sat:.9,warm:.05,lift:.14,vignette:.12,grain:.045,roll:.2,strength:1}),S({id:"cyber",name:"赛博霓虹",hint:"品红配青，夜街和招牌最合适",group:"mood",curve:.5,sat:1.25,warm:-.03,vignette:.28,lift:.05,roll:.25,grain:.012,strength:1}),S({id:"gold",name:"黑金夜景",hint:"暗部压死、高光出金，城市夜景",group:"mood",curve:.65,sat:1.06,warm:.1,vignette:.32,lift:-.14,roll:.3,grain:.015,strength:1}),S({id:"vintage",name:"复古暖调",hint:"发黄、褪色，像老照片",group:"mood",curve:.32,sat:.82,warm:.16,lift:.16,vignette:.2,grain:.012,strength:1}),S({id:"moody",name:"情绪暗调",hint:"整体压暗、留一点暖，适合夜色和人像",group:"mood",subject:.3,bg:.35,curve:.5,sat:.92,warm:.05,vignette:.3,lift:-.08,roll:.25,grain:.015,strength:1})];function zt(e){return ct.find(r=>r.id===e)??ct[0]}function _t(e,r,t){if(!e||e.length!==r*t)return null;const s=new Float32Array(r*t),n=3,o=new Float32Array(r*t);for(let u=0;u<t;u++){let f=0;const h=u*r;for(let i=-n;i<=n;i++)f+=e[h+Math.min(r-1,Math.max(0,i))]/255;for(let i=0;i<r;i++){o[h+i]=f/(2*n+1);const x=Math.max(0,Math.min(r-1,i-n)),m=Math.max(0,Math.min(r-1,i+n+1));f+=(e[h+m]-e[h+x])/255}}for(let u=0;u<r;u++){let f=0;for(let h=-n;h<=n;h++)f+=o[Math.min(t-1,Math.max(0,h))*r+u]/(2*n+1);for(let h=0;h<t;h++){s[h*r+u]=f;const i=Math.max(0,h-n),x=Math.min(t-1,h+n+1);f+=o[x*r+u]/(2*n+1)-o[i*r+u]/(2*n+1)}}return s}function Q(e,r){return r<=0?e:e+Math.sin((e-.5)*Math.PI)*(e-.5)*r*.9}function I(e,r,t){const s=Math.max(0,Math.min(1,(t-e)/(r-e)));return s*s*(3-2*s)}function Zt(e,r,t,s,n){if(n.strength<=0)return;const o=_t(s,r,t),u=r/2,f=t/2,h=Math.hypot(u,f),i=Math.max(0,Math.min(1,n.strength)),x=n.exposure??1;for(let m=0;m<t;m++)for(let v=0;v<r;v++){const g=(m*r+v)*4;if(e[g+3]===0)continue;let a=e[g]/255*x,c=e[g+1]/255*x,l=e[g+2]/255*x;const b=o?Math.min(1,o[m*r+v]):0,d=1-b;if(n.subject>0&&b>0){const p=1+n.subject*b*.32*(1-I(.45,.95,.299*a+.587*c+.114*l));a*=p,c*=p,l*=p}if(n.bg>0&&o){const p=1-n.bg*I(0,.75,d)*.88;a*=p,c*=p,l*=p;const E=.299*a+.587*c+.114*l,T=n.bg*d*.35;a+=(E-a)*T,c+=(E-c)*T,l+=(E-l)*T}const M=.299*a+.587*c+.114*l;if(n.lift!==0){const p=n.lift*(1-I(0,.6,M));a+=p,c+=p,l+=p}if(n.roll>0){const p=1-n.roll*I(.55,1,M)*.45;a*=p,c*=p,l*=p}if(n.curve>0&&(a=Q(a,n.curve),c=Q(c,n.curve),l=Q(l,n.curve)),n.warm!==0&&(a+=n.warm*.07,l-=n.warm*.07),n.sat!==1){const p=.299*a+.587*c+.114*l;a=p+(a-p)*n.sat,c=p+(c-p)*n.sat,l=p+(l-p)*n.sat}if(n.rim>0&&o){const p=Math.max(0,Math.min(1,I(.3,.5,b)*(1-I(.5,.8,b))));if(p>0){const E=n.rim*p*.22;a+=E,c+=E,l+=E}}if(n.vignette>0){const p=Math.hypot(v-u,m-f)/h,E=1-n.vignette*I(.45,1,p);a*=E,c*=E,l*=E}if(n.grain>0){const E=(((v*73856093^m*19349663)&1023)/1023-.5)*n.grain*.16;a+=E,c+=E,l+=E}e[g]=e[g]+(a*255-e[g])*i,e[g+1]=e[g+1]+(c*255-e[g+1])*i,e[g+2]=e[g+2]+(l*255-e[g+2])*i}}const X=e=>Math.max(0,Math.min(1,e));function Ut(e){const t=Math.max(1,Math.round(e.height/e.width*160)),s=document.createElement("canvas");s.width=160,s.height=t;const n=s.getContext("2d",{willReadFrequently:!0});if(!n)return 0;n.drawImage(e.bitmap,0,0,160,t);const o=n.getImageData(0,0,160,t).data,u=new Float32Array(160*t);for(let i=0,x=0;i<o.length;i+=4,x++)u[x]=(.299*o[i]+.587*o[i+1]+.114*o[i+2])/255;let f=0,h=0;for(let i=1;i<t-1;i++)for(let x=1;x<159;x++){const m=i*160+x,v=-u[m-160-1]-2*u[m-1]-u[m+160-1]+u[m-160+1]+2*u[m+1]+u[m+160+1],g=-u[m-160-1]-2*u[m-160]-u[m-160+1]+u[m+160-1]+2*u[m+160]+u[m+160+1],a=Math.hypot(v,g);if(a<.12)continue;const c=Math.atan2(v,Math.abs(g)+1e-6)*180/Math.PI;Math.abs(c)>25||(f+=c*a,h+=a)}return h<1?0:Math.max(-20,Math.min(20,f/h))}function kt(e,r){const t=[.3333333333333333,.6666666666666666],s=[1/3];let n=0;for(const o of t)for(const u of s){const f=Math.hypot((e-o)*1.2,r-u);n=Math.max(n,1-X(f/.28))}return n}async function $t(e){let r=[];try{r=await lt(e)}catch{r=[]}const t=Ut(e),s=e.width,n=e.height,o=r[0]??null,u=o?(o.x+o.w/2)/s:.5,f=o?(o.y+o.h/2)/n:.5,h=o?o.h/n:0,i=o?o.y/n:0,x=o?kt(u,f*1.05):.5,m=[];let v=100;o?(i<.04?(m.push({level:"bad",text:`头顶几乎贴边（${(i*100).toFixed(0)}%），容易显压抑`}),v-=18):i>.3?(m.push({level:"warn",text:`头顶空了 ${(i*100).toFixed(0)}%，剪一刀会更紧`}),v-=10):m.push({level:"ok",text:`头顶留白 ${(i*100).toFixed(0)}%，舒服`}),h>.72?(m.push({level:"warn",text:"脸太满，肩膀容易出画"}),v-=8):h<.1&&(m.push({level:"warn",text:`脸只占 ${(h*100).toFixed(0)}%，人太小`}),v-=12),x>.6?m.push({level:"ok",text:"脸基本落在三分位，构图稳"}):u>.44&&u<.56?(m.push({level:"warn",text:"人在正中间，稍微偏一点会更有故事感"}),v-=6):(m.push({level:"warn",text:"主体位置略偏，可以往三分线挪"}),v-=8),v+=x*20):(m.push({level:"bad",text:"没找到人脸：构图只能按整体画面判断"}),v-=30),Math.abs(t)>1.6?(m.push({level:Math.abs(t)>5?"bad":"warn",text:`画面斜了约 ${t.toFixed(1)}°，校正一下更专业`}),v-=Math.min(20,Math.abs(t)*2.5)):m.push({level:"ok",text:"水平基本正"});let g=null;if(o&&(i<.06||i>.24||x<.5)){const c=X(h*1.55),l=X(i+h/2-c/2-(.1-i)*.5),b=4/5;let d=c*b*(n/s);d=X(d);let M=X(u-d/2);const p=X(l);g={x:M,y:p,w:d,h:c},(g.w<.25||g.h<.25)&&(g=null)}return{faceCount:r.length,faceCx:u,faceCy:f,faceRatio:h,headroom:i,thirds:x,tilt:t,crop:g,tips:m,score:Math.max(0,Math.min(100,Math.round(v)))}}function qt(e,r){const t=Math.round(r.x*e.width),s=Math.round(r.y*e.height),n=Math.max(16,Math.round(r.w*e.width)),o=Math.max(16,Math.round(r.h*e.height)),u=document.createElement("canvas");u.width=n,u.height=o;const f=u.getContext("2d");return f&&(f.imageSmoothingQuality="high",f.drawImage(e.bitmap,t,s,n,o,0,0,n,o)),u}function Vt(e,r){const t=r*Math.PI/180,s=Math.abs(Math.sin(t)),n=Math.abs(Math.cos(t)),o=Math.round(e.width*n+e.height*s),u=Math.round(e.width*s+e.height*n),f=document.createElement("canvas");f.width=o,f.height=u;const h=f.getContext("2d");return h&&(h.translate(o/2,u/2),h.rotate(t),h.drawImage(e.bitmap,-e.width/2,-e.height/2)),f}const Nt=`
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2((aPos.x + 1.0) * 0.5, 1.0 - (aPos.y + 1.0) * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,Pt=`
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
uniform float uPeaking;
uniform float uZebra;
uniform float uZebraThreshold;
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

// 5 点拉普拉斯：合焦峰值（和 BMD 的 5×5 思路一致，这里取轻量版）
float laplacian(vec2 uv, vec2 px) {
  float c = dot(texture2D(uTex, uv).rgb, vec3(0.299, 0.587, 0.114));
  float l = dot(texture2D(uTex, uv - vec2(px.x, 0.0)).rgb, vec3(0.299, 0.587, 0.114));
  float r = dot(texture2D(uTex, uv + vec2(px.x, 0.0)).rgb, vec3(0.299, 0.587, 0.114));
  float u = dot(texture2D(uTex, uv - vec2(0.0, px.y)).rgb, vec3(0.299, 0.587, 0.114));
  float d = dot(texture2D(uTex, uv + vec2(0.0, px.y)).rgb, vec3(0.299, 0.587, 0.114));
  return abs(4.0 * c - l - r - u - d);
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

  // ---------- 监看叠加：合焦峰值 ----------
  if (uPeaking > 0.5) {
    vec2 tpx = vec2(1.0) / vec2(textureSize(uTex, 0));
    float edge = laplacian(uv, tpx);
    if (edge > 0.075) {
      c = mix(c, vec3(1.0, 0.25, 0.15), 0.85);
    }
  }

  // ---------- 监看叠加：高光斑马纹 ----------
  if (uZebra > 0.5) {
    float lz = dot(c, vec3(0.299, 0.587, 0.114));
    if (lz > uZebraThreshold) {
      float stripe = step(0.5, fract((uv.x + uv.y) * 90.0));
      c = mix(c, vec3(1.0), 0.55 * stripe);
    }
  }

  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;class Yt{constructor(r){this.uni={},this.hasMask=!1,this.lastMask=null,this.lastLut=null,this.lastLut3d=null,this.canvas=r??document.createElement("canvas");const t=this.canvas.getContext("webgl",{alpha:!1,antialias:!1,preserveDrawingBuffer:!0});if(!t)throw new Error("浏览器没开 WebGL，调色只能用降级模式");this.gl=t;const s=(i,x)=>{const m=t.createShader(i);if(t.shaderSource(m,x),t.compileShader(m),!t.getShaderParameter(m,t.COMPILE_STATUS))throw new Error("着色器编译失败："+(t.getShaderInfoLog(m)||""));return m},n=t.createProgram();if(t.attachShader(n,s(t.VERTEX_SHADER,Nt)),t.attachShader(n,s(t.FRAGMENT_SHADER,Pt)),t.linkProgram(n),!t.getProgramParameter(n,t.LINK_STATUS))throw new Error("着色器链接失败："+(t.getProgramInfoLog(n)||""));this.program=n,t.useProgram(n);const o=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,o),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),t.STATIC_DRAW);const u=t.getAttribLocation(n,"aPos");t.enableVertexAttribArray(u),t.vertexAttribPointer(u,2,t.FLOAT,!1,0,0);const f=i=>{const x=t.createTexture();return t.activeTexture(t.TEXTURE0+i),t.bindTexture(t.TEXTURE_2D,x),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),x};this.tex=f(0),this.lutTex=f(1),this.maskTex=f(2),this.lut3dTex=f(3);for(const i of["uTex","uLut","uMask","uHasMask","uSatLut","uStrength","uSubject","uBg","uRim","uCurve","uWarm","uSat","uVig","uLift","uRoll","uGrain","uFlipX","uDenoise","uSharpen","uTint","uHdr","uPeaking","uZebra","uZebraThreshold","uHasLut3d","uLut3dSize","uLut3dAmount","uLut3d","uTexSize","uExp","uZoom"])this.uni[i]=t.getUniformLocation(n,i);t.uniform1i(this.uni.uTex,0),t.uniform1i(this.uni.uLut,1),t.uniform1i(this.uni.uMask,2),t.uniform1i(this.uni.uLut3d,3),t.uniform1f(this.uni.uHasLut3d,0);const h=new Uint8Array(256*4);for(let i=0;i<256;i++)h[i*4]=i,h[i*4+1]=i,h[i*4+2]=i,h[i*4+3]=255;this.setLutRaw(h)}isLost(){return this.gl.isContextLost()}maskActive(){return this.hasMask}setLutRaw(r){const t=this.gl;t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,this.lutTex),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,256,1,0,t.RGBA,t.UNSIGNED_BYTE,r)}setLut(r){if(this.lastLut===r)return;this.lastLut=r;const t=new Uint8Array(256*4);for(let s=0;s<256;s++)t[s*4]=r.r[s],t[s*4+1]=r.g[s],t[s*4+2]=r.b[s],t[s*4+3]=255;this.setLutRaw(t)}setMask(r,t,s){const n=this.gl;if(n.useProgram(this.program),!r||r.length!==t*s){this.hasMask=!1,this.lastMask=null;return}if(this.lastMask===r&&this.hasMask)return;this.lastMask=r;const o=new Uint8Array(t*s*4);for(let u=0;u<t*s;u++)o[u*4+3]=r[u],o[u*4]=255,o[u*4+1]=255,o[u*4+2]=255;n.activeTexture(n.TEXTURE2),n.bindTexture(n.TEXTURE_2D,this.maskTex),n.texImage2D(n.TEXTURE_2D,0,n.RGBA,t,s,0,n.RGBA,n.UNSIGNED_BYTE,o),this.hasMask=!0}setLut3d(r,t){const s=this.gl;if(s.useProgram(this.program),!r){s.uniform1f(this.uni.uHasLut3d,0),this.lastLut3d=null;return}if(this.lastLut3d===r.pixels){s.uniform1f(this.uni.uHasLut3d,1),s.uniform1f(this.uni.uLut3dSize,t);return}this.lastLut3d=r.pixels,s.activeTexture(s.TEXTURE3),s.bindTexture(s.TEXTURE_2D,this.lut3dTex),s.pixelStorei(s.UNPACK_ALIGNMENT,1),s.texImage2D(s.TEXTURE_2D,0,s.RGBA,r.width,r.height,0,s.RGBA,s.UNSIGNED_BYTE,r.pixels),s.uniform1f(this.uni.uHasLut3d,1),s.uniform1f(this.uni.uLut3dSize,t)}setLut3dAmount(r){this.gl.useProgram(this.program),this.gl.uniform1f(this.uni.uLut3dAmount,Math.max(0,Math.min(1,r)))}render(r,t,s,n,o,u=!1,f=0,h=0,i=1,x=1,m=!1,v=!1,g=.92){const a=this.gl;if(a.isContextLost())throw new Error("WebGL 上下文丢了");(this.canvas.width!==t||this.canvas.height!==s)&&(this.canvas.width=t,this.canvas.height=s),a.viewport(0,0,t,s),a.useProgram(this.program),a.uniform2f(this.uni.uTexSize,t,s),a.uniform1f(this.uni.uExp,i),a.uniform1f(this.uni.uZoom,x),a.activeTexture(a.TEXTURE0),a.bindTexture(a.TEXTURE_2D,this.tex),a.texImage2D(a.TEXTURE_2D,0,a.RGBA,a.RGBA,a.UNSIGNED_BYTE,r),this.setLut(n);const c=this.uni,l=o.strength>0;return a.uniform1f(c.uHasMask,this.hasMask&&l?1:0),a.uniform1f(c.uSatLut,n.saturation),a.uniform1f(c.uStrength,l?o.strength:1),a.uniform1f(c.uSubject,l?o.subject:0),a.uniform1f(c.uBg,l?o.bg:0),a.uniform1f(c.uRim,l?o.rim:0),a.uniform1f(c.uCurve,l?o.curve:0),a.uniform1f(c.uWarm,l?o.warm:0),a.uniform1f(c.uSat,l?o.sat:1),a.uniform1f(c.uVig,l?o.vignette:0),a.uniform1f(c.uLift,l?o.lift:0),a.uniform1f(c.uRoll,l?o.roll:0),a.uniform1f(c.uGrain,l?o.grain:0),a.uniform1f(c.uFlipX,u?1:0),a.uniform1f(c.uDenoise,l?o.denoise??0:0),a.uniform1f(c.uSharpen,f),a.uniform1f(c.uTint,l?o.tint??0:0),a.uniform1f(c.uHdr,h),a.uniform1f(c.uPeaking,m?1:0),a.uniform1f(c.uZebra,v?1:0),a.uniform1f(c.uZebraThreshold,g),a.drawArrays(a.TRIANGLE_STRIP,0,4),this.canvas}toBlob(r,t){return new Promise((s,n)=>{this.canvas.toBlob(o=>o?s(o):n(new Error("导出失败")),r,t)})}dispose(){this.gl.isContextLost()||this.gl.getExtension("WEBGL_lose_context")?.loseContext()}}function Kt({kind:e,current:r,onApply:t,compact:s=!1}){const[n,o]=F.useState([]),[u,f]=F.useState(""),[h,i]=F.useState(!1),x=F.useCallback(()=>o(ht(e)),[e]);F.useEffect(()=>{x()},[x]);const m=()=>{if(!u.trim()){B("先给预设起个名字");return}mt(u,r,e),f(""),x(),i(!0),B(`已保存预设「${u.trim()}」`)},v=l=>{ft(l.id),x(),B(`已删除「${l.name}」`)},g=l=>{const b=window.prompt("改个名字",l.name);b&&(gt(l.id,b),x())},a=()=>{const l=xt(),b=new Blob([l],{type:"application/json"}),d=URL.createObjectURL(b),M=document.createElement("a");M.href=d,M.download="图匣-预设.json",M.click(),window.setTimeout(()=>URL.revokeObjectURL(d),2e3),B("已导出预设文件")},c=l=>{l.text().then(b=>{try{const d=vt(b);x(),B(`导入了 ${d} 个预设`)}catch(d){B(d instanceof Error?d.message:"导入失败")}})};return A.jsxs("div",{className:"upb"+(s?" upb-compact":""),children:[A.jsxs("div",{className:"upb-row",children:[A.jsx("input",{className:"upb-name",value:u,placeholder:"给这套参数起个名字",maxLength:20,onChange:l=>f(l.target.value),onKeyDown:l=>{l.key==="Enter"&&m()}}),A.jsx("button",{className:"rt-btn",onClick:m,children:"存为预设"}),A.jsxs("button",{className:"rt-btn"+(h?" on":""),onClick:()=>i(l=>!l),children:["我的预设 ",n.length?`(${n.length})`:""]})]}),h&&A.jsxs(A.Fragment,{children:[A.jsxs("div",{className:"upb-list",children:[n.length===0&&A.jsx("span",{className:"upb-empty",children:"还没有预设：调好参数后点「存为预设」"}),n.map(l=>A.jsxs("span",{className:"upb-chip",children:[A.jsx("button",{className:"upb-apply",onClick:()=>{t(l),B(`已套用「${l.name}」`)},onContextMenu:b=>{b.preventDefault(),g(l)},title:"点击套用",children:l.name}),A.jsx("button",{className:"upb-ren","aria-label":`重命名 ${l.name}`,onClick:()=>g(l),children:"✎"}),A.jsx("button",{className:"upb-del","aria-label":`删除 ${l.name}`,onClick:()=>v(l),children:"×"})]},l.id))]}),A.jsxs("div",{className:"upb-row upb-io",children:[A.jsx("button",{className:"rt-btn",onClick:a,children:"导出全部"}),A.jsxs("label",{className:"rt-btn upb-import",children:["导入",A.jsx("input",{type:"file",accept:"application/json,.json",onChange:l=>{const b=l.currentTarget.files?.[0];b&&c(b),l.currentTarget.value=""}})]}),A.jsx("span",{className:"upb-hint",children:"存在本机，换手机用导出/导入搬过去"})]})]})]})}export{It as D,ct as L,Yt as P,Xt as a,Wt as b,Ft as c,jt as d,Zt as e,zt as f,Ht as g,$t as h,Ot as i,Dt as j,Kt as k,qt as l,Vt as r};
