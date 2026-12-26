/* Cinematic entrance engine. The artwork is used as a landscape texture; the
   environmental motion, light, particles and camera are rendered in real time. */
(function () {
  "use strict";
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = (a, b, x) => {
    let q = clamp((x - a) / (b - a));
    return q * q * (3 - 2 * q);
  };
  const mix = (a, b, t) => a + (b - a) * t;
  const TAU = Math.PI * 2;
  const THEMES = {
    book: { duration: 8000, art: "book-worlds.webp", color: [1, 0.72, 0.34] },
    end: { duration: 7300, art: "rain-world.webp", color: [0.53, 0.76, 1] },
    beginning: {
      duration: 8000,
      art: "creation-world.webp",
      color: [0.62, 0.65, 1],
    },
    wheels: {
      duration: 7300,
      art: "wheels-world.webp",
      color: [1, 0.77, 0.38],
    },
    beyond: {
      duration: 8000,
      art: "beyond-world.webp",
      color: [1, 0.63, 0.26],
    },
  };
  const ids = { book: 0, end: 1, beginning: 2, wheels: 3, beyond: 4 };
  let active = null,
    enabled = false,
    audio = null;
  try {
    enabled = localStorage.getItem("alawarSound") === "on";
  } catch (e) {}
  const imgCache = {};
  function image(name) {
    if (imgCache[name]) return imgCache[name];
    const i = new Image();
    i.src = "/assets/" + name;
    imgCache[name] = i;
    return i;
  }
  Object.values(THEMES).forEach((t) => image(t.art));
  image("antique-cover.webp");
  image("antique-page.webp");
  function soundUpdate() {
    const ar = document.documentElement.lang === "ar";
    document.querySelectorAll('[data-action="sound"]').forEach((b) => {
      b.setAttribute("aria-pressed", String(enabled));
      b.setAttribute(
        "aria-label",
        enabled
          ? ar
            ? "إيقاف الصوت"
            : "Mute sound"
          : ar
            ? "تشغيل الصوت"
            : "Enable sound",
      );
      b.innerHTML =
        (enabled
          ? '<span aria-hidden="true">♪</span> '
          : '<span aria-hidden="true">♩</span> ') +
        '<span class="sound-label">' +
        (ar
          ? enabled
            ? "الصوت مفعّل"
            : "تشغيل الصوت"
          : enabled
            ? "Sound on"
            : "Enable sound") +
        "</span>";
      b.title = b.getAttribute("aria-label");
    });
  }
  function stopAudio() {
    if (audio) {
      audio.pause();
      audio.src = "";
      audio = null;
    }
  }
  function playAudio(theme, offset = 0) {
    stopAudio();
    if (!enabled || offset >= 7.8) return;
    audio = new Audio("/assets/sound/" + theme + ".mp3");
    audio.volume = 0.62;
    audio.preload = "auto";
    if (offset > 0) {
      const a = audio;
      a.addEventListener(
        "loadedmetadata",
        () => {
          if (audio === a)
            try {
              a.currentTime = Math.min(offset, 7.7);
            } catch (e) {}
        },
        { once: true },
      );
    }
    audio.play().catch(() => {});
  }
  function toggle() {
    enabled = !enabled;
    try {
      localStorage.setItem("alawarSound", enabled ? "on" : "off");
    } catch (e) {}
    if (enabled && active)
      playAudio(active.theme, (performance.now() - active.start) / 1000);
    else if (!enabled) stopAudio();
    soundUpdate();
  }
  const vertex =
    "attribute vec2 p;varying vec2 v;void main(){v=(p+1.0)*0.5;gl_Position=vec4(p,0.,1.);}";
  const fragment = `
precision mediump float;
varying vec2 v;
uniform vec2 resolution;
uniform vec2 imageSize;
uniform sampler2D scene;
uniform float time;
uniform float progress;
uniform int theme;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 x){float v=0.,a=.5;mat2 m=mat2(.83,-.55,.55,.83);for(int i=0;i<5;i++){v+=a*noise(x);x=m*x*2.04+17.2;a*=.48;}return v;}
vec3 sampleScene(vec2 u){return texture2D(scene,clamp(u,vec2(.002),vec2(.998))).rgb;}
vec2 cover(vec2 uv){float a=resolution.x/resolution.y;float b=imageSize.x/imageSize.y;vec2 s=vec2(min(1.,a/b),min(1.,b/a));return (uv-.5)*s+.5;}
float lens(vec2 p,vec2 center,float sharp){return exp(-length((p-center)*vec2(resolution.x/resolution.y,1.))*sharp);}
vec3 starfield(vec2 uv,float ts){
 vec2 p=uv-.5; p.x*=resolution.x/resolution.y;
 vec3 col=vec3(.006,.012,.032)+vec3(.055,.035,.09)*fbm(p*3.+ts*.015);
 col+=vec3(.025,.04,.09)*pow(fbm(p*8.+vec2(.25,.5)),2.);
 for(int j=0;j<3;j++){float layer=float(j);vec2 st=p*(40.+layer*45.)+vec2(ts*(.35+layer*.45),layer*19.);vec2 f=fract(st)-.5;float r=hash(floor(st));float g=exp(-length(f)*(18.+layer*10.))*step(.91,r);col+=vec3(.8,.75,.6)*g*(.65+.35*sin(ts*2.+r*8.));}
 return col;
}
void main(){
 vec2 uv=v;float aspect=resolution.x/resolution.y;float p=progress,t=time;vec2 q=cover(uv);vec2 center=vec2(.5,.48);
 vec3 c=vec3(0.);float bloom=0.;
 if(theme==0){
   // Dark star chamber, then the generated environment slowly emerges.
   vec3 sky=starfield(uv,t);
   float fold=smoothstep(.50,.89,p);
   vec2 zq=(q-.5)*mix(1.03,.93,fold)+.5;
   c=mix(sky,sampleScene(zq),fold);
   float aura=lens(uv,vec2(.5,.42),3.7);
   c+=vec3(1.,.61,.17)*aura*.14*smoothstep(.17,.60,p);
   float flash=exp(-pow((p-.70)/.105,2.));
   c+=vec3(1.,.74,.27)*aura*flash*.47;
   float light=fbm(vec2(uv.x*6.,uv.y*2.-t*.07));
   c+=vec3(.27,.15,.05)*light*aura*fold;
 }else if(theme==1){
   // Forward travel through rain: moving mist, wet asphalt and restrained lightning.
   float advance=smoothstep(.03,.98,p);
   vec2 zq=(q-center)/(1.+advance*.27)+center;
   zq.x+=sin(t*.55)*.003;
   vec3 raw=sampleScene(zq);
   float humidity=fbm(vec2(zq.x*3.-t*.055,zq.y*5.+t*.045));
   float fog=smoothstep(.37,.73,humidity)*(.35+.65*exp(-abs(zq.y-.55)*8.));
   c=raw+vec3(.10,.18,.22)*fog*.46;
   float strike=exp(-pow((p-.34)/.032,2.))*.13;
   c+=vec3(.53,.75,1.)*strike*(.25+.75*uv.y);
   float road=1.-smoothstep(.25,.55,uv.y);
   float shimmer=pow(max(0.,sin(zq.x*85.+t*5.+noise(zq*70.)*7.)),10.);
   c+=vec3(.18,.27,.33)*shimmer*road*.045;
   c+=vec3(.39,.60,.85)*lens(uv,vec2(.5,.55),6.)*smoothstep(.40,.83,p)*.18;
 }else if(theme==2){
   // The first spark; expansion into a multi-layer cosmic landscape.
   float expand=smoothstep(.14,.80,p);
   vec2 cp=uv-.5; cp.x*=aspect;
   float r=length(cp);
   float radial=atan(cp.y,cp.x);
   vec2 zq=(q-.5)/(1.+expand*.18)+.5;
   vec3 neb=sampleScene(zq);
   vec3 sky=starfield(uv,t);
   float reveal=smoothstep(.08,.72,p);
   float mist=fbm(vec2(radial*3.+t*.02,r*6.-t*.14));
   c=mix(sky,neb,reveal);
   c+=vec3(.18,.10,.36)*mist*expand*.30;
   float ring=exp(-abs(r-(expand*.9+.015))*32.)*sin(clamp(expand,0.,1.)*3.14159);
   c+=vec3(.50,.60,1.)*ring*.6;
   float spark=lens(uv,vec2(.5,.51),mix(24.,6.,expand))*smoothstep(.02,.36,p);
   c+=vec3(1.,.72,.43)*spark*(.65+.20*sin(t*4.));
   float ray=pow(max(0.,sin(radial*12.+mist*3.)),14.)*exp(-r*2.9)*expand;
   c+=vec3(.62,.55,1.)*ray*.13;
 }else if(theme==3){
   // Slow warm camera movement into the rural village.
   vec2 zq=(q-vec2(.49,.53))/(1.+.17*smoothstep(0.,1.,p))+vec2(.49,.53);
   zq.x+=.012*sin(p*2.);
   c=sampleScene(zq);
   float sunlight=exp(-length((uv-vec2(.40,.63))*vec2(aspect,1.))*3.6);
   float haze=fbm(vec2(uv.x*4.-t*.06,uv.y*6.+t*.02));
   c+=vec3(.22,.13,.04)*haze*.2+vec3(1.,.71,.31)*sunlight*.13;
   c=mix(c,c*vec3(1.08,1.02,.90),.20);
 }else{
   // Continuous two-realm scene. Opening is a perspective travel and a
   // luminous depth portal, not two cropped panels sliding across the screen.
   float travel=smoothstep(.12,.94,p);
   float opening=smoothstep(.36,.88,p);
   float gate=opening*.20;
   vec2 zq=(q-vec2(.5,.47))/(1.+travel*.44)+vec2(.5,.47);
   float x=q.x-.5;
   // Perspective separation gradually expands the centre passage.
   float spread=sign(x)*gate*exp(-abs(x)*4.5);
   zq.x-=spread;
   // Warm turbulent refraction, localized to the lower fire side.
   float left=1.-smoothstep(.44,.53,zq.x);
   float heat=fbm(vec2(zq.x*14.+t*.12,zq.y*10.-t*.6));
   zq.x+=(heat-.5)*.013*left*(1.-smoothstep(.62,.95,zq.y));
   vec3 raw=sampleScene(zq);
   // Moving waterfall reflection and mist, masked by bright pale water.
   float right=smoothstep(.54,.66,zq.x);
   float lum=dot(raw,vec3(.299,.587,.114));
   float pale=1.-smoothstep(.10,.32,max(max(raw.r,raw.g),raw.b)-min(min(raw.r,raw.g),raw.b));
   float water=right*smoothstep(.24,.62,lum)*pale*smoothstep(.12,.27,zq.y)*(1.-smoothstep(.68,.89,zq.y));
   float flow=noise(vec2(zq.x*95.,zq.y*7.+t*2.1));
   vec3 waterWarp=sampleScene(zq+vec2(sin(t*2.+zq.y*45.)*.002,-(.008+flow*.007)*sin(t*3.+zq.x*15.)));
   c=mix(raw,waterWarp,water*.67);
   c+=vec3(.32,.54,.67)*water*(.035+.08*flow);
   // Turbulent, independently animated volumetric flame fields. Layered roots
   // sit on the volcanic ground and rise into smoke.
   vec2 f=vec2(q.x*3.3,q.y);
   float flames=0.,core=0.;
   for(int k=0;k<5;k++){
     float fk=float(k);
     float root=.06+fk*.082;
     float height=.12+.17*hash(vec2(fk,2.5))+.095*sin(t*.65+fk*2.3);
     float rise=(q.y-.015)/max(.08,height);
     float turb=fbm(vec2((q.x-root)*23.,q.y*10.-t*1.65+fk*3.4));
     float bend=(turb-.5)*(.075+.11*clamp(rise,0.,1.));
     float body=1.-abs(q.x-root-bend)*mix(14.,39.,clamp(rise,0.,1.))-rise*.79;
     float flicker=fbm(vec2(q.x*40.+fk,q.y*12.-t*2.2));
     float flame=smoothstep(-.06,.22,body+(flicker-.53)*.88)*(1.-smoothstep(.10,1.35,rise))*smoothstep(-.025,.04,q.y);
     flames=max(flames,flame);
     core=max(core,smoothstep(.33,.83,body+(flicker-.5)*.62)*(1.-smoothstep(.28,.88,rise)));
   }
   flames*=left*(1.-opening*.55);
   core*=left*(1.-opening*.45);
   vec3 orange=vec3(1.,.16,.008);
   vec3 flameColor=mix(orange,vec3(1.5,.86,.16),core);
   c=mix(c,flameColor,flames*.79)+vec3(.85,.22,.025)*flames*.20;
   float smoke=fbm(vec2(q.x*6.-t*.06,q.y*3.-t*.17));
   float smokeMask=left*smoothstep(.38,.72,smoke)*smoothstep(.16,.47,q.y)*(1.-smoothstep(.72,1.,q.y));
   c=mix(c,vec3(.13,.065,.05),smokeMask*.24);
   // Light shafts and animated heavenly mist on the green side.
   vec2 ds=uv-vec2(.81,.88);float ang=atan(ds.y,ds.x);
   float rays=pow(max(0.,sin(ang*15.+.27*sin(t*.22))),9.)*exp(-length(ds)*2.);
   c+=vec3(1.,.83,.52)*rays*right*.15;
   float vapor=fbm(vec2(q.x*5.-t*.11,q.y*11.+t*.055));
   float mist=smoothstep(.43,.76,vapor)*right*exp(-abs(q.y-.21)*5.);
   c=mix(c,vec3(.81,.89,.86),mist*.15);
   // The stone passage opens with a soft, wide column of bright light rather
   // than a visible seam. Depth, bloom and camera travel carry the reveal.
   float column=exp(-pow((uv.x-.5)/(mix(.018,.185,opening)),2.));
   float doorway=column*exp(-abs(uv.y-.48)*1.4)*opening;
   vec3 gateColor=mix(vec3(.92,.58,.18),vec3(1.25,1.1,.84),smoothstep(.4,.91,opening));
   c=mix(c,gateColor,doorway*.74);
   c+=gateColor*column*opening*.14;
 }
 // Filmic exposure, gentle optical vignette and rich shadows.
 float vignette=1.-.29*pow(length((uv-.5)*vec2(1.18,1.)),1.2);
 c*=vignette;
 float grain=(hash(uv*resolution+floor(t*24.))-.5)*.018;
 c+=grain;
 gl_FragColor=vec4(clamp(c,0.,1.),1.);
}`;
  function shader(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const err = gl.getShaderInfoLog(s);
      gl.deleteShader(s);
      throw Error(err);
    }
    return s;
  }
  function program(gl, v, f) {
    const p = gl.createProgram(),
      vs = shader(gl, gl.VERTEX_SHADER, v),
      fs = shader(gl, gl.FRAGMENT_SHADER, f);
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(p));
    return p;
  }
  function texture(gl, img, color = [24, 20, 37, 255]) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array(color),
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const upload = () => {
      if (!img.complete || !img.naturalWidth) return;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    };
    if (img.complete) upload();
    else img.addEventListener("load", upload, { once: true });
    return t;
  }
  function fit(canvas, scale = 1) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const d = Math.min(window.devicePixelRatio || 1, 1.5) * scale;
    const max = Math.min(1, 1600 / (w * d));
    const W = Math.max(1, Math.round(w * d * max)),
      H = Math.max(1, Math.round(h * d * max));
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    return [W, H];
  }
  function scenery(canvas, theme) {
    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      powerPreference: "high-performance",
    });
    if (!gl) return null;
    const pr = program(gl, vertex, fragment);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const loc = gl.getAttribLocation(pr, "p");
    const u = {};
    ["resolution", "imageSize", "scene", "time", "progress", "theme"].forEach(
      (n) => (u[n] = gl.getUniformLocation(pr, n)),
    );
    const img = image(THEMES[theme].art);
    const tex = texture(gl, img);
    return {
      draw(t, p) {
        const [w, h] = fit(canvas, 0.78);
        gl.viewport(0, 0, w, h);
        gl.useProgram(pr);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1i(u.scene, 0);
        gl.uniform2f(u.resolution, w, h);
        gl.uniform2f(
          u.imageSize,
          img.naturalWidth || 1672,
          img.naturalHeight || 941,
        );
        gl.uniform1f(u.time, t);
        gl.uniform1f(u.progress, p);
        gl.uniform1i(u.theme, ids[theme]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      },
      destroy() {
        gl.deleteTexture(tex);
        gl.deleteBuffer(buf);
        gl.deleteProgram(pr);
      },
    };
  }
  const bookVertex = `
attribute vec3 position;attribute vec2 texCoord;attribute float shade;
varying vec2 vTex;varying float vShade;
uniform float aspect;uniform float angleY;uniform float angleX;uniform float shift;uniform float scale;uniform float camera;uniform float lift;
void main(){vec3 p=position;p.x+=shift;
float y=angleY,x=angleX; p=vec3(p.x*cos(y)+p.z*sin(y),p.y,-p.x*sin(y)+p.z*cos(y));p=vec3(p.x,p.y*cos(x)-p.z*sin(x),p.y*sin(x)+p.z*cos(x));p.y+=lift;
float depth=camera-p.z;gl_Position=vec4(p.x*scale/aspect,p.y*scale,1.025*depth-.25,depth);vTex=texCoord;vShade=shade;}`;
  const bookFragment = `
precision mediump float;varying vec2 vTex;varying float vShade;uniform sampler2D tex;uniform vec3 tint;uniform float opacity;uniform float illuminate;
void main(){vec3 col=texture2D(tex,vTex).rgb*tint;float glint=pow(clamp(1.-abs(vTex.x-.04)*1.5,0.,1.),4.);col*=vShade;col+=vec3(.20,.11,.035)*illuminate*glint;gl_FragColor=vec4(min(col,vec3(1.)),opacity);}`;
  function tome(canvas) {
    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
    });
    if (!gl) return null;
    const pr = program(gl, bookVertex, bookFragment);
    const buffer = gl.createBuffer();
    const loc = {};
    ["position", "texCoord", "shade"].forEach(
      (n) => (loc[n] = gl.getAttribLocation(pr, n)),
    );
    const un = {};
    [
      "aspect",
      "angleY",
      "angleX",
      "shift",
      "scale",
      "camera",
      "lift",
      "tex",
      "tint",
      "opacity",
      "illuminate",
    ].forEach((n) => (un[n] = gl.getUniformLocation(pr, n)));
    const coverTex = texture(
        gl,
        image("antique-cover.webp"),
        [73, 36, 19, 255],
      ),
      pageTex = texture(gl, image("antique-page.webp"), [230, 209, 167, 255]);
    const edgeTex = texture(gl, new Image(), [255, 255, 255, 255]);
    function drawMesh(vertices, tex, tint, light) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(vertices),
        gl.DYNAMIC_DRAW,
      );
      gl.enableVertexAttribArray(loc.position);
      gl.vertexAttribPointer(loc.position, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(loc.texCoord);
      gl.vertexAttribPointer(loc.texCoord, 2, gl.FLOAT, false, 24, 12);
      gl.enableVertexAttribArray(loc.shade);
      gl.vertexAttribPointer(loc.shade, 1, gl.FLOAT, false, 24, 20);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform3fv(un.tint, tint);
      gl.uniform1f(un.illuminate, light);
      gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 6);
    }
    function panel(width, height, z, a, curve, tex, tint, light, flip = false) {
      const arr = [];
      const steps = curve ? 24 : 1;
      const pt = (u, v) => {
        const x = u * width,
          zp = curve * Math.sin(u * Math.PI);
        const px = x * Math.cos(a) - zp * Math.sin(a),
          pz = z + x * Math.sin(a) + zp * Math.cos(a);
        return [
          px,
          (v - 0.5) * height,
          pz,
          flip ? 1 - u : u,
          v,
          0.8 + 0.2 * Math.cos(a - 0.2) + 0.1 * Math.sin(u * Math.PI),
        ];
      };
      for (let j = 0; j < steps; j++) {
        let u = j / steps,
          v = (j + 1) / steps;
        arr.push(
          ...pt(u, 0),
          ...pt(v, 0),
          ...pt(v, 1),
          ...pt(u, 0),
          ...pt(v, 1),
          ...pt(u, 1),
        );
      }
      drawMesh(arr, tex, tint, light);
    }
    function quad(a, b, c, d, col, brightness = 1) {
      const arr = [
        ...a,
        0,
        0,
        brightness,
        ...b,
        1,
        0,
        brightness,
        ...c,
        1,
        1,
        brightness,
        ...a,
        0,
        0,
        brightness,
        ...c,
        1,
        1,
        brightness,
        ...d,
        0,
        1,
        brightness,
      ];
      drawMesh(arr, edgeTex, col, 0);
    }
    function board(w, h, z, a, front = true) {
      const thick = 0.045;
      const uv = (u, v, k) => [
        u * w * Math.cos(a) - k * Math.sin(a),
        (v - 0.5) * h,
        z + u * w * Math.sin(a) + k * Math.cos(a),
      ];
      panel(
        w,
        h,
        z + thick * 0.1,
        a,
        0,
        front ? coverTex : pageTex,
        front ? [1.04, 1.0, 0.97] : [0.6, 0.43, 0.25],
        0.3,
        !front,
      );
      panel(
        w,
        h,
        z - thick * 0.15,
        a,
        0,
        front ? pageTex : coverTex,
        front ? [0.65, 0.45, 0.26] : [0.9, 0.84, 0.73],
        0.1,
        front,
      );
      const col = [0.25, 0.12, 0.045];
      quad(
        uv(0, 0, -thick / 2),
        uv(1, 0, -thick / 2),
        uv(1, 0, thick / 2),
        uv(0, 0, thick / 2),
        col,
        1.0,
      );
      quad(
        uv(0, 1, -thick / 2),
        uv(1, 1, -thick / 2),
        uv(1, 1, thick / 2),
        uv(0, 1, thick / 2),
        col,
        1.32,
      );
      quad(
        uv(1, 0, -thick / 2),
        uv(1, 1, -thick / 2),
        uv(1, 1, thick / 2),
        uv(1, 0, thick / 2),
        [0.65, 0.43, 0.18],
        0.82,
      );
    }
    function stack(w, h, z0, z1, a, layers = 14) {
      let dz = (z1 - z0) / layers;
      for (let j = 0; j < layers; j++) {
        let z = z0 + j * dz;
        let off = 0.008 * Math.sin(j * 2.1);
        let px = w * Math.cos(a),
          pz = w * Math.sin(a);
        let col = j % 3 === 0 ? [0.56, 0.4, 0.18] : [0.88, 0.76, 0.48];
        quad(
          [0, -h / 2, z],
          [px, -h / 2, z + pz],
          [px, -h / 2, z + dz * 0.86 + pz],
          [0, -h / 2, z + dz * 0.86],
          col,
          0.9,
        );
        quad(
          [0, h / 2, z],
          [px, h / 2, z + pz],
          [px, h / 2, z + dz * 0.86 + pz],
          [0, h / 2, z + dz * 0.86],
          col,
          1.04,
        );
        quad(
          [px, -h / 2, z + pz],
          [px, h / 2, z + pz],
          [px, h / 2, z + dz * 0.86 + pz],
          [px, -h / 2, z + dz * 0.86 + pz],
          col,
          0.95,
        );
      }
      panel(
        w,
        h,
        z1 + 0.004,
        a,
        0.028,
        pageTex,
        [1, 0.95, 0.82],
        0.23,
        a > 1.5,
      );
    }
    return {
      draw(t, p) {
        const [w, h] = fit(canvas, 1);
        gl.viewport(0, 0, w, h);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const opacity = ease(0.015, 0.09, p) * (1 - ease(0.6, 0.79, p));
        if (opacity < 0.002) return;
        gl.enable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(pr);
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform1i(un.tex, 0);
        const open = ease(0.2, 0.55, p),
          cam = ease(0.02, 0.21, p),
          turn = ease(0.25, 0.62, p);
        gl.uniform1f(un.aspect, w / h);
        gl.uniform1f(
          un.angleY,
          mix(-0.53, 0.1, cam) + 0.12 * Math.sin(t * 0.58) * (1 - open),
        );
        gl.uniform1f(
          un.angleX,
          mix(-0.12, -0.46, open) + 0.04 * Math.sin(t * 0.61),
        );
        gl.uniform1f(un.shift, mix(-0.73, 0, open));
        gl.uniform1f(un.scale, 2.75 * Math.min(1, w / h / 0.88));
        gl.uniform1f(un.camera, mix(5.6, 4.9, cam) + 0.2 * open);
        gl.uniform1f(un.lift, 0.06 * Math.sin(t * 1.1) + 0.08 * open);
        gl.uniform1f(un.opacity, opacity);
        const a = open * Math.PI * 0.94;
        board(1.54, 2.13, -0.15, 0, false);
        // Spine, visible gold leaf page edges, and the two physical covers.
        quad(
          [-0.065, -1.065, -0.17],
          [0.022, -1.065, -0.17],
          [0.022, 1.065, -0.17],
          [-0.065, 1.065, -0.17],
          [0.26, 0.106, 0.04],
          1,
        );
        const spineZ = 0.17 * (1 - open);
        quad(
          [-0.065, -1.065, -0.17],
          [-0.065, 1.065, -0.17],
          [-0.065, 1.065, spineZ],
          [-0.065, -1.065, spineZ],
          [0.32, 0.15, 0.06],
          1.1,
        );
        stack(1.45, 2.025, -0.119, 0.105 * (1 - open) + 0.05 * open, 0, 14);
        if (open > 0.2)
          stack(1.45, 2.025, -0.1, -0.1 + open * 0.135, Math.PI * 0.94, 10);
        // Curved leaves turn individually; each has a proper 3D hinge.
        for (let k = 0; k < 7; k++) {
          const phase = ease(0.28 + k * 0.026, 0.48 + k * 0.026, p),
            ang = phase * Math.PI * 0.94;
          if (phase > 0 && phase < 1)
            panel(
              1.45,
              2.025,
              -0.04 + k * 0.006,
              ang,
              0.2 * Math.sin(phase * Math.PI),
              pageTex,
              [1, 0.94, 0.82],
              0.35,
              phase > 0.5,
            );
        }
        board(1.54, 2.13, 0.15 * (1 - open) - 0.16 * open, a, a < 1.5);
      },
      destroy() {
        gl.deleteBuffer(buffer);
        [coverTex, pageTex, edgeTex].forEach((i) => gl.deleteTexture(i));
        gl.deleteProgram(pr);
      },
    };
  }
  function effects(canvas, theme) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const rand = () => Math.random();
    const particles = Array.from(
      {
        length:
          theme === "end"
            ? 210
            : theme === "beyond"
              ? 125
              : theme === "beginning"
                ? 180
                : theme === "book"
                  ? 155
                  : 70,
      },
      () => ({
        x: rand(),
        y: rand(),
        r: rand(),
        v: 0.4 + rand() * 1.2,
        seed: rand() * TAU,
        depth: rand(),
      }),
    );
    function spark(x, y, r, alpha, color) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }
    function glow(x, y, r, col, opacity) {
      if (r <= 0) return;
      let g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col);
      g.addColorStop(1, "transparent");
      ctx.globalAlpha = opacity;
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    function wheel(x, y, r, angle, opacity) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(0.76, 1);
      ctx.rotate(angle);
      ctx.globalAlpha = opacity;
      ctx.shadowColor = "#352719";
      ctx.shadowBlur = 10;
      ctx.strokeStyle = "#1c1a14";
      ctx.lineWidth = r * 0.105;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#ccb88c";
      ctx.lineWidth = r * 0.025;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.94, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = "#c4baa1";
      ctx.lineWidth = Math.max(0.7, r * 0.007);
      for (let i = 0; i < 28; i++) {
        const a = (i * TAU) / 28,
          b = a + 0.18 * (i % 2 ? 1 : -1);
        ctx.beginPath();
        ctx.moveTo(Math.cos(b) * r * 0.09, Math.sin(b) * r * 0.09);
        ctx.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
        ctx.stroke();
      }
      ctx.fillStyle = "#625743";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.105, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#ddd4b9";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.045, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    return {
      draw(t, p) {
        const [W, H] = fit(canvas, 1);
        ctx.clearRect(0, 0, W, H);
        ctx.globalCompositeOperation = "source-over";
        if (theme === "end") {
          ctx.lineCap = "round";
          for (const s of particles) {
            const speed = 0.35 + s.v * 0.55,
              dy = (s.y + t * speed) % 1.15;
            const xx = ((s.x + t * 0.05 * s.v) % 1.1) - 0.05;
            const x = xx * W,
              y = (dy - 0.1) * H;
            const length = (8 + s.depth * 38) * Math.min(1.25, H / 700);
            ctx.globalAlpha = 0.09 + s.depth * 0.32;
            ctx.strokeStyle = s.depth > 0.76 ? "#e0f2ff" : "#98bed3";
            ctx.lineWidth = 0.5 + s.depth * 1.05;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x - length * 0.25, y + length);
            ctx.stroke();
          }
          const road = ease(0.16, 0.85, p);
          ctx.globalCompositeOperation = "screen";
          glow(W * 0.5, H * 0.53, H * 0.22, "rgba(126,180,238,.12)", road);
        } else if (theme === "wheels") {
          ctx.globalCompositeOperation = "screen";
          for (const s of particles) {
            const x = (((s.x + t * 0.018 * s.v) % 1.1) - 0.05) * W,
              y = (((s.y - t * 0.025 * s.v + 2) % 1.1) - 0.05) * H;
            const a =
              (0.18 + 0.24 * Math.sin(s.seed + t * 0.45)) *
              Math.max(0, 1 - (y / H) * 0.35);
            spark(x, y, 0.7 + s.r * 1.6, a, "#f5d18b");
          }
          ctx.globalCompositeOperation = "source-over";
          const roll = ease(0.2, 0.65, p);
          const f = ease(0.14, 0.28, p) * (1 - ease(0.57, 0.72, p));
          if (f > 0) {
            let r = Math.min(W, H) * 0.15;
            let x = mix(-r, W + r, roll),
              y = H * 0.81;
            ctx.globalAlpha = f * 0.22;
            ctx.fillStyle = "#18150d";
            ctx.beginPath();
            ctx.ellipse(x, y + r * 0.91, r * 0.78, r * 0.09, 0, 0, TAU);
            ctx.fill();
            wheel(x, y, r, roll * TAU * 3.2, f * 0.9);
          }
        } else if (theme === "beyond") {
          ctx.globalCompositeOperation = "screen";
          for (const s of particles) {
            let f = (s.y + t * (0.09 + s.v * 0.07)) % 1;
            let x =
              (s.x * 0.48 + Math.sin(s.seed + f * 4 + t * 0.46) * 0.033) * W;
            let y = H * (1 - f * 0.79);
            const a =
              Math.sin(f * Math.PI) *
              (0.3 + s.depth * 0.4) *
              (1 - ease(0.63, 0.96, p) * 0.5);
            const size = (0.55 + s.r * 2.0) * (1 + f * 0.2);
            spark(x, y, size, a, s.depth > 0.8 ? "#ffef9e" : "#ff7926");
            if (s.depth > 0.84) glow(x, y, size * 4, "rgba(255,85,11,.18)", a);
          }
          for (let j = 0; j < 24; j++) {
            let s = particles[j],
              x = (0.58 + s.x * 0.4) * W,
              y = (0.25 + ((s.y + t * 0.08) % 1) * 0.75) * H;
            spark(x, y, 0.65 + s.r * 0.8, 0.12 + 0.15 * s.depth, "#c7eee2");
          }
          glow(
            W * 0.5,
            H * 0.49,
            H * 0.54,
            "rgba(255,210,115,.36)",
            ease(0.52, 0.91, p) * 0.85,
          );
        } else if (theme === "beginning") {
          ctx.globalCompositeOperation = "screen";
          let k = ease(0.08, 0.88, p);
          for (const s of particles) {
            const a = s.seed;
            const d = (s.y + t * 0.035 * s.v) % 1;
            const rr = (0.015 + d * 0.68) * Math.min(W, H) * (0.15 + k * 1.65);
            const x = W * 0.5 + Math.cos(a) * rr * 1.34,
              y = H * 0.5 + Math.sin(a) * rr;
            const op =
              (0.25 + s.depth * 0.5) *
              ease(0.03, 0.3, p) *
              (1 - ease(0.85, 1, p) * 0.35);
            const r = (0.5 + s.r * 1.6) * (1 + d * 0.6);
            spark(x, y, r, op, s.depth > 0.68 ? "#fcdd9c" : "#b7c8ff");
            if (s.depth > 0.87) glow(x, y, r * 4, "rgba(155,180,255,.18)", op);
          }
          glow(
            W * 0.5,
            H * 0.5,
            H * 0.35,
            "rgba(255,235,181,.40)",
            ease(0.08, 0.43, p) * (1 - ease(0.73, 0.97, p)) * 0.9,
          );
        } else {
          // Tiny illuminated particles emerge from the real-time opening tome.
          ctx.globalCompositeOperation = "screen";
          const opening = ease(0.17, 0.58, p);
          for (const s of particles) {
            const f = (s.y + t * (0.08 + s.v * 0.12)) % 1,
              a = s.seed + f * 0.88;
            const rr = (0.04 + f * 0.52) * Math.min(W, H) * opening;
            const x = W * 0.5 + Math.cos(a) * rr * 1.25,
              y = H * 0.56 - Math.abs(Math.sin(a)) * rr - f * H * 0.12;
            const op = Math.sin(f * Math.PI) * (0.2 + s.depth * 0.64) * opening;
            const r = (0.6 + s.r * 2.3) * (1 + f * 0.35);
            spark(x, y, r, op, "#ffdd86");
            if (s.depth > 0.77) glow(x, y, r * 4, "rgba(255,173,43,.25)", op);
          }
          // Warm light spilling from the gutter as the pages open.
          glow(
            W * 0.5,
            H * 0.52,
            H * 0.44,
            "rgba(255,190,71,.35)",
            opening * 0.85 * (1 - ease(0.78, 0.99, p) * 0.55),
          );
          let beam = ease(0.31, 0.6, p) * (1 - ease(0.69, 0.84, p));
          if (beam > 0) {
            ctx.globalAlpha = beam * 0.42;
            const g = ctx.createLinearGradient(
              W * 0.5,
              H * 0.56,
              W * 0.5,
              H * 0.07,
            );
            g.addColorStop(0, "rgba(255,226,145,.95)");
            g.addColorStop(0.35, "rgba(255,180,63,.30)");
            g.addColorStop(1, "rgba(255,211,130,0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(W * 0.48, H * 0.59);
            ctx.lineTo(W * 0.14, H * 0.06);
            ctx.lineTo(W * 0.87, H * 0.06);
            ctx.lineTo(W * 0.52, H * 0.59);
            ctx.closePath();
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      },
      destroy() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      },
    };
  }
  /* Canvas fallback is a full scene renderer, not the previous split image.
   The heat field is advected upward, continuously cooled and re-ignited. */
  function canvasScenery(canvas, theme) {
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return null;
    const img = image(THEMES[theme].art);
    const flameCanvas = document.createElement("canvas");
    flameCanvas.width = 190;
    flameCanvas.height = 125;
    const fc = flameCanvas.getContext("2d"),
      FW = 190,
      FH = 125,
      heat = new Float32Array(FW * FH),
      next = new Float32Array(FW * FH),
      pixels = fc.createImageData(FW, FH);
    let previous = -1,
      started = false;
    const stars = Array.from({ length: 240 }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: 0.4 + Math.random() * 1.6,
      phase: Math.random() * TAU,
    }));
    function light(x, y, r, center, edge = "transparent", opacity = 1) {
      if (r <= 0) return;
      let g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, center);
      g.addColorStop(1, edge);
      ctx.globalAlpha = opacity;
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
      ctx.globalAlpha = 1;
    }
    function fire(t) {
      for (let n = 0; n < (started ? 2 : 34); n++) {
        for (let x = 0; x < FW; x++) {
          const cluster =
            0.28 +
            0.4 * Math.pow(Math.max(0, Math.sin(x * 0.065 + t * 0.3)), 2) +
            0.35 * Math.pow(Math.max(0, Math.cos(x * 0.127 - t * 0.53)), 2);
          const val = Math.min(
            1,
            (cluster + 0.18 * Math.random()) *
              (0.7 + 0.3 * Math.sin(x * 0.04 + t * 1.3) ** 2),
          );
          heat[(FH - 1) * FW + x] = val;
          heat[(FH - 2) * FW + x] = val * 0.84;
        }
        for (let y = 0; y < FH - 2; y++) {
          const yb = Math.min(FH - 1, y + 2),
            ybb = Math.min(FH - 1, y + 3);
          const drift = Math.round(Math.sin(y * 0.085 + t * 2.3) * 1.2);
          for (let x = 0; x < FW; x++) {
            const a = Math.max(1, Math.min(FW - 2, x + drift));
            const h =
              (heat[yb * FW + a - 1] +
                heat[yb * FW + a] * 2 +
                heat[yb * FW + a + 1] +
                heat[ybb * FW + a] * 0.8) /
              4.8;
            next[y * FW + x] = Math.max(0, h - 0.0085 - Math.random() * 0.006);
          }
        }
        for (let y = 0; y < FH - 2; y++)
          heat.set(next.subarray(y * FW, (y + 1) * FW), y * FW);
      }
      started = true;
      for (let i = 0; i < heat.length; i++) {
        const h = heat[i],
          y = Math.floor(i / FW),
          x = i % FW;
        const fade =
          Math.min(1, x / 13, (FW - 1 - x) / 13) * Math.min(1, (FH - y) / 6);
        const a = clamp((h - 0.1) * 1.8) * fade;
        const idx = i * 4;
        pixels.data[idx] = Math.round(255 * clamp(h * 3.5));
        pixels.data[idx + 1] = Math.round(255 * clamp((h - 0.25) * 1.57));
        pixels.data[idx + 2] = Math.round(255 * clamp((h - 0.65) * 2.8));
        pixels.data[idx + 3] = Math.round(a * 235);
      }
      fc.putImageData(pixels, 0, 0);
    }
    function scene(W, H, z, cx = 0.5, cy = 0.5, opacity = 1) {
      if (!img.complete || !img.naturalWidth) return null;
      const sw = img.naturalWidth,
        sh = img.naturalHeight;
      const scale = Math.max(W / sw, H / sh) * z,
        dw = sw * scale,
        dh = sh * scale,
        dx = (W - dw) * cx,
        dy = (H - dh) * cy;
      ctx.globalAlpha = opacity;
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.globalAlpha = 1;
      return { dx, dy, dw, dh, sw, sh, scale };
    }
    function drawWater(bounds, t) {
      if (!bounds) return;
      const { dx, dy, dw, dh, sw, sh, scale } = bounds; // moving refracted ribbons over the actual waterfall positions
      const cols = [
        { x: 0.858, y: 0.35, w: 0.105, h: 0.29 },
        { x: 0.703, y: 0.44, w: 0.105, h: 0.17 },
        { x: 0.946, y: 0.4, w: 0.05, h: 0.24 },
      ];
      ctx.save();
      for (const c of cols) {
        const x = dx + c.x * dw,
          y = dy + c.y * dh,
          w = c.w * dw,
          h = c.h * dh;
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + h / 2, w * 0.55, h * 0.53, 0, 0, TAU);
        ctx.clip();
        ctx.globalAlpha = 0.22;
        for (let k = 0; k < 10; k++) {
          const f = k / 10,
            shift = ((t * 0.7 + k * 0.013) % 1) * 8;
          ctx.drawImage(
            img,
            c.x * sw,
            (c.y + f * c.h) * sh,
            Math.min(c.w * sw, sw - c.x * sw),
            Math.max(1, (c.h * sh) / 9),
            x + Math.sin(t * 2 + k) * 1.5,
            y + f * h + shift,
            w,
            h / 9 + 1,
          );
        }
        ctx.globalCompositeOperation = "screen";
        for (let i = 0; i < 19; i++) {
          const xx = x + ((i + 0.6) * w) / 19,
            yy = y + ((t * 0.8 + i * 0.179) % 1) * h;
          const len = h * (0.12 + 0.1 * Math.sin(i * 3.7));
          ctx.globalAlpha = 0.1 + 0.085 * Math.sin(t * 2.4 + i);
          ctx.strokeStyle = "#d4f7ee";
          ctx.lineWidth = 1 + (i % 4 === 0);
          ctx.beginPath();
          ctx.moveTo(xx, yy);
          ctx.lineTo(xx - 1, Math.min(y + h, yy + len));
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
    }
    return {
      draw(t, p) {
        const [W, H] = fit(canvas, 0.92);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = "#040815";
        ctx.fillRect(0, 0, W, H);
        if (theme === "book" || theme === "beginning") {
          const g = ctx.createLinearGradient(0, 0, W, H);
          g.addColorStop(0, "#02060d");
          g.addColorStop(0.46, "#0c1930");
          g.addColorStop(1, "#140d25");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, W, H);
          light(W * 0.31, H * 0.28, H * 0.64, "rgba(37,66,125,.21)");
          light(W * 0.73, H * 0.64, H * 0.55, "rgba(111,60,123,.14)");
          for (const s of stars) {
            ctx.globalAlpha =
              0.12 + 0.53 * (0.5 + 0.5 * Math.sin(s.phase + t * 0.6));
            ctx.fillStyle = s.size > 1.6 ? "#d6bc93" : "#a6badc";
            ctx.beginPath();
            ctx.arc(
              ((s.x + t * 0.002) % 1) * W,
              s.y * H,
              s.size * 0.75,
              0,
              TAU,
            );
            ctx.fill();
          }
          ctx.globalAlpha = 1;
          const fade =
            theme === "book" ? ease(0.56, 0.92, p) : ease(0.1, 0.7, p);
          scene(W, H, mix(1.08, 1.02, fade), 0.5, 0.51, fade);
          let power =
            theme === "book"
              ? ease(0.19, 0.57, p) * (1 - ease(0.71, 0.97, p))
              : ease(0.06, 0.45, p) * (1 - ease(0.76, 0.98, p));
          light(
            W * 0.5,
            H * 0.51,
            H * 0.64,
            theme === "book" ? "rgba(255,177,68,.33)" : "rgba(255,236,190,.60)",
            "transparent",
            power,
          );
          if (theme === "beginning") {
            const r = H * (0.025 + 0.63 * ease(0.1, 0.88, p));
            ctx.globalAlpha =
              0.25 * ease(0.13, 0.45, p) * (1 - ease(0.52, 0.91, p));
            ctx.strokeStyle = "#e9d8ff";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(W * 0.5, H * 0.49, r, 0, TAU);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        } else if (theme === "beyond") {
          const v = ease(0.12, 0.92, p),
            open = ease(0.42, 0.92, p);
          const b = scene(W, H, 1 + v * 0.34, 0.5, 0.48);
          if (b) {
            drawWater(b, t);
            ctx.globalCompositeOperation = "screen";
            light(
              W * 0.19,
              H * 0.85,
              H * 0.45,
              "rgba(255,40,4,.35)",
              "transparent",
              0.65,
            );
            light(
              W * 0.8,
              H * 0.15,
              H * 0.55,
              "rgba(255,244,193,.35)",
              "transparent",
              0.45,
            );
            ctx.globalCompositeOperation = "source-over";
          }
          if (previous < 0 || t - previous > 0.035) {
            fire(t);
            previous = t;
          }
          ctx.globalAlpha = 0.76 * (1 - open * 0.72);
          ctx.drawImage(flameCanvas, -W * 0.02, H * 0.58, W * 0.51, H * 0.43);
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = "screen";
          for (let k = 0; k < 5; k++) {
            const xx = W * (0.08 + 0.085 * k + 0.018 * Math.sin(t * 0.7 + k)),
              yy = H * (0.92 - 0.035 * Math.sin(t * 1.4 + k));
            light(
              xx,
              yy,
              H * 0.2,
              "rgba(255,80,10,.18)",
              "transparent",
              1 - open * 0.55,
            );
          }
          for (let k = 0; k < 4; k++) {
            const gx = W * (0.69 + k * 0.1 + 0.02 * Math.sin(t * 0.34 + k)),
              gy = H * (0.63 + 0.05 * Math.sin(t * 0.5 + k));
            light(
              gx,
              gy,
              H * 0.15,
              "rgba(178,225,218,.16)",
              "transparent",
              0.35 + 0.2 * Math.sin(t * 0.67 + k),
            );
          }
          // Soft, luminous perspective threshold expands into the central passage.
          const gw = W * (0.018 + 0.2 * open);
          const gradient = ctx.createLinearGradient(
            W * 0.5 - gw,
            0,
            W * 0.5 + gw,
            0,
          );
          gradient.addColorStop(0, "rgba(255,169,68,0)");
          gradient.addColorStop(0.45, "rgba(255,214,140,.73)");
          gradient.addColorStop(0.5, "rgba(255,246,211,.97)");
          gradient.addColorStop(0.55, "rgba(255,214,140,.73)");
          gradient.addColorStop(1, "rgba(255,169,68,0)");
          ctx.globalAlpha = open * 0.69;
          ctx.fillStyle = gradient;
          ctx.fillRect(W * 0.5 - gw, 0, gw * 2, H);
          ctx.globalAlpha = 1;
          light(
            W * 0.5,
            H * 0.48,
            H * (0.25 + 0.45 * open),
            "rgba(255,220,157,.46)",
            "transparent",
            open * 0.8,
          );
          ctx.globalCompositeOperation = "source-over";
        } else if (theme === "end") {
          scene(W, H, 1 + 0.25 * ease(0.02, 0.94, p), 0.5, 0.57);
          ctx.fillStyle = "rgba(8,22,35,.10)";
          ctx.fillRect(0, 0, W, H);
          ctx.globalCompositeOperation = "screen";
          light(
            W * 0.5,
            H * 0.49,
            H * 0.35,
            "rgba(122,160,191,.18)",
            "transparent",
            0.65,
          );
          light(
            W * 0.57,
            H * 0.1,
            H * 0.83,
            "rgba(171,211,243,.18)",
            "transparent",
            Math.exp(-Math.pow((p - 0.34) / 0.038, 2)),
          );
          ctx.globalCompositeOperation = "source-over";
        } else {
          scene(
            W,
            H,
            1 + 0.16 * ease(0.03, 0.97, p),
            0.48 + 0.02 * Math.sin(t * 0.32),
            0.51,
          );
          ctx.globalCompositeOperation = "screen";
          light(
            W * 0.39,
            H * 0.35,
            H * 0.65,
            "rgba(255,190,102,.25)",
            "transparent",
            0.75,
          );
          ctx.globalCompositeOperation = "source-over";
        }
        const vg = ctx.createRadialGradient(
          W * 0.5,
          H * 0.5,
          Math.min(W, H) * 0.27,
          W * 0.5,
          H * 0.5,
          Math.max(W, H) * 0.57,
        );
        vg.addColorStop(0, "rgba(0,0,0,0)");
        vg.addColorStop(1, "rgba(0,0,0,.39)");
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, W, H);
      },
      destroy() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      },
    };
  }
  function start(theme, host) {
    stop();
    if (!THEMES[theme]) return false;
    const duration = THEMES[theme].duration;
    const bg = host.querySelector(".cinema-scenery"),
      fx = host.querySelector(".cinema-effects"),
      book = host.querySelector(".cinema-tome");
    let landscape = null,
      particles = null,
      volume = null;
    try {
      landscape = scenery(bg, theme);
    } catch (e) {
      console.warn("Cinematic scenery fallback:", e.message);
    }
    const usesGL = !!landscape;
    if (!landscape)
      try {
        landscape = canvasScenery(
          host.querySelector(".cinema-fallback"),
          theme,
        );
      } catch (e) {
        console.warn("Cinematic canvas fallback:", e.message);
      }
    host.classList.toggle("gpu-scene", usesGL);
    host.classList.toggle("canvas-scene", !!landscape && !usesGL);
    try {
      particles = effects(fx, theme);
    } catch (e) {
      console.warn("Cinematic effects fallback:", e.message);
    }
    if (theme === "book" && book)
      try {
        volume = tome(book);
      } catch (e) {
        console.warn("Cinematic book fallback:", e.message);
      }
    host.classList.toggle("enhanced", !!landscape);
    host.classList.toggle("volume-book", !!volume);
    host.classList.toggle("css-tome", theme === "book" && !volume);
    host.style.setProperty("--scene-duration", duration + "ms");
    if (!landscape)
      host.style.setProperty(
        "--fallback-art",
        "url(/assets/" + THEMES[theme].art + ")",
      );
    const state = {
      theme,
      host,
      duration,
      start: performance.now(),
      frame: 0,
      landscape,
      particles,
      volume,
    };
    active = state;
    function frame(now) {
      if (active !== state) return;
      const p = clamp((now - state.start) / duration),
        t = (now - state.start) / 1000;
      try {
        landscape?.draw(t, p);
        volume?.draw(t, p);
        particles?.draw(t, p);
      } catch (e) {
        console.warn("Cinematic fallback", e.message);
        host.classList.remove("enhanced", "volume-book");
        landscape?.destroy();
        volume?.destroy();
        landscape = null;
        volume = null;
        state.landscape = null;
        state.volume = null;
      }
      if (p < 1) state.frame = requestAnimationFrame(frame);
    }
    state.frame = requestAnimationFrame(frame);
    if (enabled) playAudio(theme);
    soundUpdate();
    return true;
  }
  function stop() {
    if (active) {
      cancelAnimationFrame(active.frame);
      active.landscape?.destroy();
      active.particles?.destroy();
      active.volume?.destroy();
      active.host.classList.remove(
        "enhanced",
        "volume-book",
        "gpu-scene",
        "canvas-scene",
        "css-tome",
      );
      active = null;
    }
    stopAudio();
  }
  window.Cinematic = {
    start,
    stop,
    toggle,
    soundUpdate,
    duration: (theme) => THEMES[theme]?.duration || 7300,
  };
  document.addEventListener("click", (e) => {
    if (e.target.closest('[data-action="sound"]')) {
      e.preventDefault();
      toggle();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && audio) audio.pause();
    else if (active && enabled)
      playAudio(active.theme, (performance.now() - active.start) / 1000);
  });
})();
