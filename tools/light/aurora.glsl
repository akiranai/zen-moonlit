#version 300 es
// The northern light, drawn once into a film that repeats without a seam. Thin sheets of light stand on a plane high
// above; the eye looks up from the ground and gathers their light along each ray. Everything that moves goes round in
// whole steps of a third noise axis, so the last picture leads into the first.
precision highp float; precision highp int; precision highp sampler2D;
uniform vec2 R; uniform float P; uniform vec2 J; uniform int N; uniform float SEED;
uniform vec3 Foot, Low, High, Top, Star;
out vec4 o;
uint H3(ivec3 p){ uvec3 q=uvec3(p); q=q*1664525u+1013904223u; q.x+=q.y*q.z; q.y+=q.z*q.x; q.z+=q.x*q.y; q^=q>>16u; q.x+=q.y*q.z; return q.x; }
float hh(ivec3 p){ return float(H3(p)>>8u)/16777216.; }
// smooth noise 0..1; the third axis repeats every k steps
float n3(vec2 p,float k,int id){ float t=P*k+dot(p,vec2(.37,.61));   // the slant lets every place turn at another moment, so nothing stops and goes together
  vec3 q=vec3(p,t); ivec3 i=ivec3(floor(q)); vec3 f=q-floor(q); f=f*f*f*(f*(f*6.-15.)+10.); int K=int(k);
  int a=((i.z%K)+K)%K, b=(a+1)%K; ivec3 A=ivec3(i.xy,a+id*64), B=ivec3(i.xy,b+id*64);
  vec4 u=vec4(hh(A),hh(A+ivec3(1,0,0)),hh(A+ivec3(0,1,0)),hh(A+ivec3(1,1,0))), v=vec4(hh(B),hh(B+ivec3(1,0,0)),hh(B+ivec3(0,1,0)),hh(B+ivec3(1,1,0)));
  vec4 m=mix(u,v,f.z); vec2 g=mix(m.xz,m.yw,f.x); return mix(g.x,g.y,f.y); }
float st(float a,float b,float x){ x=clamp((x-a)/(b-a),0.,1.); return x*x*(3.-2.*x); }
// U: 0 pitch, 1 zoom, 2 height of the light over its foot, 3 gain, 4 how fast it fades upward, 5 how much of a curtain is always lit, 6 turn of the plane, 7 strength of the folds
uniform float U[8];
// what one curtain is: where it stands (y), how it folds, how thin it is, how it shines along its length and how high each ray reaches
float sheet(vec2 p,float h,float y,float wide,float big,float small,float thin,float rays,int id){
  float F=U[7]; vec2 q=p+vec2(2.6*F*(n3(p*.62+float(id)*5.3,5.,id+7)-.5),0.);
  float a=n3(vec2(q.x*wide,q.y*.10)+float(id)*7.7,4.,id)-.5, b=n3(vec2(q.x*wide*2.7+a*2.2,q.y*.55+float(id)*3.1),6.,id+1)-.5, c=n3(vec2(q.x*wide*7.5+b*3.,q.y*1.3),8.,id+2)-.5;
  float s=p.y-y-a*big-(b*small+c*small*.46)*F; float along=q.x+b*1.6+a*1.1;
  float body=exp(-s*s/(thin*thin))+.13*exp(-abs(s)/(thin*5.));
  float lit=mix(U[5],1.,st(.18,.74,n3(vec2(along*wide*1.2+9.,float(id)),5.,id+3)));
  float r1=n3(vec2(along*4.6,float(id)*2.),7.,id+4), r2=n3(vec2(along*13.,float(id)*5.),9.,id+5), r3=n3(vec2(along*31.,float(id)*3.),12.,id+6);
  float r=mix(1.,.10+1.7*r1*r1+.55*r2*r2+.22*r3,rays);
  float tall=mix(1.,mix(1.75,.62,st(.2,.85,r1*.62+r2*.38)),rays);
  return body*lit*r*exp(-h*U[4]*tall); }
float field(vec2 p,float h){
  float ca=cos(U[6]),sa=sin(U[6]); p=mat2(ca,sa,-sa,ca)*p;
  return sheet(p,h,3.3,.30,2.6,1.25,.050,.85,1)+.80*sheet(p,h,5.8,.24,3.2,1.6,.080,.80,11)+.50*sheet(p,h,9.5,.18,4.0,2.0,.13,.7,21); }
vec3 ramp(float h){ vec3 c=mix(Foot,Low,st(.0,.07,h)); c=mix(c,High,st(.10,.50,h)); return mix(c,Top,st(.45,.95,h)); }
float rnd(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
void main(){
  vec2 px=gl_FragCoord.xy+J; vec2 uv=(px-.5*R)/R.y;               // height is one
  // the eye: how high it looks, how wide
  vec3 rd=normalize(vec3(uv.x,uv.y,U[1])); float cp=cos(U[0]),sp=sin(U[0]); rd=vec3(rd.x,rd.y*cp+rd.z*sp,rd.z*cp-rd.y*sp);
  vec3 col=vec3(0.); float j=rnd(gl_FragCoord.xy+J*37.);
  if(rd.y>.03){ for(int i=0;i<N;i++){ float f=(float(i)+j)/float(N), h=f*f*(.55+.45*f), dh=(2.*f*(.55+.45*f)+f*f*.45)/float(N); vec2 p=rd.xz*((1.+h*U[2])/rd.y); float dist=length(p);
      if(dist>30.) continue; float v=st(0.,.028,h)*(1.-st(.35,1.,h)); col+=ramp(h)*field(p+vec2(SEED*13.7,0.),h)*v*dh*exp(-dist*.05)/(rd.y+.22); } }
  col*=U[2]*U[3]; float m=max(col.r,max(col.g,col.b)); col=col/max(m,1e-5)*(1.-exp(-m)); col=mix(col,vec3(dot(col,vec3(.3,.5,.2)))*1.25,st(.55,1.,1.-exp(-m))*.42);   // bright places grow soft and a little pale, never flat white
  col*=st(.03,.17,rd.y);
  // stars: small, few, each breathing on its own clock, dimmer behind the light
  vec2 g=px/R.y*30.; vec2 c=floor(g); float k=hh(ivec3(c,900)); if(k>.80){ vec2 at=c+.2+.6*vec2(hh(ivec3(c,901)),hh(ivec3(c,902))); float big=pow(hh(ivec3(c,903)),5.); float d=length(g-at)*R.y/30.; float r=mix(.62,1.25,big)*R.y/720.;
    float tw=.62+.38*sin(6.2831853*(P*floor(3.+6.*hh(ivec3(c,904)))+hh(ivec3(c,905)))); float s=(exp(-d*d/(r*r))+.05*big*exp(-d/(r*2.8)))*mix(.28,.95,big)*tw; col+=Star*s*(1.-clamp(max(col.r,max(col.g,col.b))*1.2,0.,.85)); }
  o=vec4(col,1.); }
