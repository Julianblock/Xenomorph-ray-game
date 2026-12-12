import * as T from "three";

// Translation-free backdrop. Blend across the two edges of the source panorama
// so a continuous camera turn never exposes a hard vertical cut.
export function skyDome(scene, texture, polar) {
  const uniforms = {
    sky: { value: texture },
    skyPower: { value: scene.backgroundIntensity },
    phase: { value: 0 },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    defines: polar ? { NORTH: 1 } : {},
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `
     varying vec3 direction;
     void main(){
       direction=position;
       vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*mat3(modelMatrix)*position,1.);
       gl_Position=clip.xyww;
     }
   `,
    fragmentShader: `
     uniform sampler2D sky;
     uniform float skyPower;
     uniform float phase;
     varying vec3 direction;
     void main(){
       vec3 d=normalize(direction);
       float u=atan(d.z,d.x)*0.159154943+.5;
       float v=asin(clamp(d.y,-1.,1.))*.318309886+.5;
       float x=.92*u+.04;
       vec3 c=textureLod(sky,vec2(x,v),0.).rgb;
       float edge=min(u,1.-u);
       if(edge<.043){
         float other=x+(u<.5?.92:-.92);
         c=mix(c,textureLod(sky,vec2(other,v),0.).rgb,.5*(1.-smoothstep(0.,.043,edge)));
       }
       #ifdef NORTH
       // Curved sheets that undulate in azimuth and fade beneath the cloud bank.
       float a=atan(d.z,d.x);
       float base=.47+.105*sin(3.*a+.23*phase)+.06*cos(a*7.-phase*.35)+.013*sin(19.*a+phase*.58);
       float k=d.y-base;
       float curtain=smoothstep(-.06,.01,k)*exp(-6.*max(k,0.));
       float rays=.72+.13*cos(a*69.+d.y*4.+phase)+.08*cos(a*133.+phase*1.2);
       vec3 ice=mix(vec3(.018,.57,.36),vec3(.099,.12,.41),smoothstep(0.,.22,k));
       c+=ice*rays*curtain*(.51+.16*cos(phase*.38+a*3.))*(1.-smoothstep(.78,.98,d.y));
       #endif
       gl_FragColor=vec4(c*skyPower,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }
   `,
  });
  const shell = new T.Mesh(new T.BoxGeometry(2, 2, 2), material);
  shell.rotation.copy(scene.backgroundRotation);
  shell.frustumCulled = false;
  shell.renderOrder = 500;
  scene.background = null;
  scene.add(shell);
  return (t) => {
    uniforms.phase.value = t;
  };
}
