import{b as U}from"./segment-It3YdLtQ.js";const p=s=>({subject:0,bg:0,rim:0,curve:.35,sat:1,warm:0,vignette:0,lift:0,roll:0,grain:0,strength:1,...s}),L=[p({id:"none",name:"不改",hint:"只用数据推算的结果",group:"clean",strength:0,curve:0}),p({id:"pop",name:"主体提亮",hint:"背景压暗、人物提亮，人一下从画面里跳出来",group:"portrait",subject:.5,bg:.8,rim:.18,curve:.42,sat:1.05,vignette:.18,lift:-.05,strength:.95}),p({id:"pop-hard",name:"背景压黑",hint:"背景几乎压到黑，只留人物，海报感",group:"portrait",subject:.55,bg:1,rim:.22,curve:.55,sat:1.08,warm:.06,vignette:.3,lift:-.1,roll:.2,grain:.03,strength:1}),p({id:"studio",name:"棚拍人像",hint:"干净的亮人物 + 柔和背景，像补了反光板",group:"portrait",subject:.45,bg:.3,rim:.2,curve:.28,sat:.98,warm:.04,lift:.08,roll:.25,strength:.9}),p({id:"rim",name:"轮廓光",hint:"人物边缘一圈亮，背景压沉，电影海报常用",group:"portrait",subject:.3,bg:.86,rim:.5,curve:.45,sat:1.02,warm:-.04,vignette:.22,lift:-.06,grain:.02,strength:1}),p({id:"backlight",name:"逆光救回",hint:"背景高光滚降、人物脸提亮，欠曝的人像能救",group:"portrait",subject:.7,bg:.12,rim:.15,curve:.2,sat:1.02,warm:.05,lift:.12,roll:.45,strength:1}),p({id:"cine",name:"电影感",hint:"低饱和、压黑位、高光滚降，稳",group:"cinema",curve:.55,sat:.92,warm:-.03,vignette:.24,lift:-.06,roll:.35,grain:.035,strength:1}),p({id:"teal",name:"青橙",hint:"阴影走青、高光走橙，好莱坞那味",group:"cinema",curve:.5,sat:1.06,warm:.08,vignette:.28,lift:-.04,roll:.3,grain:.03,strength:1}),p({id:"noir",name:"黑白电影",hint:"彻底去色 + 强对比 + 明显的颗粒",group:"cinema",curve:.75,sat:0,vignette:.34,lift:-.12,grain:.07,strength:1}),p({id:"noir-subject",name:"黑白 + 人物",hint:"黑白底子，只把人物提出来提亮",group:"cinema",subject:.4,bg:.5,rim:.3,curve:.6,sat:0,vignette:.26,lift:-.08,grain:.05,strength:1}),p({id:"clean",name:"干净通透",hint:"提亮中间调、去掉灰雾，适合日常",group:"clean",curve:.3,sat:1.04,lift:.1,roll:.2,strength:.9}),p({id:"fresh",name:"日系清透",hint:"偏亮、低反差、微冷，空气感",group:"clean",curve:.18,sat:.96,warm:-.06,lift:.14,roll:.18,strength:.9}),p({id:"film",name:"胶片",hint:"褪色、绿阴影、颗粒",group:"clean",curve:.35,sat:.88,warm:.06,lift:.12,vignette:.14,grain:.06,roll:.22,strength:1}),p({id:"cyber",name:"赛博霓虹",hint:"品红配青，夜街和招牌最合适",group:"mood",curve:.5,sat:1.25,warm:-.03,vignette:.28,lift:.05,roll:.25,grain:.03,strength:1}),p({id:"gold",name:"黑金夜景",hint:"暗部压死、高光出金，城市夜景",group:"mood",curve:.65,sat:1.06,warm:.1,vignette:.32,lift:-.14,roll:.3,grain:.04,strength:1}),p({id:"vintage",name:"复古暖调",hint:"发黄、褪色，像老照片",group:"mood",curve:.32,sat:.82,warm:.16,lift:.16,vignette:.2,grain:.07,strength:1}),p({id:"moody",name:"情绪暗调",hint:"整体压暗、留一点暖，适合夜色和人像",group:"mood",subject:.3,bg:.35,curve:.5,sat:.92,warm:.05,vignette:.3,lift:-.08,roll:.25,grain:.04,strength:1})];function W(s){return L.find(t=>t.id===s)??L[0]}function S(s,t,n){if(!s||s.length!==t*n)return null;const o=new Float32Array(t*n),a=3,r=new Float32Array(t*n);for(let e=0;e<n;e++){let u=0;const i=e*t;for(let c=-a;c<=a;c++)u+=s[i+Math.min(t-1,Math.max(0,c))]/255;for(let c=0;c<t;c++){r[i+c]=u/(2*a+1);const l=Math.max(0,Math.min(t-1,c-a)),h=Math.max(0,Math.min(t-1,c+a+1));u+=(s[i+h]-s[i+l])/255}}for(let e=0;e<t;e++){let u=0;for(let i=-a;i<=a;i++)u+=r[Math.min(n-1,Math.max(0,i))*t+e]/(2*a+1);for(let i=0;i<n;i++){o[i*t+e]=u;const c=Math.max(0,i-a),l=Math.min(n-1,i+a+1);u+=r[l*t+e]/(2*a+1)-r[c*t+e]/(2*a+1)}}return o}function y(s,t){return t<=0?s:s+Math.sin((s-.5)*Math.PI)*(s-.5)*t*.9}function b(s,t,n){const o=Math.max(0,Math.min(1,(n-s)/(t-s)));return o*o*(3-2*o)}function I(s,t,n,o,a){if(a.strength<=0)return;const r=S(o,t,n),e=t/2,u=n/2,i=Math.hypot(e,u),c=Math.max(0,Math.min(1,a.strength));for(let l=0;l<n;l++)for(let h=0;h<t;h++){const f=(l*t+h)*4;if(s[f+3]===0)continue;let m=s[f]/255,x=s[f+1]/255,v=s[f+2]/255;const M=r?Math.min(1,r[l*t+h]):0,R=1-M;if(a.subject>0&&M>0){const g=1+a.subject*M*.32*(1-b(.45,.95,.299*m+.587*x+.114*v));m*=g,x*=g,v*=g}if(a.bg>0&&r){const g=1-a.bg*b(0,.75,R)*.88;m*=g,x*=g,v*=g;const d=.299*m+.587*x+.114*v,w=a.bg*R*.35;m+=(d-m)*w,x+=(d-x)*w,v+=(d-v)*w}const T=.299*m+.587*x+.114*v;if(a.lift!==0){const g=a.lift*(1-b(0,.6,T));m+=g,x+=g,v+=g}if(a.roll>0){const g=1-a.roll*b(.55,1,T)*.45;m*=g,x*=g,v*=g}if(a.curve>0&&(m=y(m,a.curve),x=y(x,a.curve),v=y(v,a.curve)),a.warm!==0&&(m+=a.warm*.07,v-=a.warm*.07),a.sat!==1){const g=.299*m+.587*x+.114*v;m=g+(m-g)*a.sat,x=g+(x-g)*a.sat,v=g+(v-g)*a.sat}if(a.rim>0&&r){const g=Math.max(0,Math.min(1,b(.3,.5,M)*(1-b(.5,.8,M))));if(g>0){const d=a.rim*g*.22;m+=d,x+=d,v+=d}}if(a.vignette>0){const g=Math.hypot(h-e,l-u)/i,d=1-a.vignette*b(.45,1,g);m*=d,x*=d,v*=d}if(a.grain>0){const d=(((h*73856093^l*19349663)&1023)/1023-.5)*a.grain*.16;m+=d,x+=d,v+=d}s[f]=s[f]+(m*255-s[f])*c,s[f+1]=s[f+1]+(x*255-s[f+1])*c,s[f+2]=s[f+2]+(v*255-s[f+2])*c}}const E=s=>Math.max(0,Math.min(1,s));function D(s){const n=Math.max(1,Math.round(s.height/s.width*160)),o=document.createElement("canvas");o.width=160,o.height=n;const a=o.getContext("2d",{willReadFrequently:!0});if(!a)return 0;a.drawImage(s.bitmap,0,0,160,n);const r=a.getImageData(0,0,160,n).data,e=new Float32Array(160*n);for(let c=0,l=0;c<r.length;c+=4,l++)e[l]=(.299*r[c]+.587*r[c+1]+.114*r[c+2])/255;let u=0,i=0;for(let c=1;c<n-1;c++)for(let l=1;l<159;l++){const h=c*160+l,f=-e[h-160-1]-2*e[h-1]-e[h+160-1]+e[h-160+1]+2*e[h+1]+e[h+160+1],m=-e[h-160-1]-2*e[h-160]-e[h-160+1]+e[h+160-1]+2*e[h+160]+e[h+160+1],x=Math.hypot(f,m);if(x<.12)continue;const v=Math.atan2(f,Math.abs(m)+1e-6)*180/Math.PI;Math.abs(v)>25||(u+=v*x,i+=x)}return i<1?0:Math.max(-20,Math.min(20,u/i))}function A(s,t){const n=[.3333333333333333,.6666666666666666],o=[1/3];let a=0;for(const r of n)for(const e of o){const u=Math.hypot((s-r)*1.2,t-e);a=Math.max(a,1-E(u/.28))}return a}async function B(s){let t=[];try{t=await U(s)}catch{t=[]}const n=D(s),o=s.width,a=s.height,r=t[0]??null,e=r?(r.x+r.w/2)/o:.5,u=r?(r.y+r.h/2)/a:.5,i=r?r.h/a:0,c=r?r.y/a:0,l=r?A(e,u*1.05):.5,h=[];let f=100;r?(c<.04?(h.push({level:"bad",text:`头顶几乎贴边（${(c*100).toFixed(0)}%），容易显压抑`}),f-=18):c>.3?(h.push({level:"warn",text:`头顶空了 ${(c*100).toFixed(0)}%，剪一刀会更紧`}),f-=10):h.push({level:"ok",text:`头顶留白 ${(c*100).toFixed(0)}%，舒服`}),i>.72?(h.push({level:"warn",text:"脸太满，肩膀容易出画"}),f-=8):i<.1&&(h.push({level:"warn",text:`脸只占 ${(i*100).toFixed(0)}%，人太小`}),f-=12),l>.6?h.push({level:"ok",text:"脸基本落在三分位，构图稳"}):e>.44&&e<.56?(h.push({level:"warn",text:"人在正中间，稍微偏一点会更有故事感"}),f-=6):(h.push({level:"warn",text:"主体位置略偏，可以往三分线挪"}),f-=8),f+=l*20):(h.push({level:"bad",text:"没找到人脸：构图只能按整体画面判断"}),f-=30),Math.abs(n)>1.6?(h.push({level:Math.abs(n)>5?"bad":"warn",text:`画面斜了约 ${n.toFixed(1)}°，校正一下更专业`}),f-=Math.min(20,Math.abs(n)*2.5)):h.push({level:"ok",text:"水平基本正"});let m=null;if(r&&(c<.06||c>.24||l<.5)){const v=E(i*1.55),M=E(c+i/2-v/2-(.1-c)*.5),R=4/5;let T=v*R*(a/o);T=E(T);let g=E(e-T/2);const d=E(M);m={x:g,y:d,w:T,h:v},(m.w<.25||m.h<.25)&&(m=null)}return{faceCount:t.length,faceCx:e,faceCy:u,faceRatio:i,headroom:c,thirds:l,tilt:n,crop:m,tips:h,score:Math.max(0,Math.min(100,Math.round(f)))}}function C(s,t){const n=Math.round(t.x*s.width),o=Math.round(t.y*s.height),a=Math.max(16,Math.round(t.w*s.width)),r=Math.max(16,Math.round(t.h*s.height)),e=document.createElement("canvas");e.width=a,e.height=r;const u=e.getContext("2d");return u&&(u.imageSmoothingQuality="high",u.drawImage(s.bitmap,n,o,a,r,0,0,a,r)),e}function G(s,t){const n=t*Math.PI/180,o=Math.abs(Math.sin(n)),a=Math.abs(Math.cos(n)),r=Math.round(s.width*a+s.height*o),e=Math.round(s.width*o+s.height*a),u=document.createElement("canvas");u.width=r,u.height=e;const i=u.getContext("2d");return i&&(i.translate(r/2,e/2),i.rotate(n),i.drawImage(s.bitmap,-s.width/2,-s.height/2)),u}const _=`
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

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

void main() {
  vec3 src = texture2D(uTex, vUv).rgb;

  // ---------- 1. 数据推算的 LUT（三通道各查一次表）----------
  vec3 c;
  c.r = texture2D(uLut, vec2(src.r, 0.5)).r;
  c.g = texture2D(uLut, vec2(src.g, 0.5)).g;
  c.b = texture2D(uLut, vec2(src.b, 0.5)).b;

  // LUT 里的饱和度
  float lg = luma(c);
  c = mix(vec3(lg), c, uSatLut);

  // ---------- 2. 主体权重（3x3 采样，把蒙版边缘揉软）----------
  float t = 0.0;
  if (uHasMask > 0.5) {
    vec2 px = vec2(1.0) / vec2(textureSize(uMask, 0));
    t += texture2D(uMask, vUv).a;
    t += texture2D(uMask, vUv + vec2(px.x, 0.0)).a;
    t += texture2D(uMask, vUv - vec2(px.x, 0.0)).a;
    t += texture2D(uMask, vUv + vec2(0.0, px.y)).a;
    t += texture2D(uMask, vUv - vec2(0.0, px.y)).a;
    t += texture2D(uMask, vUv + px).a;
    t += texture2D(uMask, vUv - px).a;
    t += texture2D(uMask, vUv + vec2(px.x, -px.y)).a;
    t += texture2D(uMask, vUv + vec2(-px.x, px.y)).a;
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
    float d = distance(vUv, vec2(0.5));
    c *= 1.0 - uVig * smoothstep(0.45, 1.0, d * 1.15);
  }

  // ---------- 9. 颗粒 ----------
  if (uGrain > 0.0) {
    float n = hash(vUv * vec2(1920.0, 1080.0)) - 0.5;
    c += n * uGrain * 0.16;
  }

  c = mix(src, c, clamp(uStrength, 0.0, 1.0));
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;class F{constructor(){this.uni={},this.hasMask=!1,this.lastMask=null,this.canvas=document.createElement("canvas");const t=this.canvas.getContext("webgl",{alpha:!1,antialias:!1,preserveDrawingBuffer:!0});if(!t)throw new Error("浏览器没开 WebGL，调色只能用降级模式");this.gl=t;const n=(i,c)=>{const l=t.createShader(i);if(t.shaderSource(l,c),t.compileShader(l),!t.getShaderParameter(l,t.COMPILE_STATUS))throw new Error("着色器编译失败："+(t.getShaderInfoLog(l)||""));return l},o=t.createProgram();if(t.attachShader(o,n(t.VERTEX_SHADER,_)),t.attachShader(o,n(t.FRAGMENT_SHADER,k)),t.linkProgram(o),!t.getProgramParameter(o,t.LINK_STATUS))throw new Error("着色器链接失败："+(t.getProgramInfoLog(o)||""));this.program=o,t.useProgram(o);const a=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,a),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),t.STATIC_DRAW);const r=t.getAttribLocation(o,"aPos");t.enableVertexAttribArray(r),t.vertexAttribPointer(r,2,t.FLOAT,!1,0,0);const e=i=>{const c=t.createTexture();return t.activeTexture(t.TEXTURE0+i),t.bindTexture(t.TEXTURE_2D,c),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),c};this.tex=e(0),this.lutTex=e(1),this.maskTex=e(2);for(const i of["uTex","uLut","uMask","uHasMask","uSatLut","uStrength","uSubject","uBg","uRim","uCurve","uWarm","uSat","uVig","uLift","uRoll","uGrain"])this.uni[i]=t.getUniformLocation(o,i);t.uniform1i(this.uni.uTex,0),t.uniform1i(this.uni.uLut,1),t.uniform1i(this.uni.uMask,2);const u=new Uint8Array(256*4);for(let i=0;i<256;i++)u[i*4]=i,u[i*4+1]=i,u[i*4+2]=i,u[i*4+3]=255;this.setLutRaw(u)}isLost(){return this.gl.isContextLost()}setLutRaw(t){const n=this.gl;n.activeTexture(n.TEXTURE1),n.bindTexture(n.TEXTURE_2D,this.lutTex),n.texImage2D(n.TEXTURE_2D,0,n.RGBA,256,1,0,n.RGBA,n.UNSIGNED_BYTE,t)}setLut(t){const n=new Uint8Array(1024);for(let o=0;o<256;o++)n[o*4]=t.r[o],n[o*4+1]=t.g[o],n[o*4+2]=t.b[o],n[o*4+3]=255;this.setLutRaw(n)}setMask(t,n,o){const a=this.gl;if(!t||t.length!==n*o){this.hasMask=!1,this.lastMask=null;return}if(this.lastMask===t&&this.hasMask)return;this.lastMask=t;const r=new Uint8Array(n*o*4);for(let e=0;e<n*o;e++)r[e*4+3]=t[e],r[e*4]=255,r[e*4+1]=255,r[e*4+2]=255;a.activeTexture(a.TEXTURE2),a.bindTexture(a.TEXTURE_2D,this.maskTex),a.texImage2D(a.TEXTURE_2D,0,a.RGBA,n,o,0,a.RGBA,a.UNSIGNED_BYTE,r),this.hasMask=!0}render(t,n,o,a,r){const e=this.gl;if(e.isContextLost())throw new Error("WebGL 上下文丢了");(this.canvas.width!==n||this.canvas.height!==o)&&(this.canvas.width=n,this.canvas.height=o),e.viewport(0,0,n,o),e.useProgram(this.program),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,this.tex),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,t),this.setLut(a);const u=this.uni,i=r.strength>0;return e.uniform1f(u.uHasMask,this.hasMask&&i?1:0),e.uniform1f(u.uSatLut,a.saturation),e.uniform1f(u.uStrength,i?r.strength:1),e.uniform1f(u.uSubject,i?r.subject:0),e.uniform1f(u.uBg,i?r.bg:0),e.uniform1f(u.uRim,i?r.rim:0),e.uniform1f(u.uCurve,i?r.curve:0),e.uniform1f(u.uWarm,i?r.warm:0),e.uniform1f(u.uSat,i?r.sat:1),e.uniform1f(u.uVig,i?r.vignette:0),e.uniform1f(u.uLift,i?r.lift:0),e.uniform1f(u.uRoll,i?r.roll:0),e.uniform1f(u.uGrain,i?r.grain:0),e.drawArrays(e.TRIANGLE_STRIP,0,4),this.canvas}toBlob(t,n){return new Promise((o,a)=>{this.canvas.toBlob(r=>r?o(r):a(new Error("导出失败")),t,n)})}dispose(){this.gl.isContextLost()||this.gl.getExtension("WEBGL_lose_context")?.loseContext()}}export{L,F as P,I as a,B as b,C as c,W as f,G as r};
