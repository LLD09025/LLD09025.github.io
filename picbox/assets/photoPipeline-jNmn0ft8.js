import{b as L}from"./segment-It3YdLtQ.js";const d=s=>({subject:0,bg:0,rim:0,curve:.35,sat:1,warm:0,vignette:0,lift:0,roll:0,grain:0,strength:1,...s}),D=[d({id:"none",name:"不改",hint:"只用数据推算的结果",group:"clean",strength:0,curve:0}),d({id:"pop",name:"主体提亮",hint:"背景压暗、人物提亮，人一下从画面里跳出来",group:"portrait",subject:.5,bg:.8,rim:.18,curve:.42,sat:1.05,vignette:.18,lift:-.05,strength:.95}),d({id:"pop-hard",name:"背景压黑",hint:"背景几乎压到黑，只留人物，海报感",group:"portrait",subject:.55,bg:1,rim:.22,curve:.55,sat:1.08,warm:.06,vignette:.3,lift:-.1,roll:.2,grain:.012,strength:1}),d({id:"studio",name:"棚拍人像",hint:"干净的亮人物 + 柔和背景，像补了反光板",group:"portrait",subject:.45,bg:.3,rim:.2,curve:.28,sat:.98,warm:.04,lift:.08,roll:.25,strength:.9}),d({id:"rim",name:"轮廓光",hint:"人物边缘一圈亮，背景压沉，电影海报常用",group:"portrait",subject:.3,bg:.86,rim:.5,curve:.45,sat:1.02,warm:-.04,vignette:.22,lift:-.06,grain:.02,strength:1}),d({id:"backlight",name:"逆光救回",hint:"背景高光滚降、人物脸提亮，欠曝的人像能救",group:"portrait",subject:.7,bg:.12,rim:.15,curve:.2,sat:1.02,warm:.05,lift:.12,roll:.45,strength:1}),d({id:"cine",name:"电影感",hint:"低饱和、压黑位、高光滚降，稳",group:"cinema",curve:.55,sat:.92,warm:-.03,vignette:.24,lift:-.06,roll:.35,grain:.015,strength:1}),d({id:"teal",name:"青橙",hint:"阴影走青、高光走橙，好莱坞那味",group:"cinema",curve:.5,sat:1.06,warm:.08,vignette:.28,lift:-.04,roll:.3,grain:.012,strength:1}),d({id:"noir",name:"黑白电影",hint:"彻底去色 + 强对比 + 明显的颗粒",group:"cinema",curve:.75,sat:0,vignette:.34,lift:-.12,grain:.012,strength:1}),d({id:"noir-subject",name:"黑白 + 人物",hint:"黑白底子，只把人物提出来提亮",group:"cinema",subject:.4,bg:.5,rim:.3,curve:.6,sat:0,vignette:.26,lift:-.08,grain:.02,strength:1}),d({id:"clean",name:"干净通透",hint:"提亮中间调、去掉灰雾，适合日常",group:"clean",curve:.3,sat:1.04,lift:.1,roll:.2,strength:.9}),d({id:"fresh",name:"日系清透",hint:"偏亮、低反差、微冷，空气感",group:"clean",curve:.18,sat:.96,warm:-.06,lift:.14,roll:.18,strength:.9}),d({id:"film",name:"胶片",hint:"褪色、绿阴影、颗粒",group:"clean",curve:.35,sat:.88,warm:.06,lift:.12,vignette:.14,grain:.025,roll:.22,strength:1}),d({id:"cyber",name:"赛博霓虹",hint:"品红配青，夜街和招牌最合适",group:"mood",curve:.5,sat:1.25,warm:-.03,vignette:.28,lift:.05,roll:.25,grain:.012,strength:1}),d({id:"gold",name:"黑金夜景",hint:"暗部压死、高光出金，城市夜景",group:"mood",curve:.65,sat:1.06,warm:.1,vignette:.32,lift:-.14,roll:.3,grain:.015,strength:1}),d({id:"vintage",name:"复古暖调",hint:"发黄、褪色，像老照片",group:"mood",curve:.32,sat:.82,warm:.16,lift:.16,vignette:.2,grain:.012,strength:1}),d({id:"moody",name:"情绪暗调",hint:"整体压暗、留一点暖，适合夜色和人像",group:"mood",subject:.3,bg:.35,curve:.5,sat:.92,warm:.05,vignette:.3,lift:-.08,roll:.25,grain:.015,strength:1})];function W(s){return D.find(n=>n.id===s)??D[0]}function S(s,n,t){if(!s||s.length!==n*t)return null;const c=new Float32Array(n*t),e=3,r=new Float32Array(n*t);for(let o=0;o<t;o++){let i=0;const u=o*n;for(let a=-e;a<=e;a++)i+=s[u+Math.min(n-1,Math.max(0,a))]/255;for(let a=0;a<n;a++){r[u+a]=i/(2*e+1);const g=Math.max(0,Math.min(n-1,a-e)),h=Math.max(0,Math.min(n-1,a+e+1));i+=(s[u+h]-s[u+g])/255}}for(let o=0;o<n;o++){let i=0;for(let u=-e;u<=e;u++)i+=r[Math.min(t-1,Math.max(0,u))*n+o]/(2*e+1);for(let u=0;u<t;u++){c[u*n+o]=i;const a=Math.max(0,u-e),g=Math.min(t-1,u+e+1);i+=r[g*n+o]/(2*e+1)-r[a*n+o]/(2*e+1)}}return c}function y(s,n){return n<=0?s:s+Math.sin((s-.5)*Math.PI)*(s-.5)*n*.9}function b(s,n,t){const c=Math.max(0,Math.min(1,(t-s)/(n-s)));return c*c*(3-2*c)}function F(s,n,t,c,e){if(e.strength<=0)return;const r=S(c,n,t),o=n/2,i=t/2,u=Math.hypot(o,i),a=Math.max(0,Math.min(1,e.strength));for(let g=0;g<t;g++)for(let h=0;h<n;h++){const f=(g*n+h)*4;if(s[f+3]===0)continue;let m=s[f]/255,x=s[f+1]/255,v=s[f+2]/255;const M=r?Math.min(1,r[g*n+h]):0,R=1-M;if(e.subject>0&&M>0){const l=1+e.subject*M*.32*(1-b(.45,.95,.299*m+.587*x+.114*v));m*=l,x*=l,v*=l}if(e.bg>0&&r){const l=1-e.bg*b(0,.75,R)*.88;m*=l,x*=l,v*=l;const p=.299*m+.587*x+.114*v,w=e.bg*R*.35;m+=(p-m)*w,x+=(p-x)*w,v+=(p-v)*w}const T=.299*m+.587*x+.114*v;if(e.lift!==0){const l=e.lift*(1-b(0,.6,T));m+=l,x+=l,v+=l}if(e.roll>0){const l=1-e.roll*b(.55,1,T)*.45;m*=l,x*=l,v*=l}if(e.curve>0&&(m=y(m,e.curve),x=y(x,e.curve),v=y(v,e.curve)),e.warm!==0&&(m+=e.warm*.07,v-=e.warm*.07),e.sat!==1){const l=.299*m+.587*x+.114*v;m=l+(m-l)*e.sat,x=l+(x-l)*e.sat,v=l+(v-l)*e.sat}if(e.rim>0&&r){const l=Math.max(0,Math.min(1,b(.3,.5,M)*(1-b(.5,.8,M))));if(l>0){const p=e.rim*l*.22;m+=p,x+=p,v+=p}}if(e.vignette>0){const l=Math.hypot(h-o,g-i)/u,p=1-e.vignette*b(.45,1,l);m*=p,x*=p,v*=p}if(e.grain>0){const p=(((h*73856093^g*19349663)&1023)/1023-.5)*e.grain*.16;m+=p,x+=p,v+=p}s[f]=s[f]+(m*255-s[f])*a,s[f+1]=s[f+1]+(x*255-s[f+1])*a,s[f+2]=s[f+2]+(v*255-s[f+2])*a}}const E=s=>Math.max(0,Math.min(1,s));function A(s){const t=Math.max(1,Math.round(s.height/s.width*160)),c=document.createElement("canvas");c.width=160,c.height=t;const e=c.getContext("2d",{willReadFrequently:!0});if(!e)return 0;e.drawImage(s.bitmap,0,0,160,t);const r=e.getImageData(0,0,160,t).data,o=new Float32Array(160*t);for(let a=0,g=0;a<r.length;a+=4,g++)o[g]=(.299*r[a]+.587*r[a+1]+.114*r[a+2])/255;let i=0,u=0;for(let a=1;a<t-1;a++)for(let g=1;g<159;g++){const h=a*160+g,f=-o[h-160-1]-2*o[h-1]-o[h+160-1]+o[h-160+1]+2*o[h+1]+o[h+160+1],m=-o[h-160-1]-2*o[h-160]-o[h-160+1]+o[h+160-1]+2*o[h+160]+o[h+160+1],x=Math.hypot(f,m);if(x<.12)continue;const v=Math.atan2(f,Math.abs(m)+1e-6)*180/Math.PI;Math.abs(v)>25||(i+=v*x,u+=x)}return u<1?0:Math.max(-20,Math.min(20,i/u))}function U(s,n){const t=[.3333333333333333,.6666666666666666],c=[1/3];let e=0;for(const r of t)for(const o of c){const i=Math.hypot((s-r)*1.2,n-o);e=Math.max(e,1-E(i/.28))}return e}async function I(s){let n=[];try{n=await L(s)}catch{n=[]}const t=A(s),c=s.width,e=s.height,r=n[0]??null,o=r?(r.x+r.w/2)/c:.5,i=r?(r.y+r.h/2)/e:.5,u=r?r.h/e:0,a=r?r.y/e:0,g=r?U(o,i*1.05):.5,h=[];let f=100;r?(a<.04?(h.push({level:"bad",text:`头顶几乎贴边（${(a*100).toFixed(0)}%），容易显压抑`}),f-=18):a>.3?(h.push({level:"warn",text:`头顶空了 ${(a*100).toFixed(0)}%，剪一刀会更紧`}),f-=10):h.push({level:"ok",text:`头顶留白 ${(a*100).toFixed(0)}%，舒服`}),u>.72?(h.push({level:"warn",text:"脸太满，肩膀容易出画"}),f-=8):u<.1&&(h.push({level:"warn",text:`脸只占 ${(u*100).toFixed(0)}%，人太小`}),f-=12),g>.6?h.push({level:"ok",text:"脸基本落在三分位，构图稳"}):o>.44&&o<.56?(h.push({level:"warn",text:"人在正中间，稍微偏一点会更有故事感"}),f-=6):(h.push({level:"warn",text:"主体位置略偏，可以往三分线挪"}),f-=8),f+=g*20):(h.push({level:"bad",text:"没找到人脸：构图只能按整体画面判断"}),f-=30),Math.abs(t)>1.6?(h.push({level:Math.abs(t)>5?"bad":"warn",text:`画面斜了约 ${t.toFixed(1)}°，校正一下更专业`}),f-=Math.min(20,Math.abs(t)*2.5)):h.push({level:"ok",text:"水平基本正"});let m=null;if(r&&(a<.06||a>.24||g<.5)){const v=E(u*1.55),M=E(a+u/2-v/2-(.1-a)*.5),R=4/5;let T=v*R*(e/c);T=E(T);let l=E(o-T/2);const p=E(M);m={x:l,y:p,w:T,h:v},(m.w<.25||m.h<.25)&&(m=null)}return{faceCount:n.length,faceCx:o,faceCy:i,faceRatio:u,headroom:a,thirds:g,tilt:t,crop:m,tips:h,score:Math.max(0,Math.min(100,Math.round(f)))}}function X(s,n){const t=Math.round(n.x*s.width),c=Math.round(n.y*s.height),e=Math.max(16,Math.round(n.w*s.width)),r=Math.max(16,Math.round(n.h*s.height)),o=document.createElement("canvas");o.width=e,o.height=r;const i=o.getContext("2d");return i&&(i.imageSmoothingQuality="high",i.drawImage(s.bitmap,t,c,e,r,0,0,e,r)),o}function B(s,n){const t=n*Math.PI/180,c=Math.abs(Math.sin(t)),e=Math.abs(Math.cos(t)),r=Math.round(s.width*e+s.height*c),o=Math.round(s.width*c+s.height*e),i=document.createElement("canvas");i.width=r,i.height=o;const u=i.getContext("2d");return u&&(u.translate(r/2,o/2),u.rotate(t),u.drawImage(s.bitmap,-s.width/2,-s.height/2)),i}const _=`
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
}`;class C{constructor(n){this.uni={},this.hasMask=!1,this.lastMask=null,this.lastLut=null,this.canvas=n??document.createElement("canvas");const t=this.canvas.getContext("webgl",{alpha:!1,antialias:!1,preserveDrawingBuffer:!0});if(!t)throw new Error("浏览器没开 WebGL，调色只能用降级模式");this.gl=t;const c=(a,g)=>{const h=t.createShader(a);if(t.shaderSource(h,g),t.compileShader(h),!t.getShaderParameter(h,t.COMPILE_STATUS))throw new Error("着色器编译失败："+(t.getShaderInfoLog(h)||""));return h},e=t.createProgram();if(t.attachShader(e,c(t.VERTEX_SHADER,_)),t.attachShader(e,c(t.FRAGMENT_SHADER,k)),t.linkProgram(e),!t.getProgramParameter(e,t.LINK_STATUS))throw new Error("着色器链接失败："+(t.getProgramInfoLog(e)||""));this.program=e,t.useProgram(e);const r=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,r),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),t.STATIC_DRAW);const o=t.getAttribLocation(e,"aPos");t.enableVertexAttribArray(o),t.vertexAttribPointer(o,2,t.FLOAT,!1,0,0);const i=a=>{const g=t.createTexture();return t.activeTexture(t.TEXTURE0+a),t.bindTexture(t.TEXTURE_2D,g),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),g};this.tex=i(0),this.lutTex=i(1),this.maskTex=i(2);for(const a of["uTex","uLut","uMask","uHasMask","uSatLut","uStrength","uSubject","uBg","uRim","uCurve","uWarm","uSat","uVig","uLift","uRoll","uGrain","uFlipX","uDenoise"])this.uni[a]=t.getUniformLocation(e,a);t.uniform1i(this.uni.uTex,0),t.uniform1i(this.uni.uLut,1),t.uniform1i(this.uni.uMask,2);const u=new Uint8Array(256*4);for(let a=0;a<256;a++)u[a*4]=a,u[a*4+1]=a,u[a*4+2]=a,u[a*4+3]=255;this.setLutRaw(u)}isLost(){return this.gl.isContextLost()}setLutRaw(n){const t=this.gl;t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,this.lutTex),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,256,1,0,t.RGBA,t.UNSIGNED_BYTE,n)}setLut(n){if(this.lastLut===n)return;this.lastLut=n;const t=new Uint8Array(256*4);for(let c=0;c<256;c++)t[c*4]=n.r[c],t[c*4+1]=n.g[c],t[c*4+2]=n.b[c],t[c*4+3]=255;this.setLutRaw(t)}setMask(n,t,c){const e=this.gl;if(!n||n.length!==t*c){this.hasMask=!1,this.lastMask=null;return}if(this.lastMask===n&&this.hasMask)return;this.lastMask=n;const r=new Uint8Array(t*c*4);for(let o=0;o<t*c;o++)r[o*4+3]=n[o],r[o*4]=255,r[o*4+1]=255,r[o*4+2]=255;e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,this.maskTex),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,t,c,0,e.RGBA,e.UNSIGNED_BYTE,r),this.hasMask=!0}render(n,t,c,e,r,o=!1){const i=this.gl;if(i.isContextLost())throw new Error("WebGL 上下文丢了");(this.canvas.width!==t||this.canvas.height!==c)&&(this.canvas.width=t,this.canvas.height=c),i.viewport(0,0,t,c),i.useProgram(this.program),i.activeTexture(i.TEXTURE0),i.bindTexture(i.TEXTURE_2D,this.tex),i.texImage2D(i.TEXTURE_2D,0,i.RGBA,i.RGBA,i.UNSIGNED_BYTE,n),this.setLut(e);const u=this.uni,a=r.strength>0;return i.uniform1f(u.uHasMask,this.hasMask&&a?1:0),i.uniform1f(u.uSatLut,e.saturation),i.uniform1f(u.uStrength,a?r.strength:1),i.uniform1f(u.uSubject,a?r.subject:0),i.uniform1f(u.uBg,a?r.bg:0),i.uniform1f(u.uRim,a?r.rim:0),i.uniform1f(u.uCurve,a?r.curve:0),i.uniform1f(u.uWarm,a?r.warm:0),i.uniform1f(u.uSat,a?r.sat:1),i.uniform1f(u.uVig,a?r.vignette:0),i.uniform1f(u.uLift,a?r.lift:0),i.uniform1f(u.uRoll,a?r.roll:0),i.uniform1f(u.uGrain,a?r.grain:0),i.uniform1f(u.uFlipX,o?1:0),i.uniform1f(u.uDenoise,a?r.denoise??0:0),i.drawArrays(i.TRIANGLE_STRIP,0,4),this.canvas}toBlob(n,t){return new Promise((c,e)=>{this.canvas.toBlob(r=>r?c(r):e(new Error("导出失败")),n,t)})}dispose(){this.gl.isContextLost()||this.gl.getExtension("WEBGL_lose_context")?.loseContext()}}export{D as L,C as P,F as a,I as b,X as c,W as f,B as r};
