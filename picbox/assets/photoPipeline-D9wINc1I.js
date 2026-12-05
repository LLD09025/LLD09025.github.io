import{b as st}from"./segment-It3YdLtQ.js";const J=.2126,Q=.7152,Z=.0722,X=1e-5,ct=5e5,ut=.45,at=.03,ht=.19,V=.5,lt=[.46,.54],mt=.05,rt=1.5,gt=.88,ft=1.28,xt=.96,vt=1.07,C=.85,H=1.18,Mt=16e6,pt=8192,yt={exposure:0,contrast:0,saturation:0,temperature:0},E=(t,o,e)=>t<o?o:t>e?e:t,w=t=>t<0?0:t>1?1:t;function k(t,o,e){if(!(o>0))return 0;const s=w(e)*o;let n=0;for(let r=0;r<t.length;r++)if(n+=t[r],n>=s)return(r+.5)/t.length;return(t.length-.5)/t.length}function Lt(t,o=ct){const{width:e,height:s,data:n}=t,r=Math.max(1,e*s),i=Math.max(1,Math.round(Math.sqrt(r/Math.max(1,o)))),f=new Uint32Array(256),u=new Uint32Array(256),a=new Uint32Array(256),h=new Uint32Array(256),c=new Float64Array(256),v=new Float64Array(256),m=new Float64Array(256),l=[0,0,0],g=[0,0,0];let S=0,A=0,p=0,x=0;for(let R=0;R<s;R+=i){const y=R*e*4;for(let L=0;L<e;L+=i){const D=y+L*4;if(n[D+3]<8)continue;const B=n[D]/255,I=n[D+1]/255,P=n[D+2]/255;f[n[D]]++,u[n[D+1]]++,a[n[D+2]]++,l[0]+=B,l[1]+=I,l[2]+=P,g[0]+=B*B,g[1]+=I*I,g[2]+=P*P;const O=J*B+Q*I+Z*P;S+=O,A+=O*O;const q=Math.min(255,Math.max(0,Math.round(O*255)));h[q]++,c[q]+=B,v[q]+=I,m[q]+=P,p+=Math.max(B,I,P)-Math.min(B,I,P),x++}}const M=Math.max(1,x),_=[0,1,2].map(R=>{const y=l[R]/M,L=Math.sqrt(Math.max(0,g[R]/M-y*y));return{hist:[f,u,a][R],mean:y,std:L}}),b=S/M,d=Math.sqrt(Math.max(0,A/M-b*b)),U=k(h,x,.5),G=k(h,x,.01),$=k(h,x,.99),z=k(h,x,1-at),N=Math.max(1,Math.round(x*at));let j=N,tt=0,et=0,nt=0;for(let R=255;R>=0&&j>0;R--){const y=h[R];if(!y)continue;const L=Math.min(y,j);tt+=c[R]/y*L,et+=v[R]/y*L,nt+=m[R]/y*L,j-=L}const Y=Math.max(1,N-j),it=[tt/Y,et/Y,nt/Y];return{width:e,height:s,sampled:x,channels:_,lumaHist:h,lumaMean:b,lumaStd:d,medianLuma:U,p01:G,p99:$,avgChroma:p/M,highlight:it,highlightThreshold:z,lumaBinR:c,lumaBinG:v,lumaBinB:m}}function Tt(t){const[o,e,s]=t.channels,n=Math.max(o.mean,X),r=Math.max(e.mean,X),i=Math.max(s.mean,X),f=E(r/n,C,H),u=E(r/i,C,H),a=[1+(f-1)*V,1,1+(u-1)*V],[h,c,v]=t.highlight,m=Math.max(c,X),l=[1+(E(h/m,C,H)-1)*V,1,1+(E(v/m,C,H)-1)*V],g=Math.max(...t.highlight)-Math.min(...t.highlight),S=w((t.avgChroma-g)/Math.max(t.avgChroma,.05)),A=Math.max(Math.abs(l[0]-1),Math.abs(l[2]-1));let p=ut*(.5+S);A>.6&&(p=Math.min(p,.25)),p=E(p,.1,.8);const x=1-p,M=[E(x*a[0]+p*l[0],C,H),1,E(x*a[2]+p*l[2],C,H)];return{grayWorld:a,highlightGain:l,gains:M,highlightWeight:p}}function _t(t,o){const{grayWorld:e,highlightGain:s,gains:n,highlightWeight:r}=Tt(t),i=new Float64Array(256);let f=0;for(let b=0;b<256;b++){const d=t.lumaHist[b];if(!d)continue;const U=t.lumaBinR[b]/d*n[0],G=t.lumaBinG[b]/d,$=t.lumaBinB[b]/d*n[2],z=J*U+Q*G+Z*$,N=Math.min(255,Math.max(0,Math.round(z*255)));i[N]+=d,f+=d}const u=k(i,f,.5),a=k(i,f,.01),h=k(i,f,.99),v=.006+Math.max(0,h-a)*mt;let m=w(a-v),l=w(h+v);if(l-m<.02){const b=(m+l)/2;m=w(b-.1),l=w(b+.1)}let g=1/Math.max(l-m,X);if(g>rt){const b=(m+l)/2;g=rt,m=w(b-.5/g),l=w(b+.5/g)}const S=w((u-m)*g),[A,p]=lt,x=E(.5+(.5-S)*.3,A,p),M=E(Math.log(Math.max(S,.02))/Math.log(x),gt,ft),_=E(ht/Math.max(t.avgChroma,.03),xt,vt);return{stats:t,refStats:o,gains:n,grayWorld:e,highlightGain:s,highlightWeight:r,gamma:M,targetLuma:x,medianLuma:t.medianLuma,medianAfterWb:u,p01:t.p01,p99:t.p99,contrastLo:m,contrastHi:l,contrastScale:g,saturation:_,avgChroma:t.avgChroma}}function bt(t){return{exposureEv:E(t.exposure,-100,100)/100*.6,contrastScale:1+E(t.contrast,-100,100)/100*.6,saturationScale:1+E(t.saturation,-100,100)/100*.6,temperature:E(t.temperature,-100,100)/100}}function Dt(t,o){const e=Math.max(0,Math.min(1,o));if(e>=.999)return t;const s=(n,r)=>r+(n-r)*e;return{...t,gains:[s(t.gains[0],1),1,s(t.gains[2],1)],gamma:s(t.gamma,1),contrastLo:s(t.contrastLo,0),contrastHi:s(t.contrastHi,1),contrastScale:s(t.contrastScale,1),saturation:s(t.saturation,1)}}function Ut(t,o){const{exposureEv:e,contrastScale:s,saturationScale:n,temperature:r}=bt(o),i=Math.pow(2,e),f=[1+.16*r,1+.02*r,1-.14*r],u=E(t.saturation*n,.1,2.4),a=[];for(let v=0;v<3;v++){const m=new Float32Array(256);for(let l=0;l<256;l++){let g=l/255;g*=t.gains[v],g=w((g-t.contrastLo)*t.contrastScale),g=Math.pow(g,1/t.gamma),g*=i*f[v],g=.5+(g-.5)*s,m[l]=w(g)}a.push(m)}const h=t.refStats;if(h){const v=[t.stats.channels[0].hist,t.stats.channels[1].hist,t.stats.channels[2].hist],m=Math.max(1,t.stats.sampled);for(let l=0;l<3;l++){const g=a[l],S=v[l];let A=0,p=0;for(let d=0;d<256;d++){const U=S[d];if(!U)continue;const G=g[d];A+=G*U,p+=G*G*U}const x=A/m,M=Math.sqrt(Math.max(0,p/m-x*x)),_=h.channels[l].mean,b=h.channels[l].std;if(!(M<.01||b<1e-4))for(let d=0;d<256;d++)g[d]=w((g[d]-x)/M*b+_)}}const c=v=>{const m=new Uint8ClampedArray(256);for(let l=0;l<256;l++)m[l]=Math.round(w(v[l])*255);return m};return{r:c(a[0]),g:c(a[1]),b:c(a[2]),saturation:u}}function Gt(t,o,e=0,s=t.length/4){const{r:n,g:r,b:i,saturation:f}=o;let u=Math.max(0,Math.floor(e))*4;const a=Math.min(t.length,Math.ceil(s)*4);if(f===1){for(;u<a;u+=4)t[u]=n[t[u]],t[u+1]=r[t[u+1]],t[u+2]=i[t[u+2]];return}const h=1-f;for(;u<a;u+=4){const c=n[t[u]],v=r[t[u+1]],m=i[t[u+2]],l=J*c+Q*v+Z*m;t[u]=l*h+c*f,t[u+1]=l*h+v*f,t[u+2]=l*h+m*f}}function Bt(t,o){const e=Math.max(1,t*o),s=Math.sqrt(Mt/e),n=pt/Math.max(t,o);return Math.min(1,s,n)}const T=t=>({subject:0,bg:0,rim:0,curve:.35,sat:1,warm:0,vignette:0,lift:0,roll:0,grain:0,strength:1,...t}),ot=[T({id:"none",name:"不改",hint:"只用数据推算的结果",group:"clean",strength:0,curve:0}),T({id:"leica-classic",name:"徕卡经典",hint:"暗部压沉、中间调厚实、绿色微冷，像 M 系直出",group:"leica",curve:.62,sat:.93,warm:.03,vignette:.24,lift:-.1,roll:.24,grain:.012,strength:1}),T({id:"leica-vivid",name:"徕卡鲜艳",hint:"饱和度上来但不刺眼，红色有厚度",group:"leica",curve:.5,sat:1.14,warm:.05,vignette:.16,lift:-.05,roll:.2,grain:.01,strength:1}),T({id:"leica-mono",name:"徕卡黑白",hint:"黑白里保留层次，不是死灰一片",group:"leica",curve:.72,sat:0,vignette:.26,lift:-.08,roll:.18,grain:.014,strength:1}),T({id:"leica-night",name:"徕卡夜",hint:"夜景专用：压噪、保高光、暗部留一点蓝",group:"leica",curve:.58,sat:.96,warm:-.04,vignette:.28,lift:-.06,roll:.34,grain:.01,denoise:.45,strength:1}),T({id:"pop",name:"主体提亮",hint:"背景压暗、人物提亮，人一下从画面里跳出来",group:"portrait",subject:.5,bg:.8,rim:.18,curve:.42,sat:1.05,vignette:.18,lift:-.05,strength:.95}),T({id:"pop-hard",name:"背景压黑",hint:"背景几乎压到黑，只留人物，海报感",group:"portrait",subject:.55,bg:1,rim:.22,curve:.55,sat:1.08,warm:.06,vignette:.3,lift:-.1,roll:.2,grain:.012,strength:1}),T({id:"studio",name:"棚拍人像",hint:"干净的亮人物 + 柔和背景，像补了反光板",group:"portrait",subject:.45,bg:.3,rim:.2,curve:.28,sat:.98,warm:.04,lift:.08,roll:.25,strength:.9}),T({id:"rim",name:"轮廓光",hint:"人物边缘一圈亮，背景压沉，电影海报常用",group:"portrait",subject:.3,bg:.86,rim:.5,curve:.45,sat:1.02,warm:-.04,vignette:.22,lift:-.06,grain:.02,strength:1}),T({id:"backlight",name:"逆光救回",hint:"背景高光滚降、人物脸提亮，欠曝的人像能救",group:"portrait",subject:.7,bg:.12,rim:.15,curve:.2,sat:1.02,warm:.05,lift:.12,roll:.45,strength:1}),T({id:"cine",name:"电影感",hint:"低饱和、压黑位、高光滚降，稳",group:"cinema",curve:.55,sat:.92,warm:-.03,vignette:.24,lift:-.06,roll:.35,grain:.015,strength:1}),T({id:"teal",name:"青橙",hint:"阴影走青、高光走橙，好莱坞那味",group:"cinema",curve:.5,sat:1.06,warm:.08,vignette:.28,lift:-.04,roll:.3,grain:.012,strength:1}),T({id:"noir",name:"黑白电影",hint:"彻底去色 + 强对比 + 明显的颗粒",group:"cinema",curve:.75,sat:0,vignette:.34,lift:-.12,grain:.012,strength:1}),T({id:"noir-subject",name:"黑白 + 人物",hint:"黑白底子，只把人物提出来提亮",group:"cinema",subject:.4,bg:.5,rim:.3,curve:.6,sat:0,vignette:.26,lift:-.08,grain:.02,strength:1}),T({id:"clean",name:"干净通透",hint:"提亮中间调、去掉灰雾，适合日常",group:"clean",curve:.3,sat:1.04,lift:.1,roll:.2,strength:.9}),T({id:"fresh",name:"日系清透",hint:"偏亮、低反差、微冷，空气感",group:"clean",curve:.18,sat:.96,warm:-.06,lift:.14,roll:.18,strength:.9}),T({id:"film",name:"胶片",hint:"褪色、绿阴影、颗粒",group:"clean",curve:.35,sat:.88,warm:.06,lift:.12,vignette:.14,grain:.025,roll:.22,strength:1}),T({id:"cyber",name:"赛博霓虹",hint:"品红配青，夜街和招牌最合适",group:"mood",curve:.5,sat:1.25,warm:-.03,vignette:.28,lift:.05,roll:.25,grain:.012,strength:1}),T({id:"gold",name:"黑金夜景",hint:"暗部压死、高光出金，城市夜景",group:"mood",curve:.65,sat:1.06,warm:.1,vignette:.32,lift:-.14,roll:.3,grain:.015,strength:1}),T({id:"vintage",name:"复古暖调",hint:"发黄、褪色，像老照片",group:"mood",curve:.32,sat:.82,warm:.16,lift:.16,vignette:.2,grain:.012,strength:1}),T({id:"moody",name:"情绪暗调",hint:"整体压暗、留一点暖，适合夜色和人像",group:"mood",subject:.3,bg:.35,curve:.5,sat:.92,warm:.05,vignette:.3,lift:-.08,roll:.25,grain:.015,strength:1})];function It(t){return ot.find(o=>o.id===t)??ot[0]}function dt(t,o,e){if(!t||t.length!==o*e)return null;const s=new Float32Array(o*e),n=3,r=new Float32Array(o*e);for(let i=0;i<e;i++){let f=0;const u=i*o;for(let a=-n;a<=n;a++)f+=t[u+Math.min(o-1,Math.max(0,a))]/255;for(let a=0;a<o;a++){r[u+a]=f/(2*n+1);const h=Math.max(0,Math.min(o-1,a-n)),c=Math.max(0,Math.min(o-1,a+n+1));f+=(t[u+c]-t[u+h])/255}}for(let i=0;i<o;i++){let f=0;for(let u=-n;u<=n;u++)f+=r[Math.min(e-1,Math.max(0,u))*o+i]/(2*n+1);for(let u=0;u<e;u++){s[u*o+i]=f;const a=Math.max(0,u-n),h=Math.min(e-1,u+n+1);f+=r[h*o+i]/(2*n+1)-r[a*o+i]/(2*n+1)}}return s}function K(t,o){return o<=0?t:t+Math.sin((t-.5)*Math.PI)*(t-.5)*o*.9}function W(t,o,e){const s=Math.max(0,Math.min(1,(e-t)/(o-t)));return s*s*(3-2*s)}function Pt(t,o,e,s,n){if(n.strength<=0)return;const r=dt(s,o,e),i=o/2,f=e/2,u=Math.hypot(i,f),a=Math.max(0,Math.min(1,n.strength));for(let h=0;h<e;h++)for(let c=0;c<o;c++){const v=(h*o+c)*4;if(t[v+3]===0)continue;let m=t[v]/255,l=t[v+1]/255,g=t[v+2]/255;const S=r?Math.min(1,r[h*o+c]):0,A=1-S;if(n.subject>0&&S>0){const x=1+n.subject*S*.32*(1-W(.45,.95,.299*m+.587*l+.114*g));m*=x,l*=x,g*=x}if(n.bg>0&&r){const x=1-n.bg*W(0,.75,A)*.88;m*=x,l*=x,g*=x;const M=.299*m+.587*l+.114*g,_=n.bg*A*.35;m+=(M-m)*_,l+=(M-l)*_,g+=(M-g)*_}const p=.299*m+.587*l+.114*g;if(n.lift!==0){const x=n.lift*(1-W(0,.6,p));m+=x,l+=x,g+=x}if(n.roll>0){const x=1-n.roll*W(.55,1,p)*.45;m*=x,l*=x,g*=x}if(n.curve>0&&(m=K(m,n.curve),l=K(l,n.curve),g=K(g,n.curve)),n.warm!==0&&(m+=n.warm*.07,g-=n.warm*.07),n.sat!==1){const x=.299*m+.587*l+.114*g;m=x+(m-x)*n.sat,l=x+(l-x)*n.sat,g=x+(g-x)*n.sat}if(n.rim>0&&r){const x=Math.max(0,Math.min(1,W(.3,.5,S)*(1-W(.5,.8,S))));if(x>0){const M=n.rim*x*.22;m+=M,l+=M,g+=M}}if(n.vignette>0){const x=Math.hypot(c-i,h-f)/u,M=1-n.vignette*W(.45,1,x);m*=M,l*=M,g*=M}if(n.grain>0){const M=(((c*73856093^h*19349663)&1023)/1023-.5)*n.grain*.16;m+=M,l+=M,g+=M}t[v]=t[v]+(m*255-t[v])*a,t[v+1]=t[v+1]+(l*255-t[v+1])*a,t[v+2]=t[v+2]+(g*255-t[v+2])*a}}const F=t=>Math.max(0,Math.min(1,t));function St(t){const e=Math.max(1,Math.round(t.height/t.width*160)),s=document.createElement("canvas");s.width=160,s.height=e;const n=s.getContext("2d",{willReadFrequently:!0});if(!n)return 0;n.drawImage(t.bitmap,0,0,160,e);const r=n.getImageData(0,0,160,e).data,i=new Float32Array(160*e);for(let a=0,h=0;a<r.length;a+=4,h++)i[h]=(.299*r[a]+.587*r[a+1]+.114*r[a+2])/255;let f=0,u=0;for(let a=1;a<e-1;a++)for(let h=1;h<159;h++){const c=a*160+h,v=-i[c-160-1]-2*i[c-1]-i[c+160-1]+i[c-160+1]+2*i[c+1]+i[c+160+1],m=-i[c-160-1]-2*i[c-160]-i[c-160+1]+i[c+160-1]+2*i[c+160]+i[c+160+1],l=Math.hypot(v,m);if(l<.12)continue;const g=Math.atan2(v,Math.abs(m)+1e-6)*180/Math.PI;Math.abs(g)>25||(f+=g*l,u+=l)}return u<1?0:Math.max(-20,Math.min(20,f/u))}function Et(t,o){const e=[.3333333333333333,.6666666666666666],s=[1/3];let n=0;for(const r of e)for(const i of s){const f=Math.hypot((t-r)*1.2,o-i);n=Math.max(n,1-F(f/.28))}return n}async function Wt(t){let o=[];try{o=await st(t)}catch{o=[]}const e=St(t),s=t.width,n=t.height,r=o[0]??null,i=r?(r.x+r.w/2)/s:.5,f=r?(r.y+r.h/2)/n:.5,u=r?r.h/n:0,a=r?r.y/n:0,h=r?Et(i,f*1.05):.5,c=[];let v=100;r?(a<.04?(c.push({level:"bad",text:`头顶几乎贴边（${(a*100).toFixed(0)}%），容易显压抑`}),v-=18):a>.3?(c.push({level:"warn",text:`头顶空了 ${(a*100).toFixed(0)}%，剪一刀会更紧`}),v-=10):c.push({level:"ok",text:`头顶留白 ${(a*100).toFixed(0)}%，舒服`}),u>.72?(c.push({level:"warn",text:"脸太满，肩膀容易出画"}),v-=8):u<.1&&(c.push({level:"warn",text:`脸只占 ${(u*100).toFixed(0)}%，人太小`}),v-=12),h>.6?c.push({level:"ok",text:"脸基本落在三分位，构图稳"}):i>.44&&i<.56?(c.push({level:"warn",text:"人在正中间，稍微偏一点会更有故事感"}),v-=6):(c.push({level:"warn",text:"主体位置略偏，可以往三分线挪"}),v-=8),v+=h*20):(c.push({level:"bad",text:"没找到人脸：构图只能按整体画面判断"}),v-=30),Math.abs(e)>1.6?(c.push({level:Math.abs(e)>5?"bad":"warn",text:`画面斜了约 ${e.toFixed(1)}°，校正一下更专业`}),v-=Math.min(20,Math.abs(e)*2.5)):c.push({level:"ok",text:"水平基本正"});let m=null;if(r&&(a<.06||a>.24||h<.5)){const g=F(u*1.55),S=F(a+u/2-g/2-(.1-a)*.5),A=4/5;let p=g*A*(n/s);p=F(p);let x=F(i-p/2);const M=F(S);m={x,y:M,w:p,h:g},(m.w<.25||m.h<.25)&&(m=null)}return{faceCount:o.length,faceCx:i,faceCy:f,faceRatio:u,headroom:a,thirds:h,tilt:e,crop:m,tips:c,score:Math.max(0,Math.min(100,Math.round(v)))}}function kt(t,o){const e=Math.round(o.x*t.width),s=Math.round(o.y*t.height),n=Math.max(16,Math.round(o.w*t.width)),r=Math.max(16,Math.round(o.h*t.height)),i=document.createElement("canvas");i.width=n,i.height=r;const f=i.getContext("2d");return f&&(f.imageSmoothingQuality="high",f.drawImage(t.bitmap,e,s,n,r,0,0,n,r)),i}function Ct(t,o){const e=o*Math.PI/180,s=Math.abs(Math.sin(e)),n=Math.abs(Math.cos(e)),r=Math.round(t.width*n+t.height*s),i=Math.round(t.width*s+t.height*n),f=document.createElement("canvas");f.width=r,f.height=i;const u=f.getContext("2d");return u&&(u.translate(r/2,i/2),u.rotate(e),u.drawImage(t.bitmap,-t.width/2,-t.height/2)),f}const At=`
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
uniform float uHdr;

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
}`;class Ht{constructor(o){this.uni={},this.hasMask=!1,this.lastMask=null,this.lastLut=null,this.canvas=o??document.createElement("canvas");const e=this.canvas.getContext("webgl",{alpha:!1,antialias:!1,preserveDrawingBuffer:!0});if(!e)throw new Error("浏览器没开 WebGL，调色只能用降级模式");this.gl=e;const s=(a,h)=>{const c=e.createShader(a);if(e.shaderSource(c,h),e.compileShader(c),!e.getShaderParameter(c,e.COMPILE_STATUS))throw new Error("着色器编译失败："+(e.getShaderInfoLog(c)||""));return c},n=e.createProgram();if(e.attachShader(n,s(e.VERTEX_SHADER,At)),e.attachShader(n,s(e.FRAGMENT_SHADER,Rt)),e.linkProgram(n),!e.getProgramParameter(n,e.LINK_STATUS))throw new Error("着色器链接失败："+(e.getProgramInfoLog(n)||""));this.program=n,e.useProgram(n);const r=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,r),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW);const i=e.getAttribLocation(n,"aPos");e.enableVertexAttribArray(i),e.vertexAttribPointer(i,2,e.FLOAT,!1,0,0);const f=a=>{const h=e.createTexture();return e.activeTexture(e.TEXTURE0+a),e.bindTexture(e.TEXTURE_2D,h),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),h};this.tex=f(0),this.lutTex=f(1),this.maskTex=f(2);for(const a of["uTex","uLut","uMask","uHasMask","uSatLut","uStrength","uSubject","uBg","uRim","uCurve","uWarm","uSat","uVig","uLift","uRoll","uGrain","uFlipX","uDenoise","uSharpen","uTint","uHdr"])this.uni[a]=e.getUniformLocation(n,a);e.uniform1i(this.uni.uTex,0),e.uniform1i(this.uni.uLut,1),e.uniform1i(this.uni.uMask,2);const u=new Uint8Array(256*4);for(let a=0;a<256;a++)u[a*4]=a,u[a*4+1]=a,u[a*4+2]=a,u[a*4+3]=255;this.setLutRaw(u)}isLost(){return this.gl.isContextLost()}setLutRaw(o){const e=this.gl;e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,this.lutTex),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,256,1,0,e.RGBA,e.UNSIGNED_BYTE,o)}setLut(o){if(this.lastLut===o)return;this.lastLut=o;const e=new Uint8Array(256*4);for(let s=0;s<256;s++)e[s*4]=o.r[s],e[s*4+1]=o.g[s],e[s*4+2]=o.b[s],e[s*4+3]=255;this.setLutRaw(e)}setMask(o,e,s){const n=this.gl;if(!o||o.length!==e*s){this.hasMask=!1,this.lastMask=null;return}if(this.lastMask===o&&this.hasMask)return;this.lastMask=o;const r=new Uint8Array(e*s*4);for(let i=0;i<e*s;i++)r[i*4+3]=o[i],r[i*4]=255,r[i*4+1]=255,r[i*4+2]=255;n.activeTexture(n.TEXTURE2),n.bindTexture(n.TEXTURE_2D,this.maskTex),n.texImage2D(n.TEXTURE_2D,0,n.RGBA,e,s,0,n.RGBA,n.UNSIGNED_BYTE,r),this.hasMask=!0}render(o,e,s,n,r,i=!1,f=0,u=0){const a=this.gl;if(a.isContextLost())throw new Error("WebGL 上下文丢了");(this.canvas.width!==e||this.canvas.height!==s)&&(this.canvas.width=e,this.canvas.height=s),a.viewport(0,0,e,s),a.useProgram(this.program),a.activeTexture(a.TEXTURE0),a.bindTexture(a.TEXTURE_2D,this.tex),a.texImage2D(a.TEXTURE_2D,0,a.RGBA,a.RGBA,a.UNSIGNED_BYTE,o),this.setLut(n);const h=this.uni,c=r.strength>0;return a.uniform1f(h.uHasMask,this.hasMask&&c?1:0),a.uniform1f(h.uSatLut,n.saturation),a.uniform1f(h.uStrength,c?r.strength:1),a.uniform1f(h.uSubject,c?r.subject:0),a.uniform1f(h.uBg,c?r.bg:0),a.uniform1f(h.uRim,c?r.rim:0),a.uniform1f(h.uCurve,c?r.curve:0),a.uniform1f(h.uWarm,c?r.warm:0),a.uniform1f(h.uSat,c?r.sat:1),a.uniform1f(h.uVig,c?r.vignette:0),a.uniform1f(h.uLift,c?r.lift:0),a.uniform1f(h.uRoll,c?r.roll:0),a.uniform1f(h.uGrain,c?r.grain:0),a.uniform1f(h.uFlipX,i?1:0),a.uniform1f(h.uDenoise,c?r.denoise??0:0),a.uniform1f(h.uSharpen,f),a.uniform1f(h.uTint,c?r.tint??0:0),a.uniform1f(h.uHdr,u),a.drawArrays(a.TRIANGLE_STRIP,0,4),this.canvas}toBlob(o,e){return new Promise((s,n)=>{this.canvas.toBlob(r=>r?s(r):n(new Error("导出失败")),o,e)})}dispose(){this.gl.isContextLost()||this.gl.getExtension("WEBGL_lose_context")?.loseContext()}}export{yt as D,ot as L,Ht as P,Ut as a,Dt as b,Gt as c,_t as d,Pt as e,It as f,Lt as g,Wt as h,Bt as i,bt as j,kt as k,Ct as r};
