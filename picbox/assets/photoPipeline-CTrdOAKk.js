import{b as st}from"./segment-It3YdLtQ.js";const J=.2126,Q=.7152,Z=.0722,H=1e-5,ct=5e5,ut=.45,at=.03,ht=.19,V=.5,lt=[.46,.54],mt=.05,rt=1.5,gt=.88,ft=1.28,xt=.96,Mt=1.07,C=.85,F=1.18,vt=16e6,pt=8192,yt={exposure:0,contrast:0,saturation:0,temperature:0},S=(t,i,e)=>t<i?i:t>e?e:t,w=t=>t<0?0:t>1?1:t;function k(t,i,e){if(!(i>0))return 0;const c=w(e)*i;let n=0;for(let o=0;o<t.length;o++)if(n+=t[o],n>=c)return(o+.5)/t.length;return(t.length-.5)/t.length}function Lt(t,i=ct){const{width:e,height:c,data:n}=t,o=Math.max(1,e*c),s=Math.max(1,Math.round(Math.sqrt(o/Math.max(1,i)))),f=new Uint32Array(256),a=new Uint32Array(256),r=new Uint32Array(256),u=new Uint32Array(256),m=new Float64Array(256),M=new Float64Array(256),l=new Float64Array(256),h=[0,0,0],g=[0,0,0];let E=0,A=0,p=0,x=0;for(let R=0;R<c;R+=s){const y=R*e*4;for(let L=0;L<e;L+=s){const D=y+L*4;if(n[D+3]<8)continue;const B=n[D]/255,I=n[D+1]/255,P=n[D+2]/255;f[n[D]]++,a[n[D+1]]++,r[n[D+2]]++,h[0]+=B,h[1]+=I,h[2]+=P,g[0]+=B*B,g[1]+=I*I,g[2]+=P*P;const O=J*B+Q*I+Z*P;E+=O,A+=O*O;const q=Math.min(255,Math.max(0,Math.round(O*255)));u[q]++,m[q]+=B,M[q]+=I,l[q]+=P,p+=Math.max(B,I,P)-Math.min(B,I,P),x++}}const v=Math.max(1,x),_=[0,1,2].map(R=>{const y=h[R]/v,L=Math.sqrt(Math.max(0,g[R]/v-y*y));return{hist:[f,a,r][R],mean:y,std:L}}),b=E/v,d=Math.sqrt(Math.max(0,A/v-b*b)),U=k(u,x,.5),G=k(u,x,.01),$=k(u,x,.99),z=k(u,x,1-at),N=Math.max(1,Math.round(x*at));let j=N,tt=0,et=0,nt=0;for(let R=255;R>=0&&j>0;R--){const y=u[R];if(!y)continue;const L=Math.min(y,j);tt+=m[R]/y*L,et+=M[R]/y*L,nt+=l[R]/y*L,j-=L}const Y=Math.max(1,N-j),it=[tt/Y,et/Y,nt/Y];return{width:e,height:c,sampled:x,channels:_,lumaHist:u,lumaMean:b,lumaStd:d,medianLuma:U,p01:G,p99:$,avgChroma:p/v,highlight:it,highlightThreshold:z,lumaBinR:m,lumaBinG:M,lumaBinB:l}}function Tt(t){const[i,e,c]=t.channels,n=Math.max(i.mean,H),o=Math.max(e.mean,H),s=Math.max(c.mean,H),f=S(o/n,C,F),a=S(o/s,C,F),r=[1+(f-1)*V,1,1+(a-1)*V],[u,m,M]=t.highlight,l=Math.max(m,H),h=[1+(S(u/l,C,F)-1)*V,1,1+(S(M/l,C,F)-1)*V],g=Math.max(...t.highlight)-Math.min(...t.highlight),E=w((t.avgChroma-g)/Math.max(t.avgChroma,.05)),A=Math.max(Math.abs(h[0]-1),Math.abs(h[2]-1));let p=ut*(.5+E);A>.6&&(p=Math.min(p,.25)),p=S(p,.1,.8);const x=1-p,v=[S(x*r[0]+p*h[0],C,F),1,S(x*r[2]+p*h[2],C,F)];return{grayWorld:r,highlightGain:h,gains:v,highlightWeight:p}}function _t(t,i){const{grayWorld:e,highlightGain:c,gains:n,highlightWeight:o}=Tt(t),s=new Float64Array(256);let f=0;for(let b=0;b<256;b++){const d=t.lumaHist[b];if(!d)continue;const U=t.lumaBinR[b]/d*n[0],G=t.lumaBinG[b]/d,$=t.lumaBinB[b]/d*n[2],z=J*U+Q*G+Z*$,N=Math.min(255,Math.max(0,Math.round(z*255)));s[N]+=d,f+=d}const a=k(s,f,.5),r=k(s,f,.01),u=k(s,f,.99),M=.006+Math.max(0,u-r)*mt;let l=w(r-M),h=w(u+M);if(h-l<.02){const b=(l+h)/2;l=w(b-.1),h=w(b+.1)}let g=1/Math.max(h-l,H);if(g>rt){const b=(l+h)/2;g=rt,l=w(b-.5/g),h=w(b+.5/g)}const E=w((a-l)*g),[A,p]=lt,x=S(.5+(.5-E)*.3,A,p),v=S(Math.log(Math.max(E,.02))/Math.log(x),gt,ft),_=S(ht/Math.max(t.avgChroma,.03),xt,Mt);return{stats:t,refStats:i,gains:n,grayWorld:e,highlightGain:c,highlightWeight:o,gamma:v,targetLuma:x,medianLuma:t.medianLuma,medianAfterWb:a,p01:t.p01,p99:t.p99,contrastLo:l,contrastHi:h,contrastScale:g,saturation:_,avgChroma:t.avgChroma}}function bt(t){return{exposureEv:S(t.exposure,-100,100)/100*.6,contrastScale:1+S(t.contrast,-100,100)/100*.6,saturationScale:1+S(t.saturation,-100,100)/100*.6,temperature:S(t.temperature,-100,100)/100}}function Dt(t,i){const e=Math.max(0,Math.min(1,i));if(e>=.999)return t;const c=(n,o)=>o+(n-o)*e;return{...t,gains:[c(t.gains[0],1),1,c(t.gains[2],1)],gamma:c(t.gamma,1),contrastLo:c(t.contrastLo,0),contrastHi:c(t.contrastHi,1),contrastScale:c(t.contrastScale,1),saturation:c(t.saturation,1)}}function Ut(t,i){const{exposureEv:e,contrastScale:c,saturationScale:n,temperature:o}=bt(i),s=Math.pow(2,e),f=[1+.16*o,1+.02*o,1-.14*o],a=S(t.saturation*n,.1,2.4),r=[];for(let M=0;M<3;M++){const l=new Float32Array(256);for(let h=0;h<256;h++){let g=h/255;g*=t.gains[M],g=w((g-t.contrastLo)*t.contrastScale),g=Math.pow(g,1/t.gamma),g*=s*f[M],g=.5+(g-.5)*c,l[h]=w(g)}r.push(l)}const u=t.refStats;if(u){const M=[t.stats.channels[0].hist,t.stats.channels[1].hist,t.stats.channels[2].hist],l=Math.max(1,t.stats.sampled);for(let h=0;h<3;h++){const g=r[h],E=M[h];let A=0,p=0;for(let d=0;d<256;d++){const U=E[d];if(!U)continue;const G=g[d];A+=G*U,p+=G*G*U}const x=A/l,v=Math.sqrt(Math.max(0,p/l-x*x)),_=u.channels[h].mean,b=u.channels[h].std;if(!(v<.01||b<1e-4))for(let d=0;d<256;d++)g[d]=w((g[d]-x)/v*b+_)}}const m=M=>{const l=new Uint8ClampedArray(256);for(let h=0;h<256;h++)l[h]=Math.round(w(M[h])*255);return l};return{r:m(r[0]),g:m(r[1]),b:m(r[2]),saturation:a}}function Gt(t,i,e=0,c=t.length/4){const{r:n,g:o,b:s,saturation:f}=i;let a=Math.max(0,Math.floor(e))*4;const r=Math.min(t.length,Math.ceil(c)*4);if(f===1){for(;a<r;a+=4)t[a]=n[t[a]],t[a+1]=o[t[a+1]],t[a+2]=s[t[a+2]];return}const u=1-f;for(;a<r;a+=4){const m=n[t[a]],M=o[t[a+1]],l=s[t[a+2]],h=J*m+Q*M+Z*l;t[a]=h*u+m*f,t[a+1]=h*u+M*f,t[a+2]=h*u+l*f}}function Bt(t,i){const e=Math.max(1,t*i),c=Math.sqrt(vt/e),n=pt/Math.max(t,i);return Math.min(1,c,n)}const T=t=>({subject:0,bg:0,rim:0,curve:.35,sat:1,warm:0,vignette:0,lift:0,roll:0,grain:0,strength:1,...t}),ot=[T({id:"none",name:"不改",hint:"只用数据推算的结果",group:"clean",strength:0,curve:0}),T({id:"leica-classic",name:"徕卡经典",hint:"暗部压沉、中间调厚实、绿色微冷，像 M 系直出",group:"leica",curve:.62,sat:.93,warm:.03,vignette:.24,lift:-.1,roll:.24,grain:.012,strength:1}),T({id:"leica-vivid",name:"徕卡鲜艳",hint:"饱和度上来但不刺眼，红色有厚度",group:"leica",curve:.5,sat:1.14,warm:.05,vignette:.16,lift:-.05,roll:.2,grain:.01,strength:1}),T({id:"leica-mono",name:"徕卡黑白",hint:"黑白里保留层次，不是死灰一片",group:"leica",curve:.72,sat:0,vignette:.26,lift:-.08,roll:.18,grain:.014,strength:1}),T({id:"leica-night",name:"徕卡夜",hint:"夜景专用：压噪、保高光、暗部留一点蓝",group:"leica",curve:.58,sat:.96,warm:-.04,vignette:.28,lift:-.06,roll:.34,grain:.01,denoise:.45,strength:1}),T({id:"pop",name:"主体提亮",hint:"背景压暗、人物提亮，人一下从画面里跳出来",group:"portrait",subject:.5,bg:.8,rim:.18,curve:.42,sat:1.05,vignette:.18,lift:-.05,strength:.95}),T({id:"pop-hard",name:"背景压黑",hint:"背景几乎压到黑，只留人物，海报感",group:"portrait",subject:.55,bg:1,rim:.22,curve:.55,sat:1.08,warm:.06,vignette:.3,lift:-.1,roll:.2,grain:.012,strength:1}),T({id:"studio",name:"棚拍人像",hint:"干净的亮人物 + 柔和背景，像补了反光板",group:"portrait",subject:.45,bg:.3,rim:.2,curve:.28,sat:.98,warm:.04,lift:.08,roll:.25,strength:.9}),T({id:"rim",name:"轮廓光",hint:"人物边缘一圈亮，背景压沉，电影海报常用",group:"portrait",subject:.3,bg:.86,rim:.5,curve:.45,sat:1.02,warm:-.04,vignette:.22,lift:-.06,grain:.02,strength:1}),T({id:"backlight",name:"逆光救回",hint:"背景高光滚降、人物脸提亮，欠曝的人像能救",group:"portrait",subject:.7,bg:.12,rim:.15,curve:.2,sat:1.02,warm:.05,lift:.12,roll:.45,strength:1}),T({id:"cine",name:"电影感",hint:"低饱和、压黑位、高光滚降，稳",group:"cinema",curve:.55,sat:.92,warm:-.03,vignette:.24,lift:-.06,roll:.35,grain:.015,strength:1}),T({id:"teal",name:"青橙",hint:"阴影走青、高光走橙，好莱坞那味",group:"cinema",curve:.5,sat:1.06,warm:.08,vignette:.28,lift:-.04,roll:.3,grain:.012,strength:1}),T({id:"noir",name:"黑白电影",hint:"彻底去色 + 强对比 + 明显的颗粒",group:"cinema",curve:.75,sat:0,vignette:.34,lift:-.12,grain:.012,strength:1}),T({id:"noir-subject",name:"黑白 + 人物",hint:"黑白底子，只把人物提出来提亮",group:"cinema",subject:.4,bg:.5,rim:.3,curve:.6,sat:0,vignette:.26,lift:-.08,grain:.02,strength:1}),T({id:"clean",name:"干净通透",hint:"提亮中间调、去掉灰雾，适合日常",group:"clean",curve:.3,sat:1.04,lift:.1,roll:.2,strength:.9}),T({id:"fresh",name:"日系清透",hint:"偏亮、低反差、微冷，空气感",group:"clean",curve:.18,sat:.96,warm:-.06,lift:.14,roll:.18,strength:.9}),T({id:"film",name:"胶片",hint:"褪色、绿阴影、颗粒",group:"clean",curve:.35,sat:.88,warm:.06,lift:.12,vignette:.14,grain:.025,roll:.22,strength:1}),T({id:"cyber",name:"赛博霓虹",hint:"品红配青，夜街和招牌最合适",group:"mood",curve:.5,sat:1.25,warm:-.03,vignette:.28,lift:.05,roll:.25,grain:.012,strength:1}),T({id:"gold",name:"黑金夜景",hint:"暗部压死、高光出金，城市夜景",group:"mood",curve:.65,sat:1.06,warm:.1,vignette:.32,lift:-.14,roll:.3,grain:.015,strength:1}),T({id:"vintage",name:"复古暖调",hint:"发黄、褪色，像老照片",group:"mood",curve:.32,sat:.82,warm:.16,lift:.16,vignette:.2,grain:.012,strength:1}),T({id:"moody",name:"情绪暗调",hint:"整体压暗、留一点暖，适合夜色和人像",group:"mood",subject:.3,bg:.35,curve:.5,sat:.92,warm:.05,vignette:.3,lift:-.08,roll:.25,grain:.015,strength:1})];function It(t){return ot.find(i=>i.id===t)??ot[0]}function dt(t,i,e){if(!t||t.length!==i*e)return null;const c=new Float32Array(i*e),n=3,o=new Float32Array(i*e);for(let s=0;s<e;s++){let f=0;const a=s*i;for(let r=-n;r<=n;r++)f+=t[a+Math.min(i-1,Math.max(0,r))]/255;for(let r=0;r<i;r++){o[a+r]=f/(2*n+1);const u=Math.max(0,Math.min(i-1,r-n)),m=Math.max(0,Math.min(i-1,r+n+1));f+=(t[a+m]-t[a+u])/255}}for(let s=0;s<i;s++){let f=0;for(let a=-n;a<=n;a++)f+=o[Math.min(e-1,Math.max(0,a))*i+s]/(2*n+1);for(let a=0;a<e;a++){c[a*i+s]=f;const r=Math.max(0,a-n),u=Math.min(e-1,a+n+1);f+=o[u*i+s]/(2*n+1)-o[r*i+s]/(2*n+1)}}return c}function K(t,i){return i<=0?t:t+Math.sin((t-.5)*Math.PI)*(t-.5)*i*.9}function W(t,i,e){const c=Math.max(0,Math.min(1,(e-t)/(i-t)));return c*c*(3-2*c)}function Pt(t,i,e,c,n){if(n.strength<=0)return;const o=dt(c,i,e),s=i/2,f=e/2,a=Math.hypot(s,f),r=Math.max(0,Math.min(1,n.strength));for(let u=0;u<e;u++)for(let m=0;m<i;m++){const M=(u*i+m)*4;if(t[M+3]===0)continue;let l=t[M]/255,h=t[M+1]/255,g=t[M+2]/255;const E=o?Math.min(1,o[u*i+m]):0,A=1-E;if(n.subject>0&&E>0){const x=1+n.subject*E*.32*(1-W(.45,.95,.299*l+.587*h+.114*g));l*=x,h*=x,g*=x}if(n.bg>0&&o){const x=1-n.bg*W(0,.75,A)*.88;l*=x,h*=x,g*=x;const v=.299*l+.587*h+.114*g,_=n.bg*A*.35;l+=(v-l)*_,h+=(v-h)*_,g+=(v-g)*_}const p=.299*l+.587*h+.114*g;if(n.lift!==0){const x=n.lift*(1-W(0,.6,p));l+=x,h+=x,g+=x}if(n.roll>0){const x=1-n.roll*W(.55,1,p)*.45;l*=x,h*=x,g*=x}if(n.curve>0&&(l=K(l,n.curve),h=K(h,n.curve),g=K(g,n.curve)),n.warm!==0&&(l+=n.warm*.07,g-=n.warm*.07),n.sat!==1){const x=.299*l+.587*h+.114*g;l=x+(l-x)*n.sat,h=x+(h-x)*n.sat,g=x+(g-x)*n.sat}if(n.rim>0&&o){const x=Math.max(0,Math.min(1,W(.3,.5,E)*(1-W(.5,.8,E))));if(x>0){const v=n.rim*x*.22;l+=v,h+=v,g+=v}}if(n.vignette>0){const x=Math.hypot(m-s,u-f)/a,v=1-n.vignette*W(.45,1,x);l*=v,h*=v,g*=v}if(n.grain>0){const v=(((m*73856093^u*19349663)&1023)/1023-.5)*n.grain*.16;l+=v,h+=v,g+=v}t[M]=t[M]+(l*255-t[M])*r,t[M+1]=t[M+1]+(h*255-t[M+1])*r,t[M+2]=t[M+2]+(g*255-t[M+2])*r}}const X=t=>Math.max(0,Math.min(1,t));function Et(t){const e=Math.max(1,Math.round(t.height/t.width*160)),c=document.createElement("canvas");c.width=160,c.height=e;const n=c.getContext("2d",{willReadFrequently:!0});if(!n)return 0;n.drawImage(t.bitmap,0,0,160,e);const o=n.getImageData(0,0,160,e).data,s=new Float32Array(160*e);for(let r=0,u=0;r<o.length;r+=4,u++)s[u]=(.299*o[r]+.587*o[r+1]+.114*o[r+2])/255;let f=0,a=0;for(let r=1;r<e-1;r++)for(let u=1;u<159;u++){const m=r*160+u,M=-s[m-160-1]-2*s[m-1]-s[m+160-1]+s[m-160+1]+2*s[m+1]+s[m+160+1],l=-s[m-160-1]-2*s[m-160]-s[m-160+1]+s[m+160-1]+2*s[m+160]+s[m+160+1],h=Math.hypot(M,l);if(h<.12)continue;const g=Math.atan2(M,Math.abs(l)+1e-6)*180/Math.PI;Math.abs(g)>25||(f+=g*h,a+=h)}return a<1?0:Math.max(-20,Math.min(20,f/a))}function St(t,i){const e=[.3333333333333333,.6666666666666666],c=[1/3];let n=0;for(const o of e)for(const s of c){const f=Math.hypot((t-o)*1.2,i-s);n=Math.max(n,1-X(f/.28))}return n}async function Wt(t){let i=[];try{i=await st(t)}catch{i=[]}const e=Et(t),c=t.width,n=t.height,o=i[0]??null,s=o?(o.x+o.w/2)/c:.5,f=o?(o.y+o.h/2)/n:.5,a=o?o.h/n:0,r=o?o.y/n:0,u=o?St(s,f*1.05):.5,m=[];let M=100;o?(r<.04?(m.push({level:"bad",text:`头顶几乎贴边（${(r*100).toFixed(0)}%），容易显压抑`}),M-=18):r>.3?(m.push({level:"warn",text:`头顶空了 ${(r*100).toFixed(0)}%，剪一刀会更紧`}),M-=10):m.push({level:"ok",text:`头顶留白 ${(r*100).toFixed(0)}%，舒服`}),a>.72?(m.push({level:"warn",text:"脸太满，肩膀容易出画"}),M-=8):a<.1&&(m.push({level:"warn",text:`脸只占 ${(a*100).toFixed(0)}%，人太小`}),M-=12),u>.6?m.push({level:"ok",text:"脸基本落在三分位，构图稳"}):s>.44&&s<.56?(m.push({level:"warn",text:"人在正中间，稍微偏一点会更有故事感"}),M-=6):(m.push({level:"warn",text:"主体位置略偏，可以往三分线挪"}),M-=8),M+=u*20):(m.push({level:"bad",text:"没找到人脸：构图只能按整体画面判断"}),M-=30),Math.abs(e)>1.6?(m.push({level:Math.abs(e)>5?"bad":"warn",text:`画面斜了约 ${e.toFixed(1)}°，校正一下更专业`}),M-=Math.min(20,Math.abs(e)*2.5)):m.push({level:"ok",text:"水平基本正"});let l=null;if(o&&(r<.06||r>.24||u<.5)){const g=X(a*1.55),E=X(r+a/2-g/2-(.1-r)*.5),A=4/5;let p=g*A*(n/c);p=X(p);let x=X(s-p/2);const v=X(E);l={x,y:v,w:p,h:g},(l.w<.25||l.h<.25)&&(l=null)}return{faceCount:i.length,faceCx:s,faceCy:f,faceRatio:a,headroom:r,thirds:u,tilt:e,crop:l,tips:m,score:Math.max(0,Math.min(100,Math.round(M)))}}function kt(t,i){const e=Math.round(i.x*t.width),c=Math.round(i.y*t.height),n=Math.max(16,Math.round(i.w*t.width)),o=Math.max(16,Math.round(i.h*t.height)),s=document.createElement("canvas");s.width=n,s.height=o;const f=s.getContext("2d");return f&&(f.imageSmoothingQuality="high",f.drawImage(t.bitmap,e,c,n,o,0,0,n,o)),s}function Ct(t,i){const e=i*Math.PI/180,c=Math.abs(Math.sin(e)),n=Math.abs(Math.cos(e)),o=Math.round(t.width*n+t.height*c),s=Math.round(t.width*c+t.height*n),f=document.createElement("canvas");f.width=o,f.height=s;const a=f.getContext("2d");return a&&(a.translate(o/2,s/2),a.rotate(e),a.drawImage(t.bitmap,-t.width/2,-t.height/2)),f}const At=`
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2((aPos.x + 1.0) * 0.5, 1.0 - (aPos.y + 1.0) * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,Rt=`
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
uniform float uTint;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

void main() {
  vec2 uv = uFlipX > 0.5 ? vec2(1.0 - vUv.x, vUv.y) : vUv;
  vec3 src = texture2D(uTex, uv).rgb;

  // ---------- 0. 降噪：3x3 均值，按亮度加权（暗部噪点多，混得多）----------
  if (uDenoise > 0.001) {
    vec2 px = vec2(1.0) / vec2(textureSize(uTex, 0));
    vec3 acc = src * 4.0;
    acc += texture2D(uTex, uv + vec2(px.x, 0.0)).rgb;
    acc += texture2D(uTex, uv - vec2(px.x, 0.0)).rgb;
    acc += texture2D(uTex, uv + vec2(0.0, px.y)).rgb;
    acc += texture2D(uTex, uv - vec2(0.0, px.y)).rgb;
    acc /= 8.0;
    float l = dot(src, vec3(0.299, 0.587, 0.114));
    float k = uDenoise * (1.0 - smoothstep(0.35, 0.8, l)) * 0.9;
    src = mix(src, acc, clamp(k, 0.0, 1.0));
  }

  // ---------- 1. 数据推算的 LUT（三通道各查一次表）----------
  vec3 c;
  c.r = texture2D(uLut, vec2(src.r, 0.5)).r;
  c.g = texture2D(uLut, vec2(src.g, 0.5)).g;
  c.b = texture2D(uLut, vec2(src.b, 0.5)).b;

  // LUT 里的饱和度
  float lg = luma(c);
  c = mix(vec3(lg), c, uSatLut);

  // ---------- 1.5 锐化（反锐化遮罩）：只给成片用，预览不开 ----------
  if (uSharpen > 0.001) {
    vec2 sp = vec2(1.0) / vec2(textureSize(uTex, 0));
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
    vec2 px = vec2(1.0) / vec2(textureSize(uMask, 0));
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

  // ---------- 5. S 曲线对比 ----------
  if (uCurve > 0.0) {
    c = c + sin((c - 0.5) * 3.14159) * (c - 0.5) * uCurve * 0.9;
  }

  // ---------- 6. 暖调 / 饱和 ----------
  c.r += uWarm * 0.07;
  c.b -= uWarm * 0.07;
  // 绿 ↔ 洋红
  c.g += uTint * 0.05;
  c.b -= uTint * 0.04;
  float lg2 = luma(c);
  c = mix(vec3(lg2), c, uSat);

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
}`;class Ft{constructor(i){this.uni={},this.hasMask=!1,this.lastMask=null,this.lastLut=null,this.canvas=i??document.createElement("canvas");const e=this.canvas.getContext("webgl",{alpha:!1,antialias:!1,preserveDrawingBuffer:!0});if(!e)throw new Error("浏览器没开 WebGL，调色只能用降级模式");this.gl=e;const c=(r,u)=>{const m=e.createShader(r);if(e.shaderSource(m,u),e.compileShader(m),!e.getShaderParameter(m,e.COMPILE_STATUS))throw new Error("着色器编译失败："+(e.getShaderInfoLog(m)||""));return m},n=e.createProgram();if(e.attachShader(n,c(e.VERTEX_SHADER,At)),e.attachShader(n,c(e.FRAGMENT_SHADER,Rt)),e.linkProgram(n),!e.getProgramParameter(n,e.LINK_STATUS))throw new Error("着色器链接失败："+(e.getProgramInfoLog(n)||""));this.program=n,e.useProgram(n);const o=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,o),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW);const s=e.getAttribLocation(n,"aPos");e.enableVertexAttribArray(s),e.vertexAttribPointer(s,2,e.FLOAT,!1,0,0);const f=r=>{const u=e.createTexture();return e.activeTexture(e.TEXTURE0+r),e.bindTexture(e.TEXTURE_2D,u),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),u};this.tex=f(0),this.lutTex=f(1),this.maskTex=f(2);for(const r of["uTex","uLut","uMask","uHasMask","uSatLut","uStrength","uSubject","uBg","uRim","uCurve","uWarm","uSat","uVig","uLift","uRoll","uGrain","uFlipX","uDenoise","uSharpen","uTint"])this.uni[r]=e.getUniformLocation(n,r);e.uniform1i(this.uni.uTex,0),e.uniform1i(this.uni.uLut,1),e.uniform1i(this.uni.uMask,2);const a=new Uint8Array(256*4);for(let r=0;r<256;r++)a[r*4]=r,a[r*4+1]=r,a[r*4+2]=r,a[r*4+3]=255;this.setLutRaw(a)}isLost(){return this.gl.isContextLost()}setLutRaw(i){const e=this.gl;e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,this.lutTex),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,256,1,0,e.RGBA,e.UNSIGNED_BYTE,i)}setLut(i){if(this.lastLut===i)return;this.lastLut=i;const e=new Uint8Array(256*4);for(let c=0;c<256;c++)e[c*4]=i.r[c],e[c*4+1]=i.g[c],e[c*4+2]=i.b[c],e[c*4+3]=255;this.setLutRaw(e)}setMask(i,e,c){const n=this.gl;if(!i||i.length!==e*c){this.hasMask=!1,this.lastMask=null;return}if(this.lastMask===i&&this.hasMask)return;this.lastMask=i;const o=new Uint8Array(e*c*4);for(let s=0;s<e*c;s++)o[s*4+3]=i[s],o[s*4]=255,o[s*4+1]=255,o[s*4+2]=255;n.activeTexture(n.TEXTURE2),n.bindTexture(n.TEXTURE_2D,this.maskTex),n.texImage2D(n.TEXTURE_2D,0,n.RGBA,e,c,0,n.RGBA,n.UNSIGNED_BYTE,o),this.hasMask=!0}render(i,e,c,n,o,s=!1,f=0){const a=this.gl;if(a.isContextLost())throw new Error("WebGL 上下文丢了");(this.canvas.width!==e||this.canvas.height!==c)&&(this.canvas.width=e,this.canvas.height=c),a.viewport(0,0,e,c),a.useProgram(this.program),a.activeTexture(a.TEXTURE0),a.bindTexture(a.TEXTURE_2D,this.tex),a.texImage2D(a.TEXTURE_2D,0,a.RGBA,a.RGBA,a.UNSIGNED_BYTE,i),this.setLut(n);const r=this.uni,u=o.strength>0;return a.uniform1f(r.uHasMask,this.hasMask&&u?1:0),a.uniform1f(r.uSatLut,n.saturation),a.uniform1f(r.uStrength,u?o.strength:1),a.uniform1f(r.uSubject,u?o.subject:0),a.uniform1f(r.uBg,u?o.bg:0),a.uniform1f(r.uRim,u?o.rim:0),a.uniform1f(r.uCurve,u?o.curve:0),a.uniform1f(r.uWarm,u?o.warm:0),a.uniform1f(r.uSat,u?o.sat:1),a.uniform1f(r.uVig,u?o.vignette:0),a.uniform1f(r.uLift,u?o.lift:0),a.uniform1f(r.uRoll,u?o.roll:0),a.uniform1f(r.uGrain,u?o.grain:0),a.uniform1f(r.uFlipX,s?1:0),a.uniform1f(r.uDenoise,u?o.denoise??0:0),a.uniform1f(r.uSharpen,f),a.uniform1f(r.uTint,u?o.tint??0:0),a.drawArrays(a.TRIANGLE_STRIP,0,4),this.canvas}toBlob(i,e){return new Promise((c,n)=>{this.canvas.toBlob(o=>o?c(o):n(new Error("导出失败")),i,e)})}dispose(){this.gl.isContextLost()||this.gl.getExtension("WEBGL_lose_context")?.loseContext()}}export{yt as D,ot as L,Ft as P,Ut as a,Dt as b,Gt as c,_t as d,Pt as e,It as f,Lt as g,Wt as h,Bt as i,bt as j,kt as k,Ct as r};
