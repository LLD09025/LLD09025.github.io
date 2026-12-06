import{b as ct}from"./segment-It3YdLtQ.js";const J=.2126,Q=.7152,tt=.0722,X=1e-5,ut=5e5,ht=.45,rt=.03,lt=.19,$=.5,mt=[.46,.54],ft=.05,it=1.5,gt=.88,xt=1.28,vt=.96,pt=1.07,C=.85,H=1.18,Mt=16e6,Tt=8192,Dt={exposure:0,contrast:0,saturation:0,temperature:0},E=(t,r,e)=>t<r?r:t>e?e:t,w=t=>t<0?0:t>1?1:t;function B(t,r,e){if(!(r>0))return 0;const i=w(e)*r;let n=0;for(let s=0;s<t.length;s++)if(n+=t[s],n>=i)return(s+.5)/t.length;return(t.length-.5)/t.length}function _t(t,r=ut){const{width:e,height:i,data:n}=t,s=Math.max(1,e*i),c=Math.max(1,Math.round(Math.sqrt(s/Math.max(1,r)))),m=new Uint32Array(256),h=new Uint32Array(256),a=new Uint32Array(256),u=new Uint32Array(256),o=new Float64Array(256),g=new Float64Array(256),f=new Float64Array(256),l=[0,0,0],x=[0,0,0];let S=0,L=0,M=0,v=0;for(let A=0;A<i;A+=c){const R=A*e*4;for(let y=0;y<e;y+=c){const _=R+y*4;if(n[_+3]<8)continue;const I=n[_]/255,N=n[_+1]/255,k=n[_+2]/255;m[n[_]]++,h[n[_+1]]++,a[n[_+2]]++,l[0]+=I,l[1]+=N,l[2]+=k,x[0]+=I*I,x[1]+=N*N,x[2]+=k*k;const O=J*I+Q*N+tt*k;S+=O,L+=O*O;const z=Math.min(255,Math.max(0,Math.round(O*255)));u[z]++,o[z]+=I,g[z]+=N,f[z]+=k,M+=Math.max(I,N,k)-Math.min(I,N,k),v++}}const p=Math.max(1,v),D=[0,1,2].map(A=>{const R=l[A]/p,y=Math.sqrt(Math.max(0,x[A]/p-R*R));return{hist:[m,h,a][A],mean:R,std:y}}),d=S/p,b=Math.sqrt(Math.max(0,L/p-d*d)),U=B(u,v,.5),G=B(u,v,.01),q=B(u,v,.99),V=B(u,v,1-rt),F=Math.max(1,Math.round(v*rt));let j=F,et=0,nt=0,at=0;for(let A=255;A>=0&&j>0;A--){const R=u[A];if(!R)continue;const y=Math.min(R,j);et+=o[A]/R*y,nt+=g[A]/R*y,at+=f[A]/R*y,j-=y}const Y=Math.max(1,F-j),ot=[et/Y,nt/Y,at/Y];return{width:e,height:i,sampled:v,channels:D,lumaHist:u,lumaMean:d,lumaStd:b,medianLuma:U,p01:G,p99:q,avgChroma:M/p,highlight:ot,highlightThreshold:V,lumaBinR:o,lumaBinG:g,lumaBinB:f}}function dt(t){const[r,e,i]=t.channels,n=Math.max(r.mean,X),s=Math.max(e.mean,X),c=Math.max(i.mean,X),m=E(s/n,C,H),h=E(s/c,C,H),a=[1+(m-1)*$,1,1+(h-1)*$],[u,o,g]=t.highlight,f=Math.max(o,X),l=[1+(E(u/f,C,H)-1)*$,1,1+(E(g/f,C,H)-1)*$],x=Math.max(...t.highlight)-Math.min(...t.highlight),S=w((t.avgChroma-x)/Math.max(t.avgChroma,.05)),L=Math.max(Math.abs(l[0]-1),Math.abs(l[2]-1));let M=ht*(.5+S);L>.6&&(M=Math.min(M,.25)),M=E(M,.1,.8);const v=1-M,p=[E(v*a[0]+M*l[0],C,H),1,E(v*a[2]+M*l[2],C,H)];return{grayWorld:a,highlightGain:l,gains:p,highlightWeight:M}}function Ut(t,r){const{grayWorld:e,highlightGain:i,gains:n,highlightWeight:s}=dt(t),c=new Float64Array(256);let m=0;for(let d=0;d<256;d++){const b=t.lumaHist[d];if(!b)continue;const U=t.lumaBinR[d]/b*n[0],G=t.lumaBinG[d]/b,q=t.lumaBinB[d]/b*n[2],V=J*U+Q*G+tt*q,F=Math.min(255,Math.max(0,Math.round(V*255)));c[F]+=b,m+=b}const h=B(c,m,.5),a=B(c,m,.01),u=B(c,m,.99),g=.006+Math.max(0,u-a)*ft;let f=w(a-g),l=w(u+g);if(l-f<.02){const d=(f+l)/2;f=w(d-.1),l=w(d+.1)}let x=1/Math.max(l-f,X);if(x>it){const d=(f+l)/2;x=it,f=w(d-.5/x),l=w(d+.5/x)}const S=w((h-f)*x),[L,M]=mt,v=E(.5+(.5-S)*.3,L,M),p=E(Math.log(Math.max(S,.02))/Math.log(v),gt,xt),D=E(lt/Math.max(t.avgChroma,.03),vt,pt);return{stats:t,refStats:r,gains:n,grayWorld:e,highlightGain:i,highlightWeight:s,gamma:p,targetLuma:v,medianLuma:t.medianLuma,medianAfterWb:h,p01:t.p01,p99:t.p99,contrastLo:f,contrastHi:l,contrastScale:x,saturation:D,avgChroma:t.avgChroma}}function bt(t){return{exposureEv:E(t.exposure,-100,100)/100*.6,contrastScale:1+E(t.contrast,-100,100)/100*.6,saturationScale:1+E(t.saturation,-100,100)/100*.6,temperature:E(t.temperature,-100,100)/100}}function Gt(t,r){const e=Math.max(0,Math.min(1,r));if(e>=.999)return t;const i=(n,s)=>s+(n-s)*e;return{...t,gains:[i(t.gains[0],1),1,i(t.gains[2],1)],gamma:i(t.gamma,1),contrastLo:i(t.contrastLo,0),contrastHi:i(t.contrastHi,1),contrastScale:i(t.contrastScale,1),saturation:i(t.saturation,1)}}function It(t,r){const{exposureEv:e,contrastScale:i,saturationScale:n,temperature:s}=bt(r),c=Math.pow(2,e),m=[1+.16*s,1+.02*s,1-.14*s],h=E(t.saturation*n,.1,2.4),a=[];for(let g=0;g<3;g++){const f=new Float32Array(256);for(let l=0;l<256;l++){let x=l/255;x*=t.gains[g],x=w((x-t.contrastLo)*t.contrastScale),x=Math.pow(x,1/t.gamma),x*=c*m[g],x=.5+(x-.5)*i,f[l]=w(x)}a.push(f)}const u=t.refStats;if(u){const g=[t.stats.channels[0].hist,t.stats.channels[1].hist,t.stats.channels[2].hist],f=Math.max(1,t.stats.sampled);for(let l=0;l<3;l++){const x=a[l],S=g[l];let L=0,M=0;for(let b=0;b<256;b++){const U=S[b];if(!U)continue;const G=x[b];L+=G*U,M+=G*G*U}const v=L/f,p=Math.sqrt(Math.max(0,M/f-v*v)),D=u.channels[l].mean,d=u.channels[l].std;if(!(p<.01||d<1e-4))for(let b=0;b<256;b++)x[b]=w((x[b]-v)/p*d+D)}}const o=g=>{const f=new Uint8ClampedArray(256);for(let l=0;l<256;l++)f[l]=Math.round(w(g[l])*255);return f};return{r:o(a[0]),g:o(a[1]),b:o(a[2]),saturation:h}}function Nt(t,r,e=0,i=t.length/4){const{r:n,g:s,b:c,saturation:m}=r;let h=Math.max(0,Math.floor(e))*4;const a=Math.min(t.length,Math.ceil(i)*4);if(m===1){for(;h<a;h+=4)t[h]=n[t[h]],t[h+1]=s[t[h+1]],t[h+2]=c[t[h+2]];return}const u=1-m;for(;h<a;h+=4){const o=n[t[h]],g=s[t[h+1]],f=c[t[h+2]],l=J*o+Q*g+tt*f;t[h]=l*u+o*m,t[h+1]=l*u+g*m,t[h+2]=l*u+f*m}}function kt(t,r){const e=Math.max(1,t*r),i=Math.sqrt(Mt/e),n=Tt/Math.max(t,r);return Math.min(1,i,n)}const T=t=>({subject:0,bg:0,rim:0,curve:.35,sat:1,warm:0,vignette:0,lift:0,roll:0,grain:0,strength:1,...t}),st=[T({id:"none",name:"不改",hint:"只用数据推算的结果",group:"clean",strength:0,curve:0}),T({id:"leica-classic",name:"徕卡经典",hint:"暗部压沉、中间调厚实、绿色微冷，像 M 系直出",group:"leica",curve:.52,sat:.94,warm:.035,vignette:.2,lift:-.05,roll:.22,grain:.01,strength:1}),T({id:"leica-vivid",name:"徕卡鲜艳",hint:"饱和度上来但不刺眼，红色有厚度",group:"leica",curve:.42,sat:1.08,warm:.05,vignette:.14,lift:.02,roll:.18,grain:.008,strength:1}),T({id:"leica-mono",name:"徕卡黑白",hint:"黑白里保留层次，不是死灰一片",group:"leica",curve:.6,sat:0,vignette:.22,lift:-.04,roll:.16,grain:.012,strength:1}),T({id:"leica-night",name:"徕卡夜",hint:"夜景专用：压噪、保高光、暗部留一点蓝",group:"leica",curve:.45,sat:.98,warm:-.02,vignette:.24,lift:.04,roll:.3,grain:.008,denoise:.4,strength:1}),T({id:"pop",name:"主体提亮",hint:"背景压暗、人物提亮，人一下从画面里跳出来",group:"portrait",subject:.45,bg:.72,rim:.16,curve:.38,sat:1.02,vignette:.16,lift:-.02,strength:.95}),T({id:"pop-hard",name:"背景压黑",hint:"背景几乎压到黑，只留人物，海报感",group:"portrait",subject:.5,bg:.92,rim:.2,curve:.48,sat:1.05,warm:.04,vignette:.26,lift:-.06,roll:.18,grain:.02,strength:1}),T({id:"studio",name:"棚拍人像",hint:"干净的亮人物 + 柔和背景，像补了反光板",group:"portrait",subject:.4,bg:.24,rim:.14,curve:.22,sat:.99,warm:.03,lift:.1,roll:.22,strength:.9}),T({id:"rim",name:"轮廓光",hint:"人物边缘一圈亮，背景压沉，电影海报常用",group:"portrait",subject:.3,bg:.86,rim:.5,curve:.45,sat:1.02,warm:-.04,vignette:.22,lift:-.06,grain:.02,strength:1}),T({id:"backlight",name:"逆光救回",hint:"背景高光滚降、人物脸提亮，欠曝的人像能救",group:"portrait",subject:.7,bg:.12,rim:.15,curve:.2,sat:1.02,warm:.05,lift:.12,roll:.45,strength:1}),T({id:"cine",name:"电影感",hint:"低饱和、压黑位、高光滚降，稳",group:"cinema",curve:.48,sat:.94,warm:-.02,vignette:.2,lift:.02,roll:.3,grain:.03,strength:1}),T({id:"teal",name:"青橙",hint:"阴影走青、高光走橙，好莱坞那味",group:"cinema",curve:.44,sat:1.04,warm:.06,vignette:.22,lift:.03,roll:.26,grain:.025,strength:1}),T({id:"noir",name:"黑白电影",hint:"彻底去色 + 强对比 + 明显的颗粒",group:"cinema",curve:.75,sat:0,vignette:.34,lift:-.12,grain:.012,strength:1}),T({id:"noir-subject",name:"黑白 + 人物",hint:"黑白底子，只把人物提出来提亮",group:"cinema",subject:.4,bg:.5,rim:.3,curve:.6,sat:0,vignette:.26,lift:-.08,grain:.02,strength:1}),T({id:"clean",name:"干净通透",hint:"提亮中间调、去掉灰雾，适合日常",group:"clean",curve:.24,sat:1.03,lift:.1,roll:.16,strength:.9}),T({id:"fresh",name:"日系清透",hint:"偏亮、低反差、微冷，空气感",group:"clean",curve:.18,sat:.96,warm:-.06,lift:.14,roll:.18,strength:.9}),T({id:"film",name:"胶片",hint:"褪色、绿阴影、颗粒",group:"clean",curve:.3,sat:.9,warm:.05,lift:.14,vignette:.12,grain:.045,roll:.2,strength:1}),T({id:"cyber",name:"赛博霓虹",hint:"品红配青，夜街和招牌最合适",group:"mood",curve:.5,sat:1.25,warm:-.03,vignette:.28,lift:.05,roll:.25,grain:.012,strength:1}),T({id:"gold",name:"黑金夜景",hint:"暗部压死、高光出金，城市夜景",group:"mood",curve:.65,sat:1.06,warm:.1,vignette:.32,lift:-.14,roll:.3,grain:.015,strength:1}),T({id:"vintage",name:"复古暖调",hint:"发黄、褪色，像老照片",group:"mood",curve:.32,sat:.82,warm:.16,lift:.16,vignette:.2,grain:.012,strength:1}),T({id:"moody",name:"情绪暗调",hint:"整体压暗、留一点暖，适合夜色和人像",group:"mood",subject:.3,bg:.35,curve:.5,sat:.92,warm:.05,vignette:.3,lift:-.08,roll:.25,grain:.015,strength:1})];function Wt(t){return st.find(r=>r.id===t)??st[0]}function St(t,r,e){if(!t||t.length!==r*e)return null;const i=new Float32Array(r*e),n=3,s=new Float32Array(r*e);for(let c=0;c<e;c++){let m=0;const h=c*r;for(let a=-n;a<=n;a++)m+=t[h+Math.min(r-1,Math.max(0,a))]/255;for(let a=0;a<r;a++){s[h+a]=m/(2*n+1);const u=Math.max(0,Math.min(r-1,a-n)),o=Math.max(0,Math.min(r-1,a+n+1));m+=(t[h+o]-t[h+u])/255}}for(let c=0;c<r;c++){let m=0;for(let h=-n;h<=n;h++)m+=s[Math.min(e-1,Math.max(0,h))*r+c]/(2*n+1);for(let h=0;h<e;h++){i[h*r+c]=m;const a=Math.max(0,h-n),u=Math.min(e-1,h+n+1);m+=s[u*r+c]/(2*n+1)-s[a*r+c]/(2*n+1)}}return i}function K(t,r){return r<=0?t:t+Math.sin((t-.5)*Math.PI)*(t-.5)*r*.9}function W(t,r,e){const i=Math.max(0,Math.min(1,(e-t)/(r-t)));return i*i*(3-2*i)}function Bt(t,r,e,i,n){if(n.strength<=0)return;const s=St(i,r,e),c=r/2,m=e/2,h=Math.hypot(c,m),a=Math.max(0,Math.min(1,n.strength));for(let u=0;u<e;u++)for(let o=0;o<r;o++){const g=(u*r+o)*4;if(t[g+3]===0)continue;let f=t[g]/255,l=t[g+1]/255,x=t[g+2]/255;const S=s?Math.min(1,s[u*r+o]):0,L=1-S;if(n.subject>0&&S>0){const v=1+n.subject*S*.32*(1-W(.45,.95,.299*f+.587*l+.114*x));f*=v,l*=v,x*=v}if(n.bg>0&&s){const v=1-n.bg*W(0,.75,L)*.88;f*=v,l*=v,x*=v;const p=.299*f+.587*l+.114*x,D=n.bg*L*.35;f+=(p-f)*D,l+=(p-l)*D,x+=(p-x)*D}const M=.299*f+.587*l+.114*x;if(n.lift!==0){const v=n.lift*(1-W(0,.6,M));f+=v,l+=v,x+=v}if(n.roll>0){const v=1-n.roll*W(.55,1,M)*.45;f*=v,l*=v,x*=v}if(n.curve>0&&(f=K(f,n.curve),l=K(l,n.curve),x=K(x,n.curve)),n.warm!==0&&(f+=n.warm*.07,x-=n.warm*.07),n.sat!==1){const v=.299*f+.587*l+.114*x;f=v+(f-v)*n.sat,l=v+(l-v)*n.sat,x=v+(x-v)*n.sat}if(n.rim>0&&s){const v=Math.max(0,Math.min(1,W(.3,.5,S)*(1-W(.5,.8,S))));if(v>0){const p=n.rim*v*.22;f+=p,l+=p,x+=p}}if(n.vignette>0){const v=Math.hypot(o-c,u-m)/h,p=1-n.vignette*W(.45,1,v);f*=p,l*=p,x*=p}if(n.grain>0){const p=(((o*73856093^u*19349663)&1023)/1023-.5)*n.grain*.16;f+=p,l+=p,x+=p}t[g]=t[g]+(f*255-t[g])*a,t[g+1]=t[g+1]+(l*255-t[g+1])*a,t[g+2]=t[g+2]+(x*255-t[g+2])*a}}const P=t=>Math.max(0,Math.min(1,t));function Et(t){const e=Math.max(1,Math.round(t.height/t.width*160)),i=document.createElement("canvas");i.width=160,i.height=e;const n=i.getContext("2d",{willReadFrequently:!0});if(!n)return 0;n.drawImage(t.bitmap,0,0,160,e);const s=n.getImageData(0,0,160,e).data,c=new Float32Array(160*e);for(let a=0,u=0;a<s.length;a+=4,u++)c[u]=(.299*s[a]+.587*s[a+1]+.114*s[a+2])/255;let m=0,h=0;for(let a=1;a<e-1;a++)for(let u=1;u<159;u++){const o=a*160+u,g=-c[o-160-1]-2*c[o-1]-c[o+160-1]+c[o-160+1]+2*c[o+1]+c[o+160+1],f=-c[o-160-1]-2*c[o-160]-c[o-160+1]+c[o+160-1]+2*c[o+160]+c[o+160+1],l=Math.hypot(g,f);if(l<.12)continue;const x=Math.atan2(g,Math.abs(f)+1e-6)*180/Math.PI;Math.abs(x)>25||(m+=x*l,h+=l)}return h<1?0:Math.max(-20,Math.min(20,m/h))}function Lt(t,r){const e=[.3333333333333333,.6666666666666666],i=[1/3];let n=0;for(const s of e)for(const c of i){const m=Math.hypot((t-s)*1.2,r-c);n=Math.max(n,1-P(m/.28))}return n}async function Ct(t){let r=[];try{r=await ct(t)}catch{r=[]}const e=Et(t),i=t.width,n=t.height,s=r[0]??null,c=s?(s.x+s.w/2)/i:.5,m=s?(s.y+s.h/2)/n:.5,h=s?s.h/n:0,a=s?s.y/n:0,u=s?Lt(c,m*1.05):.5,o=[];let g=100;s?(a<.04?(o.push({level:"bad",text:`头顶几乎贴边（${(a*100).toFixed(0)}%），容易显压抑`}),g-=18):a>.3?(o.push({level:"warn",text:`头顶空了 ${(a*100).toFixed(0)}%，剪一刀会更紧`}),g-=10):o.push({level:"ok",text:`头顶留白 ${(a*100).toFixed(0)}%，舒服`}),h>.72?(o.push({level:"warn",text:"脸太满，肩膀容易出画"}),g-=8):h<.1&&(o.push({level:"warn",text:`脸只占 ${(h*100).toFixed(0)}%，人太小`}),g-=12),u>.6?o.push({level:"ok",text:"脸基本落在三分位，构图稳"}):c>.44&&c<.56?(o.push({level:"warn",text:"人在正中间，稍微偏一点会更有故事感"}),g-=6):(o.push({level:"warn",text:"主体位置略偏，可以往三分线挪"}),g-=8),g+=u*20):(o.push({level:"bad",text:"没找到人脸：构图只能按整体画面判断"}),g-=30),Math.abs(e)>1.6?(o.push({level:Math.abs(e)>5?"bad":"warn",text:`画面斜了约 ${e.toFixed(1)}°，校正一下更专业`}),g-=Math.min(20,Math.abs(e)*2.5)):o.push({level:"ok",text:"水平基本正"});let f=null;if(s&&(a<.06||a>.24||u<.5)){const x=P(h*1.55),S=P(a+h/2-x/2-(.1-a)*.5),L=4/5;let M=x*L*(n/i);M=P(M);let v=P(c-M/2);const p=P(S);f={x:v,y:p,w:M,h:x},(f.w<.25||f.h<.25)&&(f=null)}return{faceCount:r.length,faceCx:c,faceCy:m,faceRatio:h,headroom:a,thirds:u,tilt:e,crop:f,tips:o,score:Math.max(0,Math.min(100,Math.round(g)))}}function Ht(t,r){const e=Math.round(r.x*t.width),i=Math.round(r.y*t.height),n=Math.max(16,Math.round(r.w*t.width)),s=Math.max(16,Math.round(r.h*t.height)),c=document.createElement("canvas");c.width=n,c.height=s;const m=c.getContext("2d");return m&&(m.imageSmoothingQuality="high",m.drawImage(t.bitmap,e,i,n,s,0,0,n,s)),c}function Pt(t,r){const e=r*Math.PI/180,i=Math.abs(Math.sin(e)),n=Math.abs(Math.cos(e)),s=Math.round(t.width*n+t.height*i),c=Math.round(t.width*i+t.height*n),m=document.createElement("canvas");m.width=s,m.height=c;const h=m.getContext("2d");return h&&(h.translate(s/2,c/2),h.rotate(e),h.drawImage(t.bitmap,-t.width/2,-t.height/2)),m}const At=`
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2((aPos.x + 1.0) * 0.5, 1.0 - (aPos.y + 1.0) * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,wt=`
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
}`;class Xt{constructor(r){this.uni={},this.hasMask=!1,this.lastMask=null,this.lastLut=null,this.lastLut3d=null,this.canvas=r??document.createElement("canvas");const e=this.canvas.getContext("webgl",{alpha:!1,antialias:!1,preserveDrawingBuffer:!0});if(!e)throw new Error("浏览器没开 WebGL，调色只能用降级模式");this.gl=e;const i=(a,u)=>{const o=e.createShader(a);if(e.shaderSource(o,u),e.compileShader(o),!e.getShaderParameter(o,e.COMPILE_STATUS))throw new Error("着色器编译失败："+(e.getShaderInfoLog(o)||""));return o},n=e.createProgram();if(e.attachShader(n,i(e.VERTEX_SHADER,At)),e.attachShader(n,i(e.FRAGMENT_SHADER,wt)),e.linkProgram(n),!e.getProgramParameter(n,e.LINK_STATUS))throw new Error("着色器链接失败："+(e.getProgramInfoLog(n)||""));this.program=n,e.useProgram(n);const s=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,s),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW);const c=e.getAttribLocation(n,"aPos");e.enableVertexAttribArray(c),e.vertexAttribPointer(c,2,e.FLOAT,!1,0,0);const m=a=>{const u=e.createTexture();return e.activeTexture(e.TEXTURE0+a),e.bindTexture(e.TEXTURE_2D,u),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),u};this.tex=m(0),this.lutTex=m(1),this.maskTex=m(2),this.lut3dTex=m(3);for(const a of["uTex","uLut","uMask","uHasMask","uSatLut","uStrength","uSubject","uBg","uRim","uCurve","uWarm","uSat","uVig","uLift","uRoll","uGrain","uFlipX","uDenoise","uSharpen","uTint","uHdr","uHasLut3d","uLut3dSize","uLut3dAmount","uLut3d","uTexSize"])this.uni[a]=e.getUniformLocation(n,a);e.uniform1i(this.uni.uTex,0),e.uniform1i(this.uni.uLut,1),e.uniform1i(this.uni.uMask,2),e.uniform1i(this.uni.uLut3d,3),e.uniform1f(this.uni.uHasLut3d,0);const h=new Uint8Array(256*4);for(let a=0;a<256;a++)h[a*4]=a,h[a*4+1]=a,h[a*4+2]=a,h[a*4+3]=255;this.setLutRaw(h)}isLost(){return this.gl.isContextLost()}maskActive(){return this.hasMask}setLutRaw(r){const e=this.gl;e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,this.lutTex),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,256,1,0,e.RGBA,e.UNSIGNED_BYTE,r)}setLut(r){if(this.lastLut===r)return;this.lastLut=r;const e=new Uint8Array(256*4);for(let i=0;i<256;i++)e[i*4]=r.r[i],e[i*4+1]=r.g[i],e[i*4+2]=r.b[i],e[i*4+3]=255;this.setLutRaw(e)}setMask(r,e,i){const n=this.gl;if(!r||r.length!==e*i){this.hasMask=!1,this.lastMask=null;return}if(this.lastMask===r&&this.hasMask)return;this.lastMask=r;const s=new Uint8Array(e*i*4);for(let c=0;c<e*i;c++)s[c*4+3]=r[c],s[c*4]=255,s[c*4+1]=255,s[c*4+2]=255;n.activeTexture(n.TEXTURE2),n.bindTexture(n.TEXTURE_2D,this.maskTex),n.texImage2D(n.TEXTURE_2D,0,n.RGBA,e,i,0,n.RGBA,n.UNSIGNED_BYTE,s),this.hasMask=!0}setLut3d(r,e){const i=this.gl;if(!r){i.uniform1f(this.uni.uHasLut3d,0),this.lastLut3d=null;return}if(this.lastLut3d===r.pixels){i.uniform1f(this.uni.uHasLut3d,1),i.uniform1f(this.uni.uLut3dSize,e);return}this.lastLut3d=r.pixels,i.activeTexture(i.TEXTURE3),i.bindTexture(i.TEXTURE_2D,this.lut3dTex),i.pixelStorei(i.UNPACK_ALIGNMENT,1),i.texImage2D(i.TEXTURE_2D,0,i.RGBA,r.width,r.height,0,i.RGBA,i.UNSIGNED_BYTE,r.pixels),i.uniform1f(this.uni.uHasLut3d,1),i.uniform1f(this.uni.uLut3dSize,e)}setLut3dAmount(r){this.gl.uniform1f(this.uni.uLut3dAmount,Math.max(0,Math.min(1,r)))}render(r,e,i,n,s,c=!1,m=0,h=0){const a=this.gl;if(a.isContextLost())throw new Error("WebGL 上下文丢了");(this.canvas.width!==e||this.canvas.height!==i)&&(this.canvas.width=e,this.canvas.height=i),a.viewport(0,0,e,i),a.useProgram(this.program),a.uniform2f(this.uni.uTexSize,e,i),a.activeTexture(a.TEXTURE0),a.bindTexture(a.TEXTURE_2D,this.tex),a.texImage2D(a.TEXTURE_2D,0,a.RGBA,a.RGBA,a.UNSIGNED_BYTE,r),this.setLut(n);const u=this.uni,o=s.strength>0;return a.uniform1f(u.uHasMask,this.hasMask&&o?1:0),a.uniform1f(u.uSatLut,n.saturation),a.uniform1f(u.uStrength,o?s.strength:1),a.uniform1f(u.uSubject,o?s.subject:0),a.uniform1f(u.uBg,o?s.bg:0),a.uniform1f(u.uRim,o?s.rim:0),a.uniform1f(u.uCurve,o?s.curve:0),a.uniform1f(u.uWarm,o?s.warm:0),a.uniform1f(u.uSat,o?s.sat:1),a.uniform1f(u.uVig,o?s.vignette:0),a.uniform1f(u.uLift,o?s.lift:0),a.uniform1f(u.uRoll,o?s.roll:0),a.uniform1f(u.uGrain,o?s.grain:0),a.uniform1f(u.uFlipX,c?1:0),a.uniform1f(u.uDenoise,o?s.denoise??0:0),a.uniform1f(u.uSharpen,m),a.uniform1f(u.uTint,o?s.tint??0:0),a.uniform1f(u.uHdr,h),a.drawArrays(a.TRIANGLE_STRIP,0,4),this.canvas}toBlob(r,e){return new Promise((i,n)=>{this.canvas.toBlob(s=>s?i(s):n(new Error("导出失败")),r,e)})}dispose(){this.gl.isContextLost()||this.gl.getExtension("WEBGL_lose_context")?.loseContext()}}function Rt(t,r){const e=t.split(/\r?\n/);let i=0,n=[0,0,0],s=[1,1,1];const c=[];for(const a of e){const u=a.trim();if(!u||u.startsWith("#"))continue;const o=u.toUpperCase();if(o.startsWith("LUT_3D_SIZE")){i=parseInt(u.split(/\s+/)[1],10);continue}if(o.startsWith("LUT_1D_SIZE"))throw new Error("这是 1D LUT，图匣目前只吃 3D .cube");if(o.startsWith("DOMAIN_MIN")){n=u.split(/\s+/).slice(1,4).map(Number);continue}if(o.startsWith("DOMAIN_MAX")){s=u.split(/\s+/).slice(1,4).map(Number);continue}if(/^[-+.\d]/.test(u)){const g=u.split(/\s+/);g.length>=3&&c.push(Number(g[0]),Number(g[1]),Number(g[2]))}}if(!i)throw new Error("没找到 LUT_3D_SIZE，可能不是 .cube 文件");if(i<2||i>64)throw new Error(`LUT 尺寸 ${i} 不支持（2–64）`);const m=i*i*i*3;if(c.length<m)throw new Error(`数据不完整：需要 ${m/3} 行，只读到 ${c.length/3}`);const h=new Float32Array(m);for(let a=0;a<m;a++){const u=a%3,o=n[u],g=s[u];h[a]=(c[a]-o)/Math.max(1e-6,g-o)}return{size:i,data:h,name:r}}function Ft(t){const r=t.size,e=r,i=r*r,n=new Uint8Array(e*i*4);let s=0;for(let c=0;c<r;c++)for(let m=0;m<r;m++)for(let h=0;h<r;h++){const a=h,o=((c*r+m)*e+a)*4;n[o]=Z(t.data[s]*255),n[o+1]=Z(t.data[s+1]*255),n[o+2]=Z(t.data[s+2]*255),n[o+3]=255,s+=3}return{pixels:n,width:e,height:i}}function Z(t){return Math.max(0,Math.min(255,Math.round(t)))}async function jt(t){if(!/\.cube$/i.test(t.name))throw new Error("只支持 .cube 文件");if(t.size>8*1024*1024)throw new Error("LUT 文件太大了（>8MB）");const r=await t.text();return Rt(r,t.name.replace(/\.cube$/i,""))}export{Dt as D,st as L,Xt as P,It as a,Gt as b,Nt as c,Ut as d,Bt as e,Wt as f,_t as g,Ct as h,kt as i,bt as j,Ht as k,jt as l,Ft as p,Pt as r};
