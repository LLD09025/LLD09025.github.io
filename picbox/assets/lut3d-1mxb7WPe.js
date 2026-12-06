import{b as ct}from"./segment-It3YdLtQ.js";const J=.2126,Q=.7152,tt=.0722,X=1e-5,ut=5e5,ht=.45,rt=.03,lt=.19,$=.5,mt=[.46,.54],ft=.05,it=1.5,gt=.88,xt=1.28,pt=.96,vt=1.07,C=.85,H=1.18,Mt=16e6,Tt=8192,Dt={exposure:0,contrast:0,saturation:0,temperature:0},A=(t,a,e)=>t<a?a:t>e?e:t,R=t=>t<0?0:t>1?1:t;function B(t,a,e){if(!(a>0))return 0;const i=R(e)*a;let n=0;for(let o=0;o<t.length;o++)if(n+=t[o],n>=i)return(o+.5)/t.length;return(t.length-.5)/t.length}function _t(t,a=ut){const{width:e,height:i,data:n}=t,o=Math.max(1,e*i),c=Math.max(1,Math.round(Math.sqrt(o/Math.max(1,a)))),f=new Uint32Array(256),u=new Uint32Array(256),s=new Uint32Array(256),g=new Uint32Array(256),r=new Float64Array(256),h=new Float64Array(256),l=new Float64Array(256),m=[0,0,0],x=[0,0,0];let v=0,L=0,M=0,T=0;for(let w=0;w<i;w+=c){const y=w*e*4;for(let D=0;D<e;D+=c){const _=y+D*4;if(n[_+3]<8)continue;const I=n[_]/255,N=n[_+1]/255,k=n[_+2]/255;f[n[_]]++,u[n[_+1]]++,s[n[_+2]]++,m[0]+=I,m[1]+=N,m[2]+=k,x[0]+=I*I,x[1]+=N*N,x[2]+=k*k;const O=J*I+Q*N+tt*k;v+=O,L+=O*O;const z=Math.min(255,Math.max(0,Math.round(O*255)));g[z]++,r[z]+=I,h[z]+=N,l[z]+=k,M+=Math.max(I,N,k)-Math.min(I,N,k),T++}}const p=Math.max(1,T),b=[0,1,2].map(w=>{const y=m[w]/p,D=Math.sqrt(Math.max(0,x[w]/p-y*y));return{hist:[f,u,s][w],mean:y,std:D}}),d=v/p,S=Math.sqrt(Math.max(0,L/p-d*d)),U=B(g,T,.5),G=B(g,T,.01),q=B(g,T,.99),V=B(g,T,1-rt),F=Math.max(1,Math.round(T*rt));let j=F,et=0,nt=0,at=0;for(let w=255;w>=0&&j>0;w--){const y=g[w];if(!y)continue;const D=Math.min(y,j);et+=r[w]/y*D,nt+=h[w]/y*D,at+=l[w]/y*D,j-=D}const Z=Math.max(1,F-j),st=[et/Z,nt/Z,at/Z];return{width:e,height:i,sampled:T,channels:b,lumaHist:g,lumaMean:d,lumaStd:S,medianLuma:U,p01:G,p99:q,avgChroma:M/p,highlight:st,highlightThreshold:V,lumaBinR:r,lumaBinG:h,lumaBinB:l}}function dt(t){const[a,e,i]=t.channels,n=Math.max(a.mean,X),o=Math.max(e.mean,X),c=Math.max(i.mean,X),f=A(o/n,C,H),u=A(o/c,C,H),s=[1+(f-1)*$,1,1+(u-1)*$],[g,r,h]=t.highlight,l=Math.max(r,X),m=[1+(A(g/l,C,H)-1)*$,1,1+(A(h/l,C,H)-1)*$],x=Math.max(...t.highlight)-Math.min(...t.highlight),v=R((t.avgChroma-x)/Math.max(t.avgChroma,.05)),L=Math.max(Math.abs(m[0]-1),Math.abs(m[2]-1));let M=ht*(.5+v);L>.6&&(M=Math.min(M,.25)),M=A(M,.1,.8);const T=1-M,p=[A(T*s[0]+M*m[0],C,H),1,A(T*s[2]+M*m[2],C,H)];return{grayWorld:s,highlightGain:m,gains:p,highlightWeight:M}}function Ut(t,a){const{grayWorld:e,highlightGain:i,gains:n,highlightWeight:o}=dt(t),c=new Float64Array(256);let f=0;for(let d=0;d<256;d++){const S=t.lumaHist[d];if(!S)continue;const U=t.lumaBinR[d]/S*n[0],G=t.lumaBinG[d]/S,q=t.lumaBinB[d]/S*n[2],V=J*U+Q*G+tt*q,F=Math.min(255,Math.max(0,Math.round(V*255)));c[F]+=S,f+=S}const u=B(c,f,.5),s=B(c,f,.01),g=B(c,f,.99),h=.006+Math.max(0,g-s)*ft;let l=R(s-h),m=R(g+h);if(m-l<.02){const d=(l+m)/2;l=R(d-.1),m=R(d+.1)}let x=1/Math.max(m-l,X);if(x>it){const d=(l+m)/2;x=it,l=R(d-.5/x),m=R(d+.5/x)}const v=R((u-l)*x),[L,M]=mt,T=A(.5+(.5-v)*.3,L,M),p=A(Math.log(Math.max(v,.02))/Math.log(T),gt,xt),b=A(lt/Math.max(t.avgChroma,.03),pt,vt);return{stats:t,refStats:a,gains:n,grayWorld:e,highlightGain:i,highlightWeight:o,gamma:p,targetLuma:T,medianLuma:t.medianLuma,medianAfterWb:u,p01:t.p01,p99:t.p99,contrastLo:l,contrastHi:m,contrastScale:x,saturation:b,avgChroma:t.avgChroma}}function bt(t){return{exposureEv:A(t.exposure,-100,100)/100*.6,contrastScale:1+A(t.contrast,-100,100)/100*.6,saturationScale:1+A(t.saturation,-100,100)/100*.6,temperature:A(t.temperature,-100,100)/100}}function Gt(t,a){const e=Math.max(0,Math.min(1,a));if(e>=.999)return t;const i=(n,o)=>o+(n-o)*e;return{...t,gains:[i(t.gains[0],1),1,i(t.gains[2],1)],gamma:i(t.gamma,1),contrastLo:i(t.contrastLo,0),contrastHi:i(t.contrastHi,1),contrastScale:i(t.contrastScale,1),saturation:i(t.saturation,1)}}function It(t,a){const{exposureEv:e,contrastScale:i,saturationScale:n,temperature:o}=bt(a),c=Math.pow(2,e),f=[1+.16*o,1+.02*o,1-.14*o],u=A(t.saturation*n,.1,2.4),s=[];for(let h=0;h<3;h++){const l=new Float32Array(256);for(let m=0;m<256;m++){let x=m/255;x*=t.gains[h],x=R((x-t.contrastLo)*t.contrastScale),x=Math.pow(x,1/t.gamma),x*=c*f[h],x=.5+(x-.5)*i,l[m]=R(x)}s.push(l)}const g=t.refStats;if(g){const h=[t.stats.channels[0].hist,t.stats.channels[1].hist,t.stats.channels[2].hist],l=Math.max(1,t.stats.sampled);for(let m=0;m<3;m++){const x=s[m],v=h[m];let L=0,M=0;for(let S=0;S<256;S++){const U=v[S];if(!U)continue;const G=x[S];L+=G*U,M+=G*G*U}const T=L/l,p=Math.sqrt(Math.max(0,M/l-T*T)),b=g.channels[m].mean,d=g.channels[m].std;if(!(p<.01||d<1e-4))for(let S=0;S<256;S++)x[S]=R((x[S]-T)/p*d+b)}}const r=h=>{const l=new Uint8ClampedArray(256);for(let m=0;m<256;m++)l[m]=Math.round(R(h[m])*255);return l};return{r:r(s[0]),g:r(s[1]),b:r(s[2]),saturation:u}}function Nt(t,a,e=0,i=t.length/4){const{r:n,g:o,b:c,saturation:f}=a;let u=Math.max(0,Math.floor(e))*4;const s=Math.min(t.length,Math.ceil(i)*4);if(f===1){for(;u<s;u+=4)t[u]=n[t[u]],t[u+1]=o[t[u+1]],t[u+2]=c[t[u+2]];return}const g=1-f;for(;u<s;u+=4){const r=n[t[u]],h=o[t[u+1]],l=c[t[u+2]],m=J*r+Q*h+tt*l;t[u]=m*g+r*f,t[u+1]=m*g+h*f,t[u+2]=m*g+l*f}}function kt(t,a){const e=Math.max(1,t*a),i=Math.sqrt(Mt/e),n=Tt/Math.max(t,a);return Math.min(1,i,n)}const E=t=>({subject:0,bg:0,rim:0,curve:.35,sat:1,warm:0,vignette:0,lift:0,roll:0,grain:0,strength:1,...t}),ot=[E({id:"none",name:"不改",hint:"只用数据推算的结果",group:"clean",strength:0,curve:0}),E({id:"leica-classic",name:"徕卡经典",hint:"暗部压沉、中间调厚实、绿色微冷，像 M 系直出",group:"leica",curve:.52,sat:.94,warm:.035,vignette:.2,lift:-.05,roll:.22,grain:.01,strength:1}),E({id:"leica-vivid",name:"徕卡鲜艳",hint:"饱和度上来但不刺眼，红色有厚度",group:"leica",curve:.42,sat:1.08,warm:.05,vignette:.14,lift:.02,roll:.18,grain:.008,strength:1}),E({id:"leica-mono",name:"徕卡黑白",hint:"黑白里保留层次，不是死灰一片",group:"leica",curve:.6,sat:0,vignette:.22,lift:-.04,roll:.16,grain:.012,strength:1}),E({id:"leica-night",name:"徕卡夜",hint:"夜景专用：压噪、保高光、暗部留一点蓝",group:"leica",curve:.45,sat:.98,warm:-.02,vignette:.24,lift:.04,roll:.3,grain:.008,denoise:.4,strength:1}),E({id:"pop",name:"主体提亮",hint:"背景压暗、人物提亮，人一下从画面里跳出来",group:"portrait",subject:.45,bg:.72,rim:.16,curve:.38,sat:1.02,vignette:.16,lift:-.02,strength:.95}),E({id:"pop-hard",name:"背景压黑",hint:"背景几乎压到黑，只留人物，海报感",group:"portrait",subject:.5,bg:.92,rim:.2,curve:.48,sat:1.05,warm:.04,vignette:.26,lift:-.06,roll:.18,grain:.02,strength:1}),E({id:"studio",name:"棚拍人像",hint:"干净的亮人物 + 柔和背景，像补了反光板",group:"portrait",subject:.4,bg:.24,rim:.14,curve:.22,sat:.99,warm:.03,lift:.1,roll:.22,strength:.9}),E({id:"rim",name:"轮廓光",hint:"人物边缘一圈亮，背景压沉，电影海报常用",group:"portrait",subject:.3,bg:.86,rim:.5,curve:.45,sat:1.02,warm:-.04,vignette:.22,lift:-.06,grain:.02,strength:1}),E({id:"backlight",name:"逆光救回",hint:"背景高光滚降、人物脸提亮，欠曝的人像能救",group:"portrait",subject:.7,bg:.12,rim:.15,curve:.2,sat:1.02,warm:.05,lift:.12,roll:.45,strength:1}),E({id:"cine",name:"电影感",hint:"低饱和、压黑位、高光滚降，稳",group:"cinema",curve:.48,sat:.94,warm:-.02,vignette:.2,lift:.02,roll:.3,grain:.03,strength:1}),E({id:"teal",name:"青橙",hint:"阴影走青、高光走橙，好莱坞那味",group:"cinema",curve:.44,sat:1.04,warm:.06,vignette:.22,lift:.03,roll:.26,grain:.025,strength:1}),E({id:"noir",name:"黑白电影",hint:"彻底去色 + 强对比 + 明显的颗粒",group:"cinema",curve:.75,sat:0,vignette:.34,lift:-.12,grain:.012,strength:1}),E({id:"noir-subject",name:"黑白 + 人物",hint:"黑白底子，只把人物提出来提亮",group:"cinema",subject:.4,bg:.5,rim:.3,curve:.6,sat:0,vignette:.26,lift:-.08,grain:.02,strength:1}),E({id:"clean",name:"干净通透",hint:"提亮中间调、去掉灰雾，适合日常",group:"clean",curve:.24,sat:1.03,lift:.1,roll:.16,strength:.9}),E({id:"fresh",name:"日系清透",hint:"偏亮、低反差、微冷，空气感",group:"clean",curve:.18,sat:.96,warm:-.06,lift:.14,roll:.18,strength:.9}),E({id:"film",name:"胶片",hint:"褪色、绿阴影、颗粒",group:"clean",curve:.3,sat:.9,warm:.05,lift:.14,vignette:.12,grain:.045,roll:.2,strength:1}),E({id:"cyber",name:"赛博霓虹",hint:"品红配青，夜街和招牌最合适",group:"mood",curve:.5,sat:1.25,warm:-.03,vignette:.28,lift:.05,roll:.25,grain:.012,strength:1}),E({id:"gold",name:"黑金夜景",hint:"暗部压死、高光出金，城市夜景",group:"mood",curve:.65,sat:1.06,warm:.1,vignette:.32,lift:-.14,roll:.3,grain:.015,strength:1}),E({id:"vintage",name:"复古暖调",hint:"发黄、褪色，像老照片",group:"mood",curve:.32,sat:.82,warm:.16,lift:.16,vignette:.2,grain:.012,strength:1}),E({id:"moody",name:"情绪暗调",hint:"整体压暗、留一点暖，适合夜色和人像",group:"mood",subject:.3,bg:.35,curve:.5,sat:.92,warm:.05,vignette:.3,lift:-.08,roll:.25,grain:.015,strength:1})];function Wt(t){return ot.find(a=>a.id===t)??ot[0]}function Et(t,a,e){if(!t||t.length!==a*e)return null;const i=new Float32Array(a*e),n=3,o=new Float32Array(a*e);for(let c=0;c<e;c++){let f=0;const u=c*a;for(let s=-n;s<=n;s++)f+=t[u+Math.min(a-1,Math.max(0,s))]/255;for(let s=0;s<a;s++){o[u+s]=f/(2*n+1);const g=Math.max(0,Math.min(a-1,s-n)),r=Math.max(0,Math.min(a-1,s+n+1));f+=(t[u+r]-t[u+g])/255}}for(let c=0;c<a;c++){let f=0;for(let u=-n;u<=n;u++)f+=o[Math.min(e-1,Math.max(0,u))*a+c]/(2*n+1);for(let u=0;u<e;u++){i[u*a+c]=f;const s=Math.max(0,u-n),g=Math.min(e-1,u+n+1);f+=o[g*a+c]/(2*n+1)-o[s*a+c]/(2*n+1)}}return i}function Y(t,a){return a<=0?t:t+Math.sin((t-.5)*Math.PI)*(t-.5)*a*.9}function W(t,a,e){const i=Math.max(0,Math.min(1,(e-t)/(a-t)));return i*i*(3-2*i)}function Bt(t,a,e,i,n){if(n.strength<=0)return;const o=Et(i,a,e),c=a/2,f=e/2,u=Math.hypot(c,f),s=Math.max(0,Math.min(1,n.strength)),g=n.exposure??1;for(let r=0;r<e;r++)for(let h=0;h<a;h++){const l=(r*a+h)*4;if(t[l+3]===0)continue;let m=t[l]/255*g,x=t[l+1]/255*g,v=t[l+2]/255*g;const L=o?Math.min(1,o[r*a+h]):0,M=1-L;if(n.subject>0&&L>0){const p=1+n.subject*L*.32*(1-W(.45,.95,.299*m+.587*x+.114*v));m*=p,x*=p,v*=p}if(n.bg>0&&o){const p=1-n.bg*W(0,.75,M)*.88;m*=p,x*=p,v*=p;const b=.299*m+.587*x+.114*v,d=n.bg*M*.35;m+=(b-m)*d,x+=(b-x)*d,v+=(b-v)*d}const T=.299*m+.587*x+.114*v;if(n.lift!==0){const p=n.lift*(1-W(0,.6,T));m+=p,x+=p,v+=p}if(n.roll>0){const p=1-n.roll*W(.55,1,T)*.45;m*=p,x*=p,v*=p}if(n.curve>0&&(m=Y(m,n.curve),x=Y(x,n.curve),v=Y(v,n.curve)),n.warm!==0&&(m+=n.warm*.07,v-=n.warm*.07),n.sat!==1){const p=.299*m+.587*x+.114*v;m=p+(m-p)*n.sat,x=p+(x-p)*n.sat,v=p+(v-p)*n.sat}if(n.rim>0&&o){const p=Math.max(0,Math.min(1,W(.3,.5,L)*(1-W(.5,.8,L))));if(p>0){const b=n.rim*p*.22;m+=b,x+=b,v+=b}}if(n.vignette>0){const p=Math.hypot(h-c,r-f)/u,b=1-n.vignette*W(.45,1,p);m*=b,x*=b,v*=b}if(n.grain>0){const b=(((h*73856093^r*19349663)&1023)/1023-.5)*n.grain*.16;m+=b,x+=b,v+=b}t[l]=t[l]+(m*255-t[l])*s,t[l+1]=t[l+1]+(x*255-t[l+1])*s,t[l+2]=t[l+2]+(v*255-t[l+2])*s}}const P=t=>Math.max(0,Math.min(1,t));function St(t){const e=Math.max(1,Math.round(t.height/t.width*160)),i=document.createElement("canvas");i.width=160,i.height=e;const n=i.getContext("2d",{willReadFrequently:!0});if(!n)return 0;n.drawImage(t.bitmap,0,0,160,e);const o=n.getImageData(0,0,160,e).data,c=new Float32Array(160*e);for(let s=0,g=0;s<o.length;s+=4,g++)c[g]=(.299*o[s]+.587*o[s+1]+.114*o[s+2])/255;let f=0,u=0;for(let s=1;s<e-1;s++)for(let g=1;g<159;g++){const r=s*160+g,h=-c[r-160-1]-2*c[r-1]-c[r+160-1]+c[r-160+1]+2*c[r+1]+c[r+160+1],l=-c[r-160-1]-2*c[r-160]-c[r-160+1]+c[r+160-1]+2*c[r+160]+c[r+160+1],m=Math.hypot(h,l);if(m<.12)continue;const x=Math.atan2(h,Math.abs(l)+1e-6)*180/Math.PI;Math.abs(x)>25||(f+=x*m,u+=m)}return u<1?0:Math.max(-20,Math.min(20,f/u))}function Lt(t,a){const e=[.3333333333333333,.6666666666666666],i=[1/3];let n=0;for(const o of e)for(const c of i){const f=Math.hypot((t-o)*1.2,a-c);n=Math.max(n,1-P(f/.28))}return n}async function Ct(t){let a=[];try{a=await ct(t)}catch{a=[]}const e=St(t),i=t.width,n=t.height,o=a[0]??null,c=o?(o.x+o.w/2)/i:.5,f=o?(o.y+o.h/2)/n:.5,u=o?o.h/n:0,s=o?o.y/n:0,g=o?Lt(c,f*1.05):.5,r=[];let h=100;o?(s<.04?(r.push({level:"bad",text:`头顶几乎贴边（${(s*100).toFixed(0)}%），容易显压抑`}),h-=18):s>.3?(r.push({level:"warn",text:`头顶空了 ${(s*100).toFixed(0)}%，剪一刀会更紧`}),h-=10):r.push({level:"ok",text:`头顶留白 ${(s*100).toFixed(0)}%，舒服`}),u>.72?(r.push({level:"warn",text:"脸太满，肩膀容易出画"}),h-=8):u<.1&&(r.push({level:"warn",text:`脸只占 ${(u*100).toFixed(0)}%，人太小`}),h-=12),g>.6?r.push({level:"ok",text:"脸基本落在三分位，构图稳"}):c>.44&&c<.56?(r.push({level:"warn",text:"人在正中间，稍微偏一点会更有故事感"}),h-=6):(r.push({level:"warn",text:"主体位置略偏，可以往三分线挪"}),h-=8),h+=g*20):(r.push({level:"bad",text:"没找到人脸：构图只能按整体画面判断"}),h-=30),Math.abs(e)>1.6?(r.push({level:Math.abs(e)>5?"bad":"warn",text:`画面斜了约 ${e.toFixed(1)}°，校正一下更专业`}),h-=Math.min(20,Math.abs(e)*2.5)):r.push({level:"ok",text:"水平基本正"});let l=null;if(o&&(s<.06||s>.24||g<.5)){const x=P(u*1.55),v=P(s+u/2-x/2-(.1-s)*.5),L=4/5;let M=x*L*(n/i);M=P(M);let T=P(c-M/2);const p=P(v);l={x:T,y:p,w:M,h:x},(l.w<.25||l.h<.25)&&(l=null)}return{faceCount:a.length,faceCx:c,faceCy:f,faceRatio:u,headroom:s,thirds:g,tilt:e,crop:l,tips:r,score:Math.max(0,Math.min(100,Math.round(h)))}}function Ht(t,a){const e=Math.round(a.x*t.width),i=Math.round(a.y*t.height),n=Math.max(16,Math.round(a.w*t.width)),o=Math.max(16,Math.round(a.h*t.height)),c=document.createElement("canvas");c.width=n,c.height=o;const f=c.getContext("2d");return f&&(f.imageSmoothingQuality="high",f.drawImage(t.bitmap,e,i,n,o,0,0,n,o)),c}function Pt(t,a){const e=a*Math.PI/180,i=Math.abs(Math.sin(e)),n=Math.abs(Math.cos(e)),o=Math.round(t.width*n+t.height*i),c=Math.round(t.width*i+t.height*n),f=document.createElement("canvas");f.width=o,f.height=c;const u=f.getContext("2d");return u&&(u.translate(o/2,c/2),u.rotate(e),u.drawImage(t.bitmap,-t.width/2,-t.height/2)),f}const At=`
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
}`;class Xt{constructor(a){this.uni={},this.hasMask=!1,this.lastMask=null,this.lastLut=null,this.lastLut3d=null,this.canvas=a??document.createElement("canvas");const e=this.canvas.getContext("webgl",{alpha:!1,antialias:!1,preserveDrawingBuffer:!0});if(!e)throw new Error("浏览器没开 WebGL，调色只能用降级模式");this.gl=e;const i=(s,g)=>{const r=e.createShader(s);if(e.shaderSource(r,g),e.compileShader(r),!e.getShaderParameter(r,e.COMPILE_STATUS))throw new Error("着色器编译失败："+(e.getShaderInfoLog(r)||""));return r},n=e.createProgram();if(e.attachShader(n,i(e.VERTEX_SHADER,At)),e.attachShader(n,i(e.FRAGMENT_SHADER,wt)),e.linkProgram(n),!e.getProgramParameter(n,e.LINK_STATUS))throw new Error("着色器链接失败："+(e.getProgramInfoLog(n)||""));this.program=n,e.useProgram(n);const o=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,o),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW);const c=e.getAttribLocation(n,"aPos");e.enableVertexAttribArray(c),e.vertexAttribPointer(c,2,e.FLOAT,!1,0,0);const f=s=>{const g=e.createTexture();return e.activeTexture(e.TEXTURE0+s),e.bindTexture(e.TEXTURE_2D,g),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),g};this.tex=f(0),this.lutTex=f(1),this.maskTex=f(2),this.lut3dTex=f(3);for(const s of["uTex","uLut","uMask","uHasMask","uSatLut","uStrength","uSubject","uBg","uRim","uCurve","uWarm","uSat","uVig","uLift","uRoll","uGrain","uFlipX","uDenoise","uSharpen","uTint","uHdr","uHasLut3d","uLut3dSize","uLut3dAmount","uLut3d","uTexSize","uExp","uZoom"])this.uni[s]=e.getUniformLocation(n,s);e.uniform1i(this.uni.uTex,0),e.uniform1i(this.uni.uLut,1),e.uniform1i(this.uni.uMask,2),e.uniform1i(this.uni.uLut3d,3),e.uniform1f(this.uni.uHasLut3d,0);const u=new Uint8Array(256*4);for(let s=0;s<256;s++)u[s*4]=s,u[s*4+1]=s,u[s*4+2]=s,u[s*4+3]=255;this.setLutRaw(u)}isLost(){return this.gl.isContextLost()}maskActive(){return this.hasMask}setLutRaw(a){const e=this.gl;e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,this.lutTex),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,256,1,0,e.RGBA,e.UNSIGNED_BYTE,a)}setLut(a){if(this.lastLut===a)return;this.lastLut=a;const e=new Uint8Array(256*4);for(let i=0;i<256;i++)e[i*4]=a.r[i],e[i*4+1]=a.g[i],e[i*4+2]=a.b[i],e[i*4+3]=255;this.setLutRaw(e)}setMask(a,e,i){const n=this.gl;if(!a||a.length!==e*i){this.hasMask=!1,this.lastMask=null;return}if(this.lastMask===a&&this.hasMask)return;this.lastMask=a;const o=new Uint8Array(e*i*4);for(let c=0;c<e*i;c++)o[c*4+3]=a[c],o[c*4]=255,o[c*4+1]=255,o[c*4+2]=255;n.activeTexture(n.TEXTURE2),n.bindTexture(n.TEXTURE_2D,this.maskTex),n.texImage2D(n.TEXTURE_2D,0,n.RGBA,e,i,0,n.RGBA,n.UNSIGNED_BYTE,o),this.hasMask=!0}setLut3d(a,e){const i=this.gl;if(!a){i.uniform1f(this.uni.uHasLut3d,0),this.lastLut3d=null;return}if(this.lastLut3d===a.pixels){i.uniform1f(this.uni.uHasLut3d,1),i.uniform1f(this.uni.uLut3dSize,e);return}this.lastLut3d=a.pixels,i.activeTexture(i.TEXTURE3),i.bindTexture(i.TEXTURE_2D,this.lut3dTex),i.pixelStorei(i.UNPACK_ALIGNMENT,1),i.texImage2D(i.TEXTURE_2D,0,i.RGBA,a.width,a.height,0,i.RGBA,i.UNSIGNED_BYTE,a.pixels),i.uniform1f(this.uni.uHasLut3d,1),i.uniform1f(this.uni.uLut3dSize,e)}setLut3dAmount(a){this.gl.uniform1f(this.uni.uLut3dAmount,Math.max(0,Math.min(1,a)))}render(a,e,i,n,o,c=!1,f=0,u=0,s=1,g=1){const r=this.gl;if(r.isContextLost())throw new Error("WebGL 上下文丢了");(this.canvas.width!==e||this.canvas.height!==i)&&(this.canvas.width=e,this.canvas.height=i),r.viewport(0,0,e,i),r.useProgram(this.program),r.uniform2f(this.uni.uTexSize,e,i),r.uniform1f(this.uni.uExp,s),r.uniform1f(this.uni.uZoom,g),r.activeTexture(r.TEXTURE0),r.bindTexture(r.TEXTURE_2D,this.tex),r.texImage2D(r.TEXTURE_2D,0,r.RGBA,r.RGBA,r.UNSIGNED_BYTE,a),this.setLut(n);const h=this.uni,l=o.strength>0;return r.uniform1f(h.uHasMask,this.hasMask&&l?1:0),r.uniform1f(h.uSatLut,n.saturation),r.uniform1f(h.uStrength,l?o.strength:1),r.uniform1f(h.uSubject,l?o.subject:0),r.uniform1f(h.uBg,l?o.bg:0),r.uniform1f(h.uRim,l?o.rim:0),r.uniform1f(h.uCurve,l?o.curve:0),r.uniform1f(h.uWarm,l?o.warm:0),r.uniform1f(h.uSat,l?o.sat:1),r.uniform1f(h.uVig,l?o.vignette:0),r.uniform1f(h.uLift,l?o.lift:0),r.uniform1f(h.uRoll,l?o.roll:0),r.uniform1f(h.uGrain,l?o.grain:0),r.uniform1f(h.uFlipX,c?1:0),r.uniform1f(h.uDenoise,l?o.denoise??0:0),r.uniform1f(h.uSharpen,f),r.uniform1f(h.uTint,l?o.tint??0:0),r.uniform1f(h.uHdr,u),r.drawArrays(r.TRIANGLE_STRIP,0,4),this.canvas}toBlob(a,e){return new Promise((i,n)=>{this.canvas.toBlob(o=>o?i(o):n(new Error("导出失败")),a,e)})}dispose(){this.gl.isContextLost()||this.gl.getExtension("WEBGL_lose_context")?.loseContext()}}function Rt(t,a){const e=t.split(/\r?\n/);let i=0,n=[0,0,0],o=[1,1,1];const c=[];for(const s of e){const g=s.trim();if(!g||g.startsWith("#"))continue;const r=g.toUpperCase();if(r.startsWith("LUT_3D_SIZE")){i=parseInt(g.split(/\s+/)[1],10);continue}if(r.startsWith("LUT_1D_SIZE"))throw new Error("这是 1D LUT，图匣目前只吃 3D .cube");if(r.startsWith("DOMAIN_MIN")){n=g.split(/\s+/).slice(1,4).map(Number);continue}if(r.startsWith("DOMAIN_MAX")){o=g.split(/\s+/).slice(1,4).map(Number);continue}if(/^[-+.\d]/.test(g)){const h=g.split(/\s+/);h.length>=3&&c.push(Number(h[0]),Number(h[1]),Number(h[2]))}}if(!i)throw new Error("没找到 LUT_3D_SIZE，可能不是 .cube 文件");if(i<2||i>64)throw new Error(`LUT 尺寸 ${i} 不支持（2–64）`);const f=i*i*i*3;if(c.length<f)throw new Error(`数据不完整：需要 ${f/3} 行，只读到 ${c.length/3}`);const u=new Float32Array(f);for(let s=0;s<f;s++){const g=s%3,r=n[g],h=o[g];u[s]=(c[s]-r)/Math.max(1e-6,h-r)}return{size:i,data:u,name:a}}function Ft(t){const a=t.size,e=a,i=a*a,n=new Uint8Array(e*i*4);let o=0;for(let c=0;c<a;c++)for(let f=0;f<a;f++)for(let u=0;u<a;u++){const s=u,r=((c*a+f)*e+s)*4;n[r]=K(t.data[o]*255),n[r+1]=K(t.data[o+1]*255),n[r+2]=K(t.data[o+2]*255),n[r+3]=255,o+=3}return{pixels:n,width:e,height:i}}function K(t){return Math.max(0,Math.min(255,Math.round(t)))}async function jt(t){if(!/\.cube$/i.test(t.name))throw new Error("只支持 .cube 文件");if(t.size>8*1024*1024)throw new Error("LUT 文件太大了（>8MB）");const a=await t.text();return Rt(a,t.name.replace(/\.cube$/i,""))}export{Dt as D,ot as L,Xt as P,It as a,Gt as b,Nt as c,Ut as d,Bt as e,Wt as f,_t as g,Ct as h,kt as i,bt as j,Ht as k,jt as l,Ft as p,Pt as r};
