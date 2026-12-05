import{b as S}from"./segment-It3YdLtQ.js";const p=s=>({subject:0,bg:0,rim:0,curve:.35,sat:1,warm:0,vignette:0,lift:0,roll:0,grain:0,strength:1,...s}),y=[p({id:"none",name:"不改",hint:"只用数据推算的结果",group:"clean",strength:0,curve:0}),p({id:"leica-classic",name:"徕卡经典",hint:"暗部压沉、中间调厚实、绿色微冷，像 M 系直出",group:"leica",curve:.62,sat:.93,warm:.03,vignette:.24,lift:-.1,roll:.24,grain:.012,strength:1}),p({id:"leica-vivid",name:"徕卡鲜艳",hint:"饱和度上来但不刺眼，红色有厚度",group:"leica",curve:.5,sat:1.14,warm:.05,vignette:.16,lift:-.05,roll:.2,grain:.01,strength:1}),p({id:"leica-mono",name:"徕卡黑白",hint:"黑白里保留层次，不是死灰一片",group:"leica",curve:.72,sat:0,vignette:.26,lift:-.08,roll:.18,grain:.014,strength:1}),p({id:"leica-night",name:"徕卡夜",hint:"夜景专用：压噪、保高光、暗部留一点蓝",group:"leica",curve:.58,sat:.96,warm:-.04,vignette:.28,lift:-.06,roll:.34,grain:.01,denoise:.45,strength:1}),p({id:"pop",name:"主体提亮",hint:"背景压暗、人物提亮，人一下从画面里跳出来",group:"portrait",subject:.5,bg:.8,rim:.18,curve:.42,sat:1.05,vignette:.18,lift:-.05,strength:.95}),p({id:"pop-hard",name:"背景压黑",hint:"背景几乎压到黑，只留人物，海报感",group:"portrait",subject:.55,bg:1,rim:.22,curve:.55,sat:1.08,warm:.06,vignette:.3,lift:-.1,roll:.2,grain:.012,strength:1}),p({id:"studio",name:"棚拍人像",hint:"干净的亮人物 + 柔和背景，像补了反光板",group:"portrait",subject:.45,bg:.3,rim:.2,curve:.28,sat:.98,warm:.04,lift:.08,roll:.25,strength:.9}),p({id:"rim",name:"轮廓光",hint:"人物边缘一圈亮，背景压沉，电影海报常用",group:"portrait",subject:.3,bg:.86,rim:.5,curve:.45,sat:1.02,warm:-.04,vignette:.22,lift:-.06,grain:.02,strength:1}),p({id:"backlight",name:"逆光救回",hint:"背景高光滚降、人物脸提亮，欠曝的人像能救",group:"portrait",subject:.7,bg:.12,rim:.15,curve:.2,sat:1.02,warm:.05,lift:.12,roll:.45,strength:1}),p({id:"cine",name:"电影感",hint:"低饱和、压黑位、高光滚降，稳",group:"cinema",curve:.55,sat:.92,warm:-.03,vignette:.24,lift:-.06,roll:.35,grain:.015,strength:1}),p({id:"teal",name:"青橙",hint:"阴影走青、高光走橙，好莱坞那味",group:"cinema",curve:.5,sat:1.06,warm:.08,vignette:.28,lift:-.04,roll:.3,grain:.012,strength:1}),p({id:"noir",name:"黑白电影",hint:"彻底去色 + 强对比 + 明显的颗粒",group:"cinema",curve:.75,sat:0,vignette:.34,lift:-.12,grain:.012,strength:1}),p({id:"noir-subject",name:"黑白 + 人物",hint:"黑白底子，只把人物提出来提亮",group:"cinema",subject:.4,bg:.5,rim:.3,curve:.6,sat:0,vignette:.26,lift:-.08,grain:.02,strength:1}),p({id:"clean",name:"干净通透",hint:"提亮中间调、去掉灰雾，适合日常",group:"clean",curve:.3,sat:1.04,lift:.1,roll:.2,strength:.9}),p({id:"fresh",name:"日系清透",hint:"偏亮、低反差、微冷，空气感",group:"clean",curve:.18,sat:.96,warm:-.06,lift:.14,roll:.18,strength:.9}),p({id:"film",name:"胶片",hint:"褪色、绿阴影、颗粒",group:"clean",curve:.35,sat:.88,warm:.06,lift:.12,vignette:.14,grain:.025,roll:.22,strength:1}),p({id:"cyber",name:"赛博霓虹",hint:"品红配青，夜街和招牌最合适",group:"mood",curve:.5,sat:1.25,warm:-.03,vignette:.28,lift:.05,roll:.25,grain:.012,strength:1}),p({id:"gold",name:"黑金夜景",hint:"暗部压死、高光出金，城市夜景",group:"mood",curve:.65,sat:1.06,warm:.1,vignette:.32,lift:-.14,roll:.3,grain:.015,strength:1}),p({id:"vintage",name:"复古暖调",hint:"发黄、褪色，像老照片",group:"mood",curve:.32,sat:.82,warm:.16,lift:.16,vignette:.2,grain:.012,strength:1}),p({id:"moody",name:"情绪暗调",hint:"整体压暗、留一点暖，适合夜色和人像",group:"mood",subject:.3,bg:.35,curve:.5,sat:.92,warm:.05,vignette:.3,lift:-.08,roll:.25,grain:.015,strength:1})];function W(s){return y.find(i=>i.id===s)??y[0]}function L(s,i,t){if(!s||s.length!==i*t)return null;const u=new Float32Array(i*t),e=3,n=new Float32Array(i*t);for(let o=0;o<t;o++){let l=0;const a=o*i;for(let r=-e;r<=e;r++)l+=s[a+Math.min(i-1,Math.max(0,r))]/255;for(let r=0;r<i;r++){n[a+r]=l/(2*e+1);const c=Math.max(0,Math.min(i-1,r-e)),h=Math.max(0,Math.min(i-1,r+e+1));l+=(s[a+h]-s[a+c])/255}}for(let o=0;o<i;o++){let l=0;for(let a=-e;a<=e;a++)l+=n[Math.min(t-1,Math.max(0,a))*i+o]/(2*e+1);for(let a=0;a<t;a++){u[a*i+o]=l;const r=Math.max(0,a-e),c=Math.min(t-1,a+e+1);l+=n[c*i+o]/(2*e+1)-n[r*i+o]/(2*e+1)}}return u}function D(s,i){return i<=0?s:s+Math.sin((s-.5)*Math.PI)*(s-.5)*i*.9}function b(s,i,t){const u=Math.max(0,Math.min(1,(t-s)/(i-s)));return u*u*(3-2*u)}function F(s,i,t,u,e){if(e.strength<=0)return;const n=L(u,i,t),o=i/2,l=t/2,a=Math.hypot(o,l),r=Math.max(0,Math.min(1,e.strength));for(let c=0;c<t;c++)for(let h=0;h<i;h++){const f=(c*i+h)*4;if(s[f+3]===0)continue;let m=s[f]/255,x=s[f+1]/255,v=s[f+2]/255;const T=n?Math.min(1,n[c*i+h]):0,R=1-T;if(e.subject>0&&T>0){const g=1+e.subject*T*.32*(1-b(.45,.95,.299*m+.587*x+.114*v));m*=g,x*=g,v*=g}if(e.bg>0&&n){const g=1-e.bg*b(0,.75,R)*.88;m*=g,x*=g,v*=g;const d=.299*m+.587*x+.114*v,w=e.bg*R*.35;m+=(d-m)*w,x+=(d-x)*w,v+=(d-v)*w}const M=.299*m+.587*x+.114*v;if(e.lift!==0){const g=e.lift*(1-b(0,.6,M));m+=g,x+=g,v+=g}if(e.roll>0){const g=1-e.roll*b(.55,1,M)*.45;m*=g,x*=g,v*=g}if(e.curve>0&&(m=D(m,e.curve),x=D(x,e.curve),v=D(v,e.curve)),e.warm!==0&&(m+=e.warm*.07,v-=e.warm*.07),e.sat!==1){const g=.299*m+.587*x+.114*v;m=g+(m-g)*e.sat,x=g+(x-g)*e.sat,v=g+(v-g)*e.sat}if(e.rim>0&&n){const g=Math.max(0,Math.min(1,b(.3,.5,T)*(1-b(.5,.8,T))));if(g>0){const d=e.rim*g*.22;m+=d,x+=d,v+=d}}if(e.vignette>0){const g=Math.hypot(h-o,c-l)/a,d=1-e.vignette*b(.45,1,g);m*=d,x*=d,v*=d}if(e.grain>0){const d=(((h*73856093^c*19349663)&1023)/1023-.5)*e.grain*.16;m+=d,x+=d,v+=d}s[f]=s[f]+(m*255-s[f])*r,s[f+1]=s[f+1]+(x*255-s[f+1])*r,s[f+2]=s[f+2]+(v*255-s[f+2])*r}}const E=s=>Math.max(0,Math.min(1,s));function A(s){const t=Math.max(1,Math.round(s.height/s.width*160)),u=document.createElement("canvas");u.width=160,u.height=t;const e=u.getContext("2d",{willReadFrequently:!0});if(!e)return 0;e.drawImage(s.bitmap,0,0,160,t);const n=e.getImageData(0,0,160,t).data,o=new Float32Array(160*t);for(let r=0,c=0;r<n.length;r+=4,c++)o[c]=(.299*n[r]+.587*n[r+1]+.114*n[r+2])/255;let l=0,a=0;for(let r=1;r<t-1;r++)for(let c=1;c<159;c++){const h=r*160+c,f=-o[h-160-1]-2*o[h-1]-o[h+160-1]+o[h-160+1]+2*o[h+1]+o[h+160+1],m=-o[h-160-1]-2*o[h-160]-o[h-160+1]+o[h+160-1]+2*o[h+160]+o[h+160+1],x=Math.hypot(f,m);if(x<.12)continue;const v=Math.atan2(f,Math.abs(m)+1e-6)*180/Math.PI;Math.abs(v)>25||(l+=v*x,a+=x)}return a<1?0:Math.max(-20,Math.min(20,l/a))}function U(s,i){const t=[.3333333333333333,.6666666666666666],u=[1/3];let e=0;for(const n of t)for(const o of u){const l=Math.hypot((s-n)*1.2,i-o);e=Math.max(e,1-E(l/.28))}return e}async function I(s){let i=[];try{i=await S(s)}catch{i=[]}const t=A(s),u=s.width,e=s.height,n=i[0]??null,o=n?(n.x+n.w/2)/u:.5,l=n?(n.y+n.h/2)/e:.5,a=n?n.h/e:0,r=n?n.y/e:0,c=n?U(o,l*1.05):.5,h=[];let f=100;n?(r<.04?(h.push({level:"bad",text:`头顶几乎贴边（${(r*100).toFixed(0)}%），容易显压抑`}),f-=18):r>.3?(h.push({level:"warn",text:`头顶空了 ${(r*100).toFixed(0)}%，剪一刀会更紧`}),f-=10):h.push({level:"ok",text:`头顶留白 ${(r*100).toFixed(0)}%，舒服`}),a>.72?(h.push({level:"warn",text:"脸太满，肩膀容易出画"}),f-=8):a<.1&&(h.push({level:"warn",text:`脸只占 ${(a*100).toFixed(0)}%，人太小`}),f-=12),c>.6?h.push({level:"ok",text:"脸基本落在三分位，构图稳"}):o>.44&&o<.56?(h.push({level:"warn",text:"人在正中间，稍微偏一点会更有故事感"}),f-=6):(h.push({level:"warn",text:"主体位置略偏，可以往三分线挪"}),f-=8),f+=c*20):(h.push({level:"bad",text:"没找到人脸：构图只能按整体画面判断"}),f-=30),Math.abs(t)>1.6?(h.push({level:Math.abs(t)>5?"bad":"warn",text:`画面斜了约 ${t.toFixed(1)}°，校正一下更专业`}),f-=Math.min(20,Math.abs(t)*2.5)):h.push({level:"ok",text:"水平基本正"});let m=null;if(n&&(r<.06||r>.24||c<.5)){const v=E(a*1.55),T=E(r+a/2-v/2-(.1-r)*.5),R=4/5;let M=v*R*(e/u);M=E(M);let g=E(o-M/2);const d=E(T);m={x:g,y:d,w:M,h:v},(m.w<.25||m.h<.25)&&(m=null)}return{faceCount:i.length,faceCx:o,faceCy:l,faceRatio:a,headroom:r,thirds:c,tilt:t,crop:m,tips:h,score:Math.max(0,Math.min(100,Math.round(f)))}}function X(s,i){const t=Math.round(i.x*s.width),u=Math.round(i.y*s.height),e=Math.max(16,Math.round(i.w*s.width)),n=Math.max(16,Math.round(i.h*s.height)),o=document.createElement("canvas");o.width=e,o.height=n;const l=o.getContext("2d");return l&&(l.imageSmoothingQuality="high",l.drawImage(s.bitmap,t,u,e,n,0,0,e,n)),o}function B(s,i){const t=i*Math.PI/180,u=Math.abs(Math.sin(t)),e=Math.abs(Math.cos(t)),n=Math.round(s.width*e+s.height*u),o=Math.round(s.width*u+s.height*e),l=document.createElement("canvas");l.width=n,l.height=o;const a=l.getContext("2d");return a&&(a.translate(n/2,o/2),a.rotate(t),a.drawImage(s.bitmap,-s.width/2,-s.height/2)),l}const _=`
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2((aPos.x + 1.0) * 0.5, 1.0 - (aPos.y + 1.0) * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,k=`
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
}`;class C{constructor(i){this.uni={},this.hasMask=!1,this.lastMask=null,this.lastLut=null,this.canvas=i??document.createElement("canvas");const t=this.canvas.getContext("webgl",{alpha:!1,antialias:!1,preserveDrawingBuffer:!0});if(!t)throw new Error("浏览器没开 WebGL，调色只能用降级模式");this.gl=t;const u=(r,c)=>{const h=t.createShader(r);if(t.shaderSource(h,c),t.compileShader(h),!t.getShaderParameter(h,t.COMPILE_STATUS))throw new Error("着色器编译失败："+(t.getShaderInfoLog(h)||""));return h},e=t.createProgram();if(t.attachShader(e,u(t.VERTEX_SHADER,_)),t.attachShader(e,u(t.FRAGMENT_SHADER,k)),t.linkProgram(e),!t.getProgramParameter(e,t.LINK_STATUS))throw new Error("着色器链接失败："+(t.getProgramInfoLog(e)||""));this.program=e,t.useProgram(e);const n=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,n),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),t.STATIC_DRAW);const o=t.getAttribLocation(e,"aPos");t.enableVertexAttribArray(o),t.vertexAttribPointer(o,2,t.FLOAT,!1,0,0);const l=r=>{const c=t.createTexture();return t.activeTexture(t.TEXTURE0+r),t.bindTexture(t.TEXTURE_2D,c),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),c};this.tex=l(0),this.lutTex=l(1),this.maskTex=l(2);for(const r of["uTex","uLut","uMask","uHasMask","uSatLut","uStrength","uSubject","uBg","uRim","uCurve","uWarm","uSat","uVig","uLift","uRoll","uGrain","uFlipX","uDenoise","uSharpen"])this.uni[r]=t.getUniformLocation(e,r);t.uniform1i(this.uni.uTex,0),t.uniform1i(this.uni.uLut,1),t.uniform1i(this.uni.uMask,2);const a=new Uint8Array(256*4);for(let r=0;r<256;r++)a[r*4]=r,a[r*4+1]=r,a[r*4+2]=r,a[r*4+3]=255;this.setLutRaw(a)}isLost(){return this.gl.isContextLost()}setLutRaw(i){const t=this.gl;t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,this.lutTex),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,256,1,0,t.RGBA,t.UNSIGNED_BYTE,i)}setLut(i){if(this.lastLut===i)return;this.lastLut=i;const t=new Uint8Array(256*4);for(let u=0;u<256;u++)t[u*4]=i.r[u],t[u*4+1]=i.g[u],t[u*4+2]=i.b[u],t[u*4+3]=255;this.setLutRaw(t)}setMask(i,t,u){const e=this.gl;if(!i||i.length!==t*u){this.hasMask=!1,this.lastMask=null;return}if(this.lastMask===i&&this.hasMask)return;this.lastMask=i;const n=new Uint8Array(t*u*4);for(let o=0;o<t*u;o++)n[o*4+3]=i[o],n[o*4]=255,n[o*4+1]=255,n[o*4+2]=255;e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,this.maskTex),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,t,u,0,e.RGBA,e.UNSIGNED_BYTE,n),this.hasMask=!0}render(i,t,u,e,n,o=!1,l=0){const a=this.gl;if(a.isContextLost())throw new Error("WebGL 上下文丢了");(this.canvas.width!==t||this.canvas.height!==u)&&(this.canvas.width=t,this.canvas.height=u),a.viewport(0,0,t,u),a.useProgram(this.program),a.activeTexture(a.TEXTURE0),a.bindTexture(a.TEXTURE_2D,this.tex),a.texImage2D(a.TEXTURE_2D,0,a.RGBA,a.RGBA,a.UNSIGNED_BYTE,i),this.setLut(e);const r=this.uni,c=n.strength>0;return a.uniform1f(r.uHasMask,this.hasMask&&c?1:0),a.uniform1f(r.uSatLut,e.saturation),a.uniform1f(r.uStrength,c?n.strength:1),a.uniform1f(r.uSubject,c?n.subject:0),a.uniform1f(r.uBg,c?n.bg:0),a.uniform1f(r.uRim,c?n.rim:0),a.uniform1f(r.uCurve,c?n.curve:0),a.uniform1f(r.uWarm,c?n.warm:0),a.uniform1f(r.uSat,c?n.sat:1),a.uniform1f(r.uVig,c?n.vignette:0),a.uniform1f(r.uLift,c?n.lift:0),a.uniform1f(r.uRoll,c?n.roll:0),a.uniform1f(r.uGrain,c?n.grain:0),a.uniform1f(r.uFlipX,o?1:0),a.uniform1f(r.uDenoise,c?n.denoise??0:0),a.uniform1f(r.uSharpen,l),a.drawArrays(a.TRIANGLE_STRIP,0,4),this.canvas}toBlob(i,t){return new Promise((u,e)=>{this.canvas.toBlob(n=>n?u(n):e(new Error("导出失败")),i,t)})}dispose(){this.gl.isContextLost()||this.gl.getExtension("WEBGL_lose_context")?.loseContext()}}export{y as L,C as P,F as a,I as b,X as c,W as f,B as r};
