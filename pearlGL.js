import { scallopedRim } from "./scalloped";
import { carving } from "./cartouche";
import { projectCard, sheetGeometry, sheetVertex, sheetFragment } from "./sheet";
import {
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  Scene,
  OrthographicCamera,
  WebGLRenderer,
  ShaderMaterial,
  DataTexture,
  CanvasTexture,
  LinearFilter,
  Vector2,
  Vector4,
  DoubleSide,
  FrontSide,
} from "three";
import { rim, noise } from "./pearl";

// A closed pillow shell. Rings bunch up at the rolled perimeter. Both faces
// share the equator, so there is never a gap when the card is edge-on.
function shellGeometry(border, paper = false) {
  const positions = [],
    uv = [],
    indices = [],
    faces = [];
  const shadowPoints = [];
  const segments = border ? border.length : 192,
    rings = paper ? 36 : 80;
  for (let k = -rings; k <= rings; k++) {
    const radius = paper ? 1 - Math.max(0, Math.abs(k) - 1) / (rings - 1) : Math.cos(((k / rings) * Math.PI) / 2);
    for (let i = 0; i < segments; i++) {
      const angle = (i * 2 * Math.PI) / segments;
      const dx = Math.cos(angle),
        dy = Math.sin(angle);
      let near = 0,
        far = 0.75;
      for (let n = 0; !border && n < 16; n++) {
        const r = (near + far) / 2;
        if (rim(0.5 + dx * r, 0.5 + dy * r) > 0) near = r;
        else far = r;
      }
      const x = radius * (border ? border[i][0] - .5 : near * dx),
        y = radius * (border ? border[i][1] - .5 : near * dy);
      const edge = border ? (1-radius)*5 : Math.max(0, rim(0.5 + x, 0.5 + y));
      const swell = Math.sqrt(1 - Math.exp(-edge * 22));
      const uneven =
        0.002 * noise(4 * x + 11, 5 * y + 9) + 0.0007 * noise(10 * x, 13 * y);
      const z = paper ? Math.sign(k) * .0025 :
        k === 0
          ? 0
          : Math.sign(k) * swell * (border ? .009 + uneven*.45 : 0.056 - 0.048 * (x * x + y * y) + uneven);
      positions.push(x, -y * 1.25, z);
      // Keep a sparse copy of both domes so the edge-on shadow has thickness.
      if (k % 8 === 0 && i % 3 === 0) shadowPoints.push([x, -y * 1.25, z]);
      uv.push(0.5 + x, 0.5 + y);
      faces.push(Math.sign(k));
      if (k < rings) {
        const a = (k + rings) * segments + i,
          b = (k + rings) * segments + ((i + 1) % segments);
        indices.push(a, a + segments, b, b, a + segments, b + segments);
      }
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geo.setAttribute("faceSign", new Float32BufferAttribute(faces, 1));
  geo.setIndex(indices);
  geo.userData.shadowPoints = shadowPoints;
  geo.computeVertexNormals();
  return geo;
}

// Static mineral variation in shell coordinates. Each channel controls a
// different optical property, not the final colour of the surface.
function nacre(carved) {
  const w = 512,
    h = 640,
    bytes = new Uint8ClampedArray(w * h * 4);
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h;
      const swell = noise(4 * u + 14, 5 * v + 11),
        pool = noise(6 * u, 7 * v + 0.35 * swell);
      const grain = noise(62 * u + pool, 84 * v) + 0.5 * noise(x, y);
      const growth = carved ? noise(19*u + pool, 116*(v-.27*u)+4*swell+pool*2) : 0;
      bytes[i++] = 128 + 32*growth + 60 * noise(11 * u, 14 * v) + 21 * grain;
      bytes[i++] =
        128 +
        61 * noise(15 * u + 10, 17 * v) +
        19 * noise(58 * u, 70 * v) +
        13 * grain;
      bytes[i++] = 128 + 70 * swell + 36 * pool + 9 * grain + 18*growth;
      bytes[i++] = 128 + 90 * noise(4 * u + 7, 6 * v + pool * 0.4) + 11 * grain;
    }
  return field(new Uint8Array(bytes.buffer), w, h);
}
function field(bytes, w, h) {
  const tex = new DataTexture(bytes, w, h);
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

const shared = `
  uniform sampler2D cuts, game;
  uniform vec4 placement;
  uniform vec2 spin;
  varying vec2 st;
  varying vec3 localN;
  varying float front;
  vec2 gameUV(vec2 p) {
    vec2 d=p*vec2(1200.,1500.)-placement.xy;
    return mat2(spin.x,-spin.y,spin.y,spin.x)*d/placement.zw+.5;
  }
  float gameDepth(vec2 p) {
    vec2 q=gameUV(p);
    if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.)))) return 0.;
    return texture2D(game,q).a;
  }
`;
const vertexShader =
  shared +
  `
  #ifdef CARVED
    uniform sampler2D carvingMap;
  #endif
  uniform float paddingScale;
  uniform vec4 pose;
  attribute float faceSign;
  void main(){
    st=uv;
    front=max(faceSign,0.);
    localN=normal;
    float depth=max(texture2D(cuts,st).b,gameDepth(st))*front;
    vec3 surface=position-normal*depth*.0013;
    #ifdef CARVED
      surface.z+=(texture2D(carvingMap,st).r-.333)*.006*faceSign;
    #endif
    vec4 view=modelViewMatrix*vec4(surface,1.);
    view.xyz+=pose.xyz;
    ${projectCard}
  }
`;
const fragmentShader =
  shared +
  `
  uniform sampler2D shell, inserts;
  #ifdef CARVED
    uniform sampler2D carvingMap;
  #endif
  uniform vec2 tilt;
  uniform mat3 normalMatrix;
  void main(){
    vec4 grain=texture2D(shell,st);
    vec3 n=normalize(localN);
    vec2 uneven=grain.rg-.5;
    float pool=grain.a;
    n.xy+=uneven*(.055+.15*pool);
    #ifdef CARVED
      vec2 dx=vec2(1.5/1200.,0.), dy=vec2(0.,1.5/1500.);
      vec2 gradient=vec2(texture2D(carvingMap,st+dx).r-texture2D(carvingMap,st-dx).r,
                         texture2D(carvingMap,st+dy).r-texture2D(carvingMap,st-dy).r);
      // Growth bands follow the shell instead of the light.
      vec2 grainUV=vec2(.08+.6*st.x+.22*st.y,.22+.74*st.y-.20*st.x);
      vec4 lamina=texture2D(shell,grainUV+.024*grain.rg);
      float fleck=lamina.r-.5;
      n.xy+=.11*(lamina.rg-.5);
    #endif
    vec3 baseN=normalize(normalMatrix*n);
    vec4 cut=texture2D(cuts,st);
    vec2 slope=(cut.rg*255.-128.)/60.;
    float depth=cut.b;
    float g=gameDepth(st);
    vec2 stepUV=1./vec2(1200.,1500.);
    vec2 ds=vec2(gameDepth(st+vec2(stepUV.x,0.))-gameDepth(st-vec2(stepUV.x,0.)),
                 gameDepth(st+vec2(0.,stepUV.y))-gameDepth(st-vec2(0.,stepUV.y)));
    if(g>depth || (depth==0. && dot(ds,ds)>0.)){
      slope=-2.12*ds/(.245+length(ds));
      depth=g;
    }
    #ifdef CARVED
      // Raised cuts and recessed artwork share the same light and wall response.
      // Their height gradients have opposite signs.
      vec2 carving=texture2D(carvingMap,st).rg;
      float relief=carving.r-1./3.;
      // Fine variations in the tool marks break up the specular line.
      vec2 tool=texture2D(shell,fract(st*vec2(2.1,2.4))).rg-.5;
      float worked=smoothstep(.005,.15,abs(relief)+length(gradient));
      // Sample the roll of the leaf separately from the narrow polished lip.
      vec2 roll=vec2(texture2D(carvingMap,st+dx*4.).r-texture2D(carvingMap,st-dx*4.).r,
                     texture2D(carvingMap,st+dy*4.).r-texture2D(carvingMap,st-dy*4.).r);
      slope+=gradient*(1.78+.5*fleck)+worked*(.45*roll+.13*tool);
      depth+=max(-relief,0.);
    #endif
    // Inner walls face away from the upper-left key on the near lip.
    vec3 normalCut=normalize(normalMatrix*vec3(-slope.x,slope.y,0.00001));
    float wall=min(1.,length(slope))*front;
    vec3 N=normalize(baseN+normalCut*wall*.76);
    vec3 L=normalize(vec3(-.49,.63,1.)+vec3(tilt.x,-tilt.y,0.));
    vec3 H=normalize(L+vec3(0.,0.,1.));
    #ifdef CARVED
      // A nearby window and viewer subtend different angles at each corner.
      vec3 offset=normalMatrix*vec3(st.x-.5,(.5-st.y)*1.25,0.);
      vec3 windowRay=vec3(-.49,.63,1.)+vec3(tilt.x,-tilt.y,0.)-.62*offset;
      vec3 eye=normalize(vec3(0.,0.,1.)-.34*offset);
      L=normalize(mix(L,normalize(windowRay),worked));
      H=normalize(mix(H,normalize(L+eye),worked));
    #endif
    float diffuse=max(0.,dot(N,L));
    float edge=1.-max(0.,baseN.z);
    // Wide window above left, with a much weaker reflected strip below.
    vec2 d=N.xy-H.xy;
    float key=1./(1.+36.*d.x*d.x+89.*d.y*d.y);
    float strip=1./(1.+12.*pow(abs(N.x-.14),2.)+155.*pow(abs(N.y+.59),2.));
    // A wider, softer lobe beneath the surface approximates scattered light.
    float scatter=1./(1.+5.*dot(baseN.xy-H.xy,baseN.xy-H.xy));
    float body=.69+.135*diffuse+.068*scatter+.073*(grain.b-.5)+.028*(pool-.5);
    vec3 colour=body*vec3(.994,1.,1.024);
    float phase=grain.b*9.+dot(tilt,vec2(5.,-4.))+4.*edge;
    float fire=smoothstep(.58,.96,pool)*(.032+.064*min(1.,length(tilt)*2.)+.058*key);
    #ifdef CARVED
      // Interference follows the angle between the local nacre layers
      // and the half vector. Crests change hue before the recessed panel.
      vec3 layer=normalize(baseN+normalMatrix*vec3(.38*uneven+.24*(lamina.rg-.5),0.));
      float incidence=clamp(dot(layer,H),0.,1.);
      float thickness=grain.b+.24*(lamina.b-.5);
      phase=8.5*thickness+19.*(incidence-1.)+.9;
      float lustre=smoothstep(.49,.86,pool+.26*(lamina.a-.5));
      fire=(.004+.042*lustre*lustre)*smoothstep(.42,.96,incidence)
           *(.58+.82*scatter+.45*key);
    #endif
    colour+=fire*cos(phase+vec3(0.,-2.1,2.1));
    colour.b+=fire*.42;
    colour+=vec3(.07,.028,-.055)*edge;
    colour+=vec3(.044,-.012,-.015)*max(0.,-baseN.y)*edge;
    float reflection=.255*key+.155*strip+.085*pow(max(0.,dot(N,H)),92.);
    #ifdef CARVED
      // Only the bank facing the window catches its narrow warm reflection.
      float facing=smoothstep(.005,.095,dot(N.xy-baseN.xy,H.xy)*4.);
      float catchLight=pow(max(0.,dot(N,H)),114.)*facing;
      float reach=clamp(1.38/dot(windowRay,windowRay),.62,1.2);
      reflection=mix(reflection,reach*(.075*key+.025*strip),worked);
      colour+=vec3(1.,.96,.84)*.29*catchLight*worked*reach;
    #endif
    colour+=vec3(reflection);
    colour-=front*depth*vec3(.064,.072,.09);
    colour+=wall*dot(normalCut,L)*.155;
    colour+=.025*(grain.r-.5);
    #ifdef CARVED
      // Broad blush fill under the nacre. Leave room for polished ridges
      // and keep the engraved walls and narrow recesses in shadow.
      float fill=(.063+.019*scatter)*(1.-.72*wall)*(1.-.8*carving.g);
      colour+=vec3(-.018,-.059,-.087)+fill+.051*fleck+.048*(lamina.b-.5);
      colour+=.002*cos(phase+lamina.b*4.+vec3(.2,2.,4.));
      // Sample just up-light of the recess. A raised lip shades the
      // adjacent cut wall and releases it as the light moves across.
      vec2 towardLight=vec2(L.x,-L.y)*stepUV*5.;
      float lip=texture2D(carvingMap,st+towardLight).r;
      float shade=max(0.,lip-carving.r)*smoothstep(.0,.12,carving.g);
      colour+=.067*max(0.,relief)-.14*carving.g-.105*shade;
      colour-=(.115*key+.06*strip)*(1.-worked)+.018*worked*(1.-key);
      float flash=pow(max(0.,dot(layer,H)),68.)*(1.-worked);
      colour+=flash*(.08+.24*fleck+.12*(grain.r-.5))*vec3(.84,.96,1.);
      colour+=.08*(1.-worked)*pow(max(0.,dot(N,H)),180.)*(.65+fleck);
      // Compress only the brightest reflections so the facet edges survive tilt.
      vec3 excess=max(colour-.93,vec3(0.));
      colour-=excess-excess/(1.+excess/(.07+.055*worked));
    #endif
    vec4 photo=texture2D(inserts,st);
    colour=mix(colour,photo.rgb+.08*(colour-.88),photo.a*front);
    gl_FragColor=vec4(colour,1.);
  }
`;

export function createCard(canvas, fail, stockId, artwork, carved = false, exportSize, scalloped = false) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) return null;
  const renderer = new WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
  });
  renderer.debug.onShaderError = (_, program, vertex, fragment) => {
    console.error(
      gl.getProgramInfoLog(program),
      gl.getShaderInfoLog(vertex),
      gl.getShaderInfoLog(fragment),
    );
    fail();
  };
  const size = exportSize ?? Math.min(
    1000,
    Math.max(
      480,
      Math.ceil(
        canvas.parentElement.clientWidth * Math.max(1.6, devicePixelRatio),
      ),
    ),
  );
  renderer.setSize(size, Math.round(size * 1.25), false);
  const scene = new Scene(),
    camera = new OrthographicCamera(-0.5, 0.5, 0.625, -0.625, 0.01, 5);
  camera.position.z = 2;
  const pearl = stockId === 5;
  const relief = pearl || stockId === 2;
  const bytes = new Uint8ClampedArray(relief ? 1200 * 1500 * 4 : 4);
  const cuts = field(
    new Uint8Array(bytes.buffer),
    relief ? 1200 : 1,
    relief ? 1500 : 1,
  );
  const stock = pearl ? nacre(carved) : new CanvasTexture(artwork);
  stock.flipY = false;
  const empty = field(new Uint8Array(4), 1, 1);
  const tilt = new Vector2(),
    placement = new Vector4(-5000, 0, 1, 1),
    spin = new Vector2(1, 0);
  const border = carved ? carving() : null;
  const carvingMap = border ? new CanvasTexture(border.canvas) : null;
  if (carvingMap) carvingMap.flipY = false;
  let inserts;
  const uniforms = {
    inserts: { value: empty },
    carvingMap: { value: carvingMap },
    bend: { value: 0 },
    pose: { value: new Vector4(0, 0, 0, 0) },
    paddingScale: { value: 1 },
    turn: { value: 0 },
    stockId: { value: stockId },
    cuts: { value: cuts },
    shell: { value: stock },
    game: { value: empty },
    tilt: { value: tilt },
    placement: { value: placement },
    spin: { value: spin },
  };
  const material = new ShaderMaterial({
    defines: carved ? { CARVED: 1 } : scalloped ? { SCALLOPED: 1 } : {},
    uniforms,
    vertexShader: pearl ? vertexShader : sheetVertex,
    fragmentShader: pearl ? fragmentShader : sheetFragment,
    transparent: stockId === 4 || stockId === 7,
    side: pearl ? DoubleSide : FrontSide,
  });
  const mesh = new Mesh(
    scalloped ? shellGeometry(scallopedRim(), true) :
    pearl || border ? shellGeometry(border?.rim) : sheetGeometry(stockId),
    material,
  );
  scene.add(mesh);
  const baseLight = new Vector2(), hover = new Vector2();
  let game,
    queued,
    dead = false;
  const draw = () => {
    cancelAnimationFrame(queued);
    if (!dead) renderer.render(scene, camera);
  };
  canvas.addEventListener("webglcontextlost", fail);
  return {
    stockId,
    shadowPoints: mesh.geometry.userData.shadowPoints,
    hoverLight(x, y) {
      hover.set(x, y);
      tilt.copy(baseLight).add(hover);
      draw();
    },
    captureMetal(points, pixels) {
      new Uint32Array(bytes.buffer).fill(0x8080);
      for (let i = 0; i < points.length; i += 5) {
        const k = points[i] * 4;
        bytes[k] = 128 + 60 * points[i + 1];
        bytes[k + 1] = 128 + 60 * points[i + 2];
        bytes[k + 2] = pixels[k];
        bytes[k + 3] = 255;
      }
      cuts.needsUpdate = true;
    },
    update(points, x, y, hasPhotos = false) {
      baseLight.set(x, y);
      tilt.copy(baseLight).add(hover);
      if (!pearl) {
        stock.needsUpdate = true;
        draw();
        return;
      }
      if (hasPhotos) {
        inserts ??= new CanvasTexture(artwork);
        inserts.flipY = false;
        inserts.needsUpdate = true;
      }
      uniforms.inserts.value = hasPhotos ? inserts : empty;
      new Uint32Array(bytes.buffer).fill(0x8080);
      for (let i = 0; i < points.length; i += 5) {
        const k = points[i] * 4;
        bytes[k] = 128 + 60 * points[i + 1];
        bytes[k + 1] = 128 + 60 * points[i + 2];
        bytes[k + 2] = 255 * points[i + 4];
      }
      cuts.needsUpdate = true;
      draw();
    },
    game(mask, layer) {
      if (game?.image !== mask) {
        game?.dispose();
        game = mask ? new CanvasTexture(mask) : null;
        if (game) {
          game.flipY = false;
          game.generateMipmaps = false;
          game.minFilter = LinearFilter;
        }
        uniforms.game.value = game || empty;
      }
      if (game) {
        game.needsUpdate = true;
        placement.set(layer.x, layer.y, 1200 * layer.s, 640 * layer.s);
        const angle = (layer.rot * Math.PI) / 180;
        spin.set(Math.cos(angle), Math.sin(angle));
      } else placement.set(-5000, 0, 1, 1);
      cancelAnimationFrame(queued);
      queued = requestAnimationFrame(draw);
    },
    rotate(angle, pose) {
      const turn = Math.abs(Math.sin(angle));
      uniforms.turn.value = turn;
      uniforms.bend.value = pose?.bend ?? 0;
      uniforms.paddingScale.value = pose?.pad ?? 1;
      if (pose)
        uniforms.pose.value.set(pose.drift, pose.rise, pose.height, pose.twist);
      else uniforms.pose.value.set(0, 0, 0, 0);
      mesh.rotation.set(pose?.pitch ?? 0, angle, pose?.roll ?? 0, "ZXY");
      draw();
    },
    dispose() {
      dead = true;
      cancelAnimationFrame(queued);
      canvas.removeEventListener("webglcontextlost", fail);
      for (const obj of [
        game,
        inserts,
        carvingMap,
        empty,
        cuts,
        stock,
        material,
        mesh.geometry,
        renderer,
      ])
        obj?.dispose();
    },
  };
}
