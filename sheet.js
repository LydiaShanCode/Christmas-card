import { BoxGeometry } from "three";

import { noise } from "./pearl";

// Taper each shallow crease along its length so reflections break up naturally.
function crease(x, y, slope, width, length) {
  const cross = (y - slope * x + 0.32 * x * x) / width;
  return Math.exp(-cross * cross - (x / length) ** 2);
}

// Both faces share the same bend.
function ripple(x, y) {
  const u = 0.5 - Math.abs(x),
    v = 0.625 - Math.abs(y);
  const lip = Math.exp(-Math.min(u, v) * 92);
  const corner = Math.exp(-(u + v) * 9);
  return (
    0.006 * crease(x - 0.29, y - 0.43, 0.48, 0.065, 0.24) -
    0.004 * crease(x + 0.36, y - 0.15, -0.72, 0.048, 0.16) +
    0.007 * crease(x + 0.19, y + 0.41, 0.38, 0.085, 0.32) -
    0.005 * crease(y + 0.29, x - 0.4, 0.24, 0.058, 0.24) +
    0.009 * noise(3 * x + 1, 3 * y + 7) +
    0.0025 * Math.sin(7 * x + 3 * y) * Math.cos(5 * y) +
    0.002 * lip * noise(x * 18 + 4, y * 18 + 3) +
    0.009 * corner * noise(x * 11 + y * 6, y * 14 - x * 4)
  );
}

// Dimensions in card widths. Concentrate vertices around the polished lip.
export function sheetGeometry(stock) {
  const metal = stock === 2,
    thickness = metal ? 0.012 : stock === 7 ? 0.005 : 0.0025;
  const geo = new BoxGeometry(1, 1.25, thickness, 96, 96, 6);
  const { position, uv, normal } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    let x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i);
    if (metal) {
      x = 0.5 * Math.sin(Math.PI * x);
      y = 0.625 * Math.sin((Math.PI * y) / 1.25);
      const radius = 0.006;
      const dx = x - Math.max(-0.5 + radius, Math.min(0.5 - radius, x)),
        dy = y - Math.max(-0.625 + radius, Math.min(0.625 - radius, y));
      const r = Math.hypot(dx, dy);
      const bevel = 0.003;
      const inset = Math.max(0, r - radius + bevel);
      const dz = z - Math.max(-0.003, Math.min(0.003, z));
      const len = Math.hypot(inset, dz);
      if (len) {
        const nx = r ? dx / r : 0,
          ny = r ? dy / r : 0;
        x += nx * inset * (bevel / len - 1);
        y += ny * inset * (bevel / len - 1);
        z += dz * (bevel / len - 1);
        normal.setXYZ(i, (nx * inset) / len, (ny * inset) / len, dz / len);
      }
      const step = 0.001;
      const slopeX = (ripple(x + step, y) - ripple(x - step, y)) / (2 * step);
      const slopeY = (ripple(x, y + step) - ripple(x, y - step)) / (2 * step);
      normal.setXYZ(
        i,
        normal.getX(i) - normal.getZ(i) * slopeX,
        normal.getY(i) - normal.getZ(i) * slopeY,
        normal.getZ(i),
      );
      const cut = (a, b) =>
        0.0022 + 0.0014 * noise(a * 7, b * 3) + 0.00055 * noise(a * 36, b * 9);
      position.setXYZ(
        i,
        x - Math.sign(x) * Math.exp(-(0.5 - Math.abs(x)) * 38) * cut(y, x),
        y - Math.sign(y) * Math.exp(-(0.625 - Math.abs(y)) * 38) * cut(x, y),
        z + ripple(x, y),
      );
    }
    uv.setXY(i, x + 0.5, 0.5 - y / 1.25);
  }
  return geo;
}

export const projectCard = `
   gl_Position=projectionMatrix*view;
   if(paddingScale>1.){
     gl_Position.xy/=paddingScale;
     gl_Position.w=1.-(view.z+2.)/5.4;
   }
`;

export const sheetVertex = `
 #ifdef CARVED
 uniform sampler2D carvingMap;
 attribute float faceSign;
 #endif
 uniform float bend, paddingScale;
 uniform vec4 pose;
 varying vec2 st;
 varying vec3 N, eye, axisX, axisY;
 void main(){
   st=uv;
   vec3 p=position;
   #ifdef CARVED
     p.z+=faceSign*(texture2D(carvingMap,st).r-1./3.)*.006;
   #endif
   p.z+=bend*(p.x*p.x-.125)+pose.w*p.x*p.y;
   vec2 slopes=vec2(2.*bend*p.x+pose.w*p.y,pose.w*p.x);
   N=normalize(normalMatrix*vec3(normal.xy-slopes*normal.z,normal.z));
   vec4 view=modelViewMatrix*vec4(p,1.);
   view.xyz+=pose.xyz;
   eye=vec3(-view.xy,5.4-view.z-2.);
   axisX=normalMatrix[0];
   axisY=normalMatrix[1];
   ${projectCard}
 }
`;

export const sheetFragment = `
 uniform sampler2D shell, game, cuts;
 #ifdef CARVED
 uniform sampler2D carvingMap;
 #endif
 uniform vec4 placement;
 uniform vec2 spin, tilt;
 uniform float turn;
 uniform int stockId;
 varying vec2 st;
 varying vec3 N, eye, axisX, axisY;
 void main(){
   vec4 paper=texture2D(shell,st);
   #ifdef SCALLOPED
     // The mesh defines the die-cut silhouette. Keep the thin wall opaque.
     if(paper.a < .98) paper.rgb=mix(vec3(.95,.94,.92),paper.rgb,paper.a);
     paper.a=1.;
   #else
     // Transparent lace holes must not hide the curled face behind them.
     if(stockId==7 && paper.a < .01) discard;
   #endif
   vec2 d=st*vec2(1200.,1500.)-placement.xy;
   vec2 q=mat2(spin.x,-spin.y,spin.y,spin.x)*d/placement.zw+.5;
   if(all(greaterThanEqual(q,vec2(0.))) && all(lessThanEqual(q,vec2(1.)))){
     vec4 ink=texture2D(game,q);
     paper.rgb=mix(paper.rgb,stockId==4?paper.rgb*ink.rgb:ink.rgb,ink.a);
   }
   vec3 n=normalize(N);
   vec3 light=normalize(vec3(-.49,.63,1.)+vec3(tilt.x,-tilt.y,0.));
   float diffuse=dot(n,light)-light.z;
   float edge=1.-abs(n.z);
   if(stockId==2){
     #ifdef CARVED
       // Read both the edge of the stamp and the broad curve of each leaf.
       vec2 dx=vec2(2./1200.,0.), dy=vec2(0.,2./1500.);
       vec2 slope=vec2(texture2D(carvingMap,st+dx).r-texture2D(carvingMap,st-dx).r,
                       texture2D(carvingMap,st+dy).r-texture2D(carvingMap,st-dy).r);
       vec2 roll=vec2(texture2D(carvingMap,st+4.*dx).r-texture2D(carvingMap,st-4.*dx).r,
                      texture2D(carvingMap,st+4.*dy).r-texture2D(carvingMap,st-4.*dy).r);
       vec2 stamp=texture2D(carvingMap,st).rg;
       vec2 gradient=1.25*slope+.36*roll;
       vec3 raised=normalize(n-axisX*gradient.x+axisY*gradient.y);
       vec3 halfRay=normalize(light+normalize(eye));
       float glimmer=pow(max(0.,dot(raised,halfRay)),52.)-pow(max(0.,dot(n,halfRay)),52.);
       paper.rgb+=.34*dot(raised-n,light)+.2*glimmer-.19*stamp.g;
       n=raised;
     #endif
     vec3 reflected=reflect(vec3(0.,0.,-1.),n);
     float window=reflected.x-light.x+.34*(st.x-.5)+.09*(st.y-.5);
     float sheen=exp(-9.*window*window);
     float lip=1.-smoothstep(.0,.045,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
     // The broad softbox and its narrow return travel across the bowed sheet.
     float band=reflected.y+.38*reflected.x+.31*(st.y-.5)-.46*light.y+.19;
     float softbox=exp(-38.*band*band);
     float glint=exp(-580.*(band-.09)*(band-.09));
     paper.rgb+=vec3(.92,.98,1.)*(.086*softbox+.082*glint)-.041;
     paper.rgb+=lip*.21*(sheen-.32);
     paper.rgb+=.18*diffuse+edge*(.12*sheen-.04);
     if(turn>0.){
       vec4 die=texture2D(cuts,st);
       vec2 slope=(die.rg*255.-128.)/60.;
       vec3 bevel=normalize(n+.54*(-axisX*slope.x+axisY*slope.y));
       vec3 ray=reflect(-normalize(eye),bevel);
       float moving=smoothstep(0.,.48,turn);
       // Replace the stationary bevel lighting as the studio moves across it.
       float relief=dot(bevel-n,light);
       paper.rgb+=moving*(die.b-die.a*paper.r+.32*relief);
       float strip=ray.y+.32*ray.x+.52*(st.y-.5)+.21*(st.x-.5);
       float panel=exp(-14.*strip*strip);
       float streak=exp(-350.*(strip-.14)*(strip-.14));
       float red=smoothstep(.04,.88,-ray.z)*(.35+.65*st.y);
       paper.rgb+=moving*(vec3(.135,.145,.155)*(panel+.54*streak)
                    +vec3(.105,-.049,-.064)*red-.034*ray.x-.032);
       float rim=1.-smoothstep(.001,.006,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
       paper.rgb=mix(paper.rgb,vec3(.86,.875,.89)+.15*cos(9.*st.y+ray.x),
                     rim*smoothstep(.93,1.,turn));
     }
   }else if(stockId==4){
     paper.rgb+=.085*diffuse;
     paper.a=1.-pow(1.-paper.a,1./max(.32,abs(n.z)));
   }else{
     paper.rgb+=.15*diffuse-.055*edge;
   }
   gl_FragColor=paper;
 }
`;
