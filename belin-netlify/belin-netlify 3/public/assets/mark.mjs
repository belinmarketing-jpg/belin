// An extrusion of the two paths of belin-symbol.svg. Dimensions use 200 SVG units.
export function lightMark(canvas){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:true});
 if(!gl)return;
 const program=gl.createProgram();
 function attach(type,source){
   const shader=gl.createShader(type);
   gl.shaderSource(shader,source);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 attach(gl.VERTEX_SHADER,'attribute vec2 vertex; varying vec2 uv;void main(){uv=vertex;gl_Position=vec4(vertex,0.,1.);}');
 attach(gl.FRAGMENT_SHADER,`precision highp float;
 varying vec2 uv;
 uniform vec2 angle;
 mat2 rotate(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
 float extrusion(float d,float z,float b){
   vec2 x=vec2(d,abs(z)-.215)+b;
   return min(max(x.x,x.y),0.)+length(max(x,0.))-b;
 }
 vec2 scene(vec3 p){
   p.xz=rotate(angle.x)*p.xz;
   p.yz=rotate(angle.y)*p.yz;
   p.xy=rotate(-.11)*p.xy;
   p.xy-=vec2(.144,.29);
   float ring=max(abs(length(p.xy)-.795)-.165,min(-p.x-.16,-p.y-.16));
   float slash=max(abs(p.x+.59)-.655,abs((p.y-p.x)*.707107)-.212132);
   return vec2(extrusion(ring,p.z,.046),extrusion(slash,p.z-.055,.035));
 }
 float dist(vec3 p){vec2 s=scene(p);return min(s.x,s.y);}
 vec3 normal(vec3 p){
  vec2 e=vec2(.002,0.);
  return normalize(vec3(dist(p+e.xyy)-dist(p-e.xyy),dist(p+e.yxy)-dist(p-e.yxy),dist(p+e.yyx)-dist(p-e.yyx)));
 }
 float band(float a,float b,float x,float blur){return smoothstep(a-blur,a+blur,x)*(1.-smoothstep(b-blur,b+blur,x));}
 vec3 surface(vec3 p,vec3 n,vec3 eye,bool blue){
   vec3 r=reflect(eye,n);
   float v=r.y+.48*r.x-.31*p.y+.24*p.x+.13*sin(p.x*4.+p.y);
   float u=r.x-r.z*.24+p.x*.39;
   float soft=.5+.48*sin(6.*v+1.6);
   float studio=band(.17,.55,v,.09)+.74*band(-.94,-.77,v,.035)+band(.48,.75,u,.07);
   float edge=pow(1.-clamp(dot(n,-eye),0.,1.),2.);
   float strip=band(-.11,.135,v,.028)+band(.88,1.1,v,.036)+.7*band(-.79,-.67,u,.02);
   vec3 steel=mix(vec3(.18,.22,.33),vec3(.79,.84,.93),soft);
   steel=mix(steel,vec3(.028,.04,.078),min(1.,strip));
   steel+=vec3(.8,.86,1.)*studio*.49;
   steel+=.11*vec3(.15,.38,1.)*max(0.,-n.y);
   vec3 enamel=mix(vec3(.005,.035,.43),vec3(.035,.38,1.),clamp(.24+.44*soft+.34*n.z-.45*strip,0.,1.));
   enamel+=vec3(.42,.67,1.)*(.15+.66*edge)*studio;
   vec3 col=blue?enamel:steel;
   float ao=clamp(dist(p+n*.125)/.125,.42,1.);
   return col*(.70+.3*ao)+.24*edge;
 }
 void main(){
   vec3 pos=vec3(uv*vec2(1.59,-1.59),3.);
   vec3 eye=normalize(vec3(pos.xy*.05,-1.));
   for(int i=0;i<60;i++){
    float d=dist(pos);
    if(d<.0014){
      vec2 m=scene(pos);
      gl_FragColor=vec4(surface(pos,normal(pos),eye,m.y<m.x),1.);return;
    }
    pos+=eye*d*.88;if(pos.z< -1.65)break;
   }
   gl_FragColor=vec4(0.);
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const a=gl.getAttribLocation(program,'vertex');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 const angle=gl.getUniformLocation(program,'angle');
 let x=0,y=0,tx=0,ty=0,frame=0;
 const hero=canvas.closest('.hero'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const draw=()=>{
   frame=0;x+=(tx-x)*.18;y+=(ty-y)*.18;
   gl.uniform2f(angle,-.39+x,.29+y);gl.drawArrays(gl.TRIANGLES,0,3);
   if(Math.abs(x-tx)+Math.abs(y-ty)>.003)frame=requestAnimationFrame(draw);
 };
 function resize(){
  const size=Math.max(280,Math.min(1050,Math.round(canvas.clientWidth*Math.min(2,Math.max(1.65,devicePixelRatio)))));
  if(canvas.width!==size)canvas.height=canvas.width=size;
  gl.viewport(0,0,size,size);
  if(!frame)draw();
 }
 const move=(u,v)=>{tx=u;ty=v;if(!frame)frame=requestAnimationFrame(draw)};
 hero.addEventListener('pointermove',e=>{
   if(reduced.matches||e.pointerType==='touch')return;
   const box=hero.getBoundingClientRect();
   move(((e.clientX-box.left)/box.width-.5)*.8,((e.clientY-box.top)/box.height-.5)*.64);
 },{passive:true});
 hero.addEventListener('pointerleave',()=>move(0,0));
 reduced.addEventListener('change',()=>move(0,0));
 canvas.addEventListener('webglcontextlost',()=>{canvas.parentElement.classList.remove('lit');cancelAnimationFrame(frame)});
 resize();new ResizeObserver(resize).observe(canvas);
 canvas.parentElement.classList.add('lit');
}
