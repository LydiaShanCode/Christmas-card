import {
  Group,
  LatheGeometry,
  Mesh,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer,
} from "three";

// Turn both profiles around the handle axis. The die's contact plane is y=0.
const brass = [
  [0, 0],
  [0.94, 0],
  [0.98, 0.015],
  [1, 0.05],
  [1, 0.105],
  [0.985, 0.124],
  [0.955, 0.135],
  [0.955, 0.16],
  [0.984, 0.176],
  [0.984, 0.35],
  [0.963, 0.372],
  [0.94, 0.38],
  [0.94, 0.405],
  [0.965, 0.42],
  [0.965, 0.45],
  [0.936, 0.478],
  [0.66, 0.504],
  [0.56, 0.53],
  [0.46, 0.59],
  [0.39, 0.68],
  [0.35, 0.77],
  [0.345, 0.9],
  [0.39, 0.94],
  [0.42, 0.98],
  [0.42, 1.06],
  [0.405, 1.085],
  [0.36, 1.1],
  [0, 1.1],
];
const walnut = [
  [0, 1.06],
  [0.35, 1.06],
  [0.365, 1.1],
  [0.38, 1.16],
  [0.36, 1.22],
  [0.32, 1.26],
  [0.29, 1.4],
  [0.285, 1.56],
  [0.32, 1.79],
  [0.41, 2.07],
  [0.54, 2.39],
  [0.64, 2.67],
  [0.708, 2.92],
  [0.73, 3.12],
  [0.715, 3.29],
  [0.67, 3.44],
  [0.59, 3.56],
  [0.48, 3.645],
  [0.34, 3.7],
  [0.18, 3.73],
  [0, 3.74],
];

const vertexShader = `
 varying vec3 n,p,eye;
 void main(){
   vec4 view=modelViewMatrix*vec4(position,1.);
   n=normalMatrix*normal;
   p=position;
   eye=-view.xyz;
   gl_Position=projectionMatrix*view;
 }`;
const fragmentShader = `
 uniform bool wood;
 varying vec3 n,p,eye;
 float grain(vec2 q){return fract(sin(dot(q,vec2(41.3,73.7)))*4375.1);}
 void main(){
   vec3 N=normalize(n),V=normalize(eye),R=reflect(-V,N);
   vec3 L=normalize(vec3(-.53,.66,1.));
   float light=max(0.,dot(N,L));
   float windowLight=exp(-6.*pow(abs(R.x+.52),2.)-2.3*pow(abs(R.y-.6),2.));
   float strip=exp(-85.*pow(abs(R.x+.68),2.))*(.55+.45*R.y);
   float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
   float fleck=grain(floor(vec2(p.x+p.z,p.y+p.z)*220.))-.5;
   vec3 color;
   if(wood){
     float rings=length(p.xz+vec2(.32,.18)+.025*sin(p.y*5.+p.xz*9.));
     float pattern=sin(74.*rings+3.*sin(12.*rings))*.06+.15*sin(16.*rings)+.055*fleck;
     color=vec3(.35,.145,.073)*(.58+light+pattern)*(.82+.18*sin(p.y*3.));
     color+=vec3(.97,.88,.76)*(.28*pow(windowLight,3.)+.33*strip+.17*rim);
     color+=.39*pow(max(0.,dot(R,L)),56.);
   }else{
     float band=.5+.5*sin(7.*R.x+3.*R.z+R.y);
     float polish=.33+.35*light+.44*band+.05*fleck;
     color=vec3(.86,.58,.24)*polish;
     color+=vec3(1.,.9,.6)*(.41*windowLight+.47*strip+.22*rim);
     color*=.72+.28*smoothstep(.3,.9,length(p.xz)+.35*p.y);
   }
   gl_FragColor=vec4(color,1.);
 }`;

export function createStamp(canvas, fallback) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) return null;
  const renderer = new WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
  });
  let failed = false,
    frame;
  const lost = () => {
    failed = true;
    cancelAnimationFrame(frame);
    fallback();
  };
  renderer.debug.onShaderError = lost;
  canvas.addEventListener("webglcontextlost", lost);
  const size = Math.min(
    960,
    Math.max(480, Math.ceil(canvas.clientWidth * devicePixelRatio)),
  );
  renderer.setSize(size, size, false);
  const scene = new Scene(),
    camera = new PerspectiveCamera(22.62, 1, 0.1, 30),
    tool = new Group();
  camera.position.z = 20;
  scene.add(tool);
  for (const profile of [brass, walnut]) {
    tool.add(
      new Mesh(
        new LatheGeometry(
          profile.map(
            ([x, y]) => new Vector2(profile === walnut ? x * 0.84 : x, y),
          ),
          96,
        ),
        new ShaderMaterial({
          vertexShader,
          fragmentShader,
          uniforms: { wood: { value: profile === walnut } },
        }),
      ),
    );
  }
  const host = canvas.parentElement;
  // Warm the shader during envelope closure, before the sound and press begin.
  renderer.render(scene, camera);
  const smooth = (t) => {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  };
  return {
    press() {
      if (failed) return;
      const start = performance.now();
      host.classList.add("stamp-ready");
      function draw(now) {
        const ms = now - start;
        const fall = 1 - smooth((ms - 65) / 555),
          lift = smooth((ms - 855) / 490);
        const height = fall + lift;
        const tilt =
          0.59 * fall +
          0.64 * lift +
          0.028 * Math.sin(Math.PI * smooth((ms - 630) / 190));
        tool.rotation.set(Math.PI / 2 - tilt, 0, -0.64 - 0.26 * lift, "ZXY");
        tool.position.set(
          0.42 * fall + 0.48 * lift,
          0.32 * fall + 0.25 * lift,
          1.24 * height,
        );
        host.style.setProperty(
          "--stamp-alpha",
          smooth((ms - 65) / 150) * (1 - smooth((ms - 1090) / 220)),
        );
        host.style.setProperty("--stamp-height", height);
        renderer.render(scene, camera);
        if (ms < 1310 && !failed) frame = requestAnimationFrame(draw);
      }
      frame = requestAnimationFrame(draw);
    },
    dispose() {
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", lost);
      for (const part of tool.children) {
        part.geometry.dispose();
        part.material.dispose();
      }
      renderer.dispose();
    },
  };
}
