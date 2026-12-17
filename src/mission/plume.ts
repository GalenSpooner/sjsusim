/** What comes out of Mount Rainier: a thread of steam on ordinary days, and the whole sky during the eruption. Drawn in the distant scene at its real place, 98 km away. */
import * as THREE from 'three';
import { G } from '../core/ctx';

export const PEAK = new THREE.Vector3(42368, 4360, 89023);
/** The same drop with distance as the rest of the far scenery. */
export const drop = (x: number, z: number) => { const a = x - G.cam.position.x, b = z - G.cam.position.z; return (a * a + b * b) / (2 * 7320000); };

export class Plume {
  private m: THREE.Mesh; private glow: THREE.Sprite; /** 0: a thread of steam. 1: full eruption. */ power = 0; /** A flash of light at the crater, dying away. */ flash = 0;
  constructor() {
    const g = new THREE.PlaneGeometry(1, 1, 1, 1).translate(0, .5, 0);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 0 }, fl: { value: 0 }, day: { value: 1 }, haze: { value: new THREE.Color() } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform float t,k,fl,day;uniform vec3 haze;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(3.1,1.7);a*=.5;}return s;}
void main(){float kk=min(1.,k*4.),y=u.y,x=(u.x-.5)*2.;
 // the column leans with the wind and opens into a cloud at the top
 float sp=mix(.35,1.,k);x-=y*y*mix(.5,.16,k);float w=mix(.018+.07*y,.035+.07*y+.8*smoothstep(.5,.86,y),k);vec2 q=vec2(x*5.,y*4.-t*.09*sp);float f=fb(q+fb(q*1.7+t*.03)*1.1);
 float d=abs(x)/w+(f-.5)*mix(1.6,1.25,k),a=1.-smoothstep(.55,1.05,d);a*=1.-smoothstep(mix(.35,.8,k),1.,y+(f-.5)*.25);a*=mix(.55,1.,kk);if(a<.01)discard;
 // billows lit from above, ash below, fire where the column leaves the crater
 float e=fb(q+vec2(.12,.2))-f,l=clamp(.5+e*3.2+x/w*.18,0.,1.);vec3 c=mix(vec3(.82,.84,.88),mix(vec3(.045,.04,.042),vec3(.36,.32,.31),l),kk)*mix(.12,1.,day);float hot=kk*exp(-y*9.)*smoothstep(.35,.75,f+.25*(1.-abs(x)/w));c+=vec3(3.2,.75,.09)*hot*1.6;c+=vec3(1.4,.5,.12)*fl*exp(-y*3.)*(.4+l);
 // lightning inside the ash
 float b=floor(t*7.),z=step(.94,h(vec2(b,3.)))*k;c+=vec3(.7,.75,1.)*z*smoothstep(.2,0.,abs(x-(h(vec2(b,9.))-.5)*.5+(n(vec2(y*22.,b))-.5)*.12)*14.-.05)*step(.12,y)*step(y,.62);
 c=mix(c,haze,mix(.35,.1,kk)*day);gl_FragColor=vec4(c,a);
#include <colorspace_fragment>
}` })); this.m.frustumCulled = false; this.m.renderOrder = 5;
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.3, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(2.4, .6, .12) })); this.glow.renderOrder = 6; G.world.far.scene.add(this.m, this.glow);
  }
  update(dt: number, show: boolean) {
    this.m.visible = show; const k = this.power, p = G.cam.position, y = PEAK.y - drop(PEAK.x, PEAK.z), u = (this.m.material as THREE.ShaderMaterial).uniforms; this.flash = Math.max(0, this.flash - dt * .8); this.m.position.set(PEAK.x, y - 300 * k, PEAK.z); this.m.rotation.y = Math.atan2(p.x - PEAK.x, p.z - PEAK.z); const s = Math.min(1, k * 1.15); this.m.scale.set(3800 + 33000 * s, 3400 + 17500 * s, 1);
    u.t.value = G.t % 4000; u.k.value = k; u.fl.value = this.flash; u.day.value = 1 - G.world.sky.night; (u.haze.value as THREE.Color).copy(G.world.far.u.haze.value as THREE.Color); this.glow.visible = show && (k > .02 || this.flash > .02); this.glow.position.set(PEAK.x, y + 300, PEAK.z); this.glow.scale.setScalar(5200 * k * (.9 + Math.random() * .2) + 16000 * this.flash); (this.glow.material as THREE.SpriteMaterial).opacity = Math.min(1, k * .75 + this.flash);
  }
}
