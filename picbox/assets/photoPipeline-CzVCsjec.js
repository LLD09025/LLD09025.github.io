import{b as U}from"./segment-It3YdLtQ.js";const p=r=>({subject:0,bg:0,rim:0,curve:.35,sat:1,warm:0,vignette:0,lift:0,roll:0,grain:0,strength:1,...r}),L=[p({id:"none",name:"不改",hint:"只用数据推算的结果",group:"clean",strength:0,curve:0}),p({id:"pop",name:"主体提亮",hint:"背景压暗、人物提亮，人一下从画面里跳出来",group:"portrait",subject:.5,bg:.8,rim:.18,curve:.42,sat:1.05,vignette:.18,lift:-.05,strength:.95}),p({id:"pop-hard",name:"背景压黑",hint:"背景几乎压到黑，只留人物，海报感",group:"portrait",subject:.55,bg:1,rim:.22,curve:.55,sat:1.08,warm:.06,vignette:.3,lift:-.1,roll:.2,grain:.03,strength:1}),p({id:"studio",name:"棚拍人像",hint:"干净的亮人物 + 柔和背景，像补了反光板",group:"portrait",subject:.45,bg:.3,rim:.2,curve:.28,sat:.98,warm:.04,lift:.08,roll:.25,strength:.9}),p({id:"rim",name:"轮廓光",hint:"人物边缘一圈亮，背景压沉，电影海报常用",group:"portrait",subject:.3,bg:.86,rim:.5,curve:.45,sat:1.02,warm:-.04,vignette:.22,lift:-.06,grain:.02,strength:1}),p({id:"backlight",name:"逆光救回",hint:"背景高光滚降、人物脸提亮，欠曝的人像能救",group:"portrait",subject:.7,bg:.12,rim:.15,curve:.2,sat:1.02,warm:.05,lift:.12,roll:.45,strength:1}),p({id:"cine",name:"电影感",hint:"低饱和、压黑位、高光滚降，稳",group:"cinema",curve:.55,sat:.92,warm:-.03,vignette:.24,lift:-.06,roll:.35,grain:.035,strength:1}),p({id:"teal",name:"青橙",hint:"阴影走青、高光走橙，好莱坞那味",group:"cinema",curve:.5,sat:1.06,warm:.08,vignette:.28,lift:-.04,roll:.3,grain:.03,strength:1}),p({id:"noir",name:"黑白电影",hint:"彻底去色 + 强对比 + 明显的颗粒",group:"cinema",curve:.75,sat:0,vignette:.34,lift:-.12,grain:.07,strength:1}),p({id:"noir-subject",name:"黑白 + 人物",hint:"黑白底子，只把人物提出来提亮",group:"cinema",subject:.4,bg:.5,rim:.3,curve:.6,sat:0,vignette:.26,lift:-.08,grain:.05,strength:1}),p({id:"clean",name:"干净通透",hint:"提亮中间调、去掉灰雾，适合日常",group:"clean",curve:.3,sat:1.04,lift:.1,roll:.2,strength:.9}),p({id:"fresh",name:"日系清透",hint:"偏亮、低反差、微冷，空气感",group:"clean",curve:.18,sat:.96,warm:-.06,lift:.14,roll:.18,strength:.9}),p({id:"film",name:"胶片",hint:"褪色、绿阴影、颗粒",group:"clean",curve:.35,sat:.88,warm:.06,lift:.12,vignette:.14,grain:.06,roll:.22,strength:1}),p({id:"cyber",name:"赛博霓虹",hint:"品红配青，夜街和招牌最合适",group:"mood",curve:.5,sat:1.25,warm:-.03,vignette:.28,lift:.05,roll:.25,grain:.03,strength:1}),p({id:"gold",name:"黑金夜景",hint:"暗部压死、高光出金，城市夜景",group:"mood",curve:.65,sat:1.06,warm:.1,vignette:.32,lift:-.14,roll:.3,grain:.04,strength:1}),p({id:"vintage",name:"复古暖调",hint:"发黄、褪色，像老照片",group:"mood",curve:.32,sat:.82,warm:.16,lift:.16,vignette:.2,grain:.07,strength:1}),p({id:"moody",name:"情绪暗调",hint:"整体压暗、留一点暖，适合夜色和人像",group:"mood",subject:.3,bg:.35,curve:.5,sat:.92,warm:.05,vignette:.3,lift:-.08,roll:.25,grain:.04,strength:1})];function W(r){return L.find(i=>i.id===r)??L[0]}function S(r,i,t){if(!r||r.length!==i*t)return null;const u=new Float32Array(i*t),e=3,n=new Float32Array(i*t);for(let a=0;a<t;a++){let c=0;const o=a*i;for(let s=-e;s<=e;s++)c+=r[o+Math.min(i-1,Math.max(0,s))]/255;for(let s=0;s<i;s++){n[o+s]=c/(2*e+1);const m=Math.max(0,Math.min(i-1,s-e)),h=Math.max(0,Math.min(i-1,s+e+1));c+=(r[o+h]-r[o+m])/255}}for(let a=0;a<i;a++){let c=0;for(let o=-e;o<=e;o++)c+=n[Math.min(t-1,Math.max(0,o))*i+a]/(2*e+1);for(let o=0;o<t;o++){u[o*i+a]=c;const s=Math.max(0,o-e),m=Math.min(t-1,o+e+1);c+=n[m*i+a]/(2*e+1)-n[s*i+a]/(2*e+1)}}return u}function y(r,i){return i<=0?r:r+Math.sin((r-.5)*Math.PI)*(r-.5)*i*.9}function b(r,i,t){const u=Math.max(0,Math.min(1,(t-r)/(i-r)));return u*u*(3-2*u)}function I(r,i,t,u,e){if(e.strength<=0)return;const n=S(u,i,t),a=i/2,c=t/2,o=Math.hypot(a,c),s=Math.max(0,Math.min(1,e.strength));for(let m=0;m<t;m++)for(let h=0;h<i;h++){const f=(m*i+h)*4;if(r[f+3]===0)continue;let l=r[f]/255,x=r[f+1]/255,v=r[f+2]/255;const M=n?Math.min(1,n[m*i+h]):0,R=1-M;if(e.subject>0&&M>0){const g=1+e.subject*M*.32*(1-b(.45,.95,.299*l+.587*x+.114*v));l*=g,x*=g,v*=g}if(e.bg>0&&n){const g=1-e.bg*b(0,.75,R)*.88;l*=g,x*=g,v*=g;const d=.299*l+.587*x+.114*v,w=e.bg*R*.35;l+=(d-l)*w,x+=(d-x)*w,v+=(d-v)*w}const T=.299*l+.587*x+.114*v;if(e.lift!==0){const g=e.lift*(1-b(0,.6,T));l+=g,x+=g,v+=g}if(e.roll>0){const g=1-e.roll*b(.55,1,T)*.45;l*=g,x*=g,v*=g}if(e.curve>0&&(l=y(l,e.curve),x=y(x,e.curve),v=y(v,e.curve)),e.warm!==0&&(l+=e.warm*.07,v-=e.warm*.07),e.sat!==1){const g=.299*l+.587*x+.114*v;l=g+(l-g)*e.sat,x=g+(x-g)*e.sat,v=g+(v-g)*e.sat}if(e.rim>0&&n){const g=Math.max(0,Math.min(1,b(.3,.5,M)*(1-b(.5,.8,M))));if(g>0){const d=e.rim*g*.22;l+=d,x+=d,v+=d}}if(e.vignette>0){const g=Math.hypot(h-a,m-c)/o,d=1-e.vignette*b(.45,1,g);l*=d,x*=d,v*=d}if(e.grain>0){const d=(((h*73856093^m*19349663)&1023)/1023-.5)*e.grain*.16;l+=d,x+=d,v+=d}r[f]=r[f]+(l*255-r[f])*s,r[f+1]=r[f+1]+(x*255-r[f+1])*s,r[f+2]=r[f+2]+(v*255-r[f+2])*s}}const E=r=>Math.max(0,Math.min(1,r));function D(r){const t=Math.max(1,Math.round(r.height/r.width*160)),u=document.createElement("canvas");u.width=160,u.height=t;const e=u.getContext("2d",{willReadFrequently:!0});if(!e)return 0;e.drawImage(r.bitmap,0,0,160,t);const n=e.getImageData(0,0,160,t).data,a=new Float32Array(160*t);for(let s=0,m=0;s<n.length;s+=4,m++)a[m]=(.299*n[s]+.587*n[s+1]+.114*n[s+2])/255;let c=0,o=0;for(let s=1;s<t-1;s++)for(let m=1;m<159;m++){const h=s*160+m,f=-a[h-160-1]-2*a[h-1]-a[h+160-1]+a[h-160+1]+2*a[h+1]+a[h+160+1],l=-a[h-160-1]-2*a[h-160]-a[h-160+1]+a[h+160-1]+2*a[h+160]+a[h+160+1],x=Math.hypot(f,l);if(x<.12)continue;const v=Math.atan2(f,Math.abs(l)+1e-6)*180/Math.PI;Math.abs(v)>25||(c+=v*x,o+=x)}return o<1?0:Math.max(-20,Math.min(20,c/o))}function A(r,i){const t=[.3333333333333333,.6666666666666666],u=[1/3];let e=0;for(const n of t)for(const a of u){const c=Math.hypot((r-n)*1.2,i-a);e=Math.max(e,1-E(c/.28))}return e}async function B(r){let i=[];try{i=await U(r)}catch{i=[]}const t=D(r),u=r.width,e=r.height,n=i[0]??null,a=n?(n.x+n.w/2)/u:.5,c=n?(n.y+n.h/2)/e:.5,o=n?n.h/e:0,s=n?n.y/e:0,m=n?A(a,c*1.05):.5,h=[];let f=100;n?(s<.04?(h.push({level:"bad",text:`头顶几乎贴边（${(s*100).toFixed(0)}%），容易显压抑`}),f-=18):s>.3?(h.push({level:"warn",text:`头顶空了 ${(s*100).toFixed(0)}%，剪一刀会更紧`}),f-=10):h.push({level:"ok",text:`头顶留白 ${(s*100).toFixed(0)}%，舒服`}),o>.72?(h.push({level:"warn",text:"脸太满，肩膀容易出画"}),f-=8):o<.1&&(h.push({level:"warn",text:`脸只占 ${(o*100).toFixed(0)}%，人太小`}),f-=12),m>.6?h.push({level:"ok",text:"脸基本落在三分位，构图稳"}):a>.44&&a<.56?(h.push({level:"warn",text:"人在正中间，稍微偏一点会更有故事感"}),f-=6):(h.push({level:"warn",text:"主体位置略偏，可以往三分线挪"}),f-=8),f+=m*20):(h.push({level:"bad",text:"没找到人脸：构图只能按整体画面判断"}),f-=30),Math.abs(t)>1.6?(h.push({level:Math.abs(t)>5?"bad":"warn",text:`画面斜了约 ${t.toFixed(1)}°，校正一下更专业`}),f-=Math.min(20,Math.abs(t)*2.5)):h.push({level:"ok",text:"水平基本正"});let l=null;if(n&&(s<.06||s>.24||m<.5)){const v=E(o*1.55),M=E(s+o/2-v/2-(.1-s)*.5),R=4/5;let T=v*R*(e/u);T=E(T);let g=E(a-T/2);const d=E(M);l={x:g,y:d,w:T,h:v},(l.w<.25||l.h<.25)&&(l=null)}return{faceCount:i.length,faceCx:a,faceCy:c,faceRatio:o,headroom:s,thirds:m,tilt:t,crop:l,tips:h,score:Math.max(0,Math.min(100,Math.round(f)))}}function C(r,i){const t=Math.round(i.x*r.width),u=Math.round(i.y*r.height),e=Math.max(16,Math.round(i.w*r.width)),n=Math.max(16,Math.round(i.h*r.height)),a=document.createElement("canvas");a.width=e,a.height=n;const c=a.getContext("2d");return c&&(c.imageSmoothingQuality="high",c.drawImage(r.bitmap,t,u,e,n,0,0,e,n)),a}function G(r,i){const t=i*Math.PI/180,u=Math.abs(Math.sin(t)),e=Math.abs(Math.cos(t)),n=Math.round(r.width*e+r.height*u),a=Math.round(r.width*u+r.height*e),c=document.createElement("canvas");c.width=n,c.height=a;const o=c.getContext("2d");return o&&(o.translate(n/2,a/2),o.rotate(t),o.drawImage(r.bitmap,-r.width/2,-r.height/2)),c}const _=`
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
}`;class F{constructor(i){this.uni={},this.hasMask=!1,this.lastMask=null,this.canvas=i??document.createElement("canvas");const t=this.canvas.getContext("webgl",{alpha:!1,antialias:!1,preserveDrawingBuffer:!0});if(!t)throw new Error("浏览器没开 WebGL，调色只能用降级模式");this.gl=t;const u=(s,m)=>{const h=t.createShader(s);if(t.shaderSource(h,m),t.compileShader(h),!t.getShaderParameter(h,t.COMPILE_STATUS))throw new Error("着色器编译失败："+(t.getShaderInfoLog(h)||""));return h},e=t.createProgram();if(t.attachShader(e,u(t.VERTEX_SHADER,_)),t.attachShader(e,u(t.FRAGMENT_SHADER,k)),t.linkProgram(e),!t.getProgramParameter(e,t.LINK_STATUS))throw new Error("着色器链接失败："+(t.getProgramInfoLog(e)||""));this.program=e,t.useProgram(e);const n=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,n),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),t.STATIC_DRAW);const a=t.getAttribLocation(e,"aPos");t.enableVertexAttribArray(a),t.vertexAttribPointer(a,2,t.FLOAT,!1,0,0);const c=s=>{const m=t.createTexture();return t.activeTexture(t.TEXTURE0+s),t.bindTexture(t.TEXTURE_2D,m),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),m};this.tex=c(0),this.lutTex=c(1),this.maskTex=c(2);for(const s of["uTex","uLut","uMask","uHasMask","uSatLut","uStrength","uSubject","uBg","uRim","uCurve","uWarm","uSat","uVig","uLift","uRoll","uGrain"])this.uni[s]=t.getUniformLocation(e,s);t.uniform1i(this.uni.uTex,0),t.uniform1i(this.uni.uLut,1),t.uniform1i(this.uni.uMask,2);const o=new Uint8Array(256*4);for(let s=0;s<256;s++)o[s*4]=s,o[s*4+1]=s,o[s*4+2]=s,o[s*4+3]=255;this.setLutRaw(o)}isLost(){return this.gl.isContextLost()}setLutRaw(i){const t=this.gl;t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,this.lutTex),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,256,1,0,t.RGBA,t.UNSIGNED_BYTE,i)}setLut(i){const t=new Uint8Array(1024);for(let u=0;u<256;u++)t[u*4]=i.r[u],t[u*4+1]=i.g[u],t[u*4+2]=i.b[u],t[u*4+3]=255;this.setLutRaw(t)}setMask(i,t,u){const e=this.gl;if(!i||i.length!==t*u){this.hasMask=!1,this.lastMask=null;return}if(this.lastMask===i&&this.hasMask)return;this.lastMask=i;const n=new Uint8Array(t*u*4);for(let a=0;a<t*u;a++)n[a*4+3]=i[a],n[a*4]=255,n[a*4+1]=255,n[a*4+2]=255;e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,this.maskTex),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,t,u,0,e.RGBA,e.UNSIGNED_BYTE,n),this.hasMask=!0}render(i,t,u,e,n){const a=this.gl;if(a.isContextLost())throw new Error("WebGL 上下文丢了");(this.canvas.width!==t||this.canvas.height!==u)&&(this.canvas.width=t,this.canvas.height=u),a.viewport(0,0,t,u),a.useProgram(this.program),a.activeTexture(a.TEXTURE0),a.bindTexture(a.TEXTURE_2D,this.tex),a.texImage2D(a.TEXTURE_2D,0,a.RGBA,a.RGBA,a.UNSIGNED_BYTE,i),this.setLut(e);const c=this.uni,o=n.strength>0;return a.uniform1f(c.uHasMask,this.hasMask&&o?1:0),a.uniform1f(c.uSatLut,e.saturation),a.uniform1f(c.uStrength,o?n.strength:1),a.uniform1f(c.uSubject,o?n.subject:0),a.uniform1f(c.uBg,o?n.bg:0),a.uniform1f(c.uRim,o?n.rim:0),a.uniform1f(c.uCurve,o?n.curve:0),a.uniform1f(c.uWarm,o?n.warm:0),a.uniform1f(c.uSat,o?n.sat:1),a.uniform1f(c.uVig,o?n.vignette:0),a.uniform1f(c.uLift,o?n.lift:0),a.uniform1f(c.uRoll,o?n.roll:0),a.uniform1f(c.uGrain,o?n.grain:0),a.drawArrays(a.TRIANGLE_STRIP,0,4),this.canvas}toBlob(i,t){return new Promise((u,e)=>{this.canvas.toBlob(n=>n?u(n):e(new Error("导出失败")),i,t)})}dispose(){this.gl.isContextLost()||this.gl.getExtension("WEBGL_lose_context")?.loseContext()}}export{L,F as P,I as a,B as b,C as c,W as f,G as r};
