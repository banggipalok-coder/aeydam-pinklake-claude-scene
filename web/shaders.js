// Semua shader GLSL ES 3.00.
const NOI = `uniform sampler2D uN; uniform sampler3D uN3;
vec4 tn(vec2 p){return texture(uN,p);} float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}`;
/* 05 Directional Shadow (12 ketukan poisson berputar, tepi lembut) + 09 Distance Fog (jarak, tinggi, hamburan matahari) */
const LIGHT = `uniform vec3 uSun,uSunC,uAmbU,uAmbD,uFog,uEye,uGlowP,uGlowC; uniform float uFogD,uGlowK,uShR; uniform sampler2DShadow uSh; uniform mat4 uSM;
const vec2 PS[12]=vec2[12](vec2(-.326,-.406),vec2(-.840,-.074),vec2(-.696,.457),vec2(-.203,.621),vec2(.962,-.195),vec2(.473,-.480),vec2(.519,.767),vec2(.185,-.893),vec2(.507,.064),vec2(.896,.412),vec2(-.322,-.933),vec2(-.792,-.598));
float shadow(vec3 w,vec3 n){ vec4 s=uSM*vec4(w+n*.06,1.); vec3 q=s.xyz*.5+.5; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.) return 1.; q.z-=.0011; float r=0.,a=hash(gl_FragCoord.xy)*6.283,c=cos(a),d=sin(a); mat2 R=mat2(c,d,-d,c); for(int i=0;i<12;i++) r+=texture(uSh,q+vec3(R*PS[i]*uShR/2048.,0.)); return r/12.; }
vec3 fog(vec3 c,vec3 w){ float d=length(w-uEye); vec3 v=(w-uEye)/max(d,.01); float hh=mix(1.,exp(-max((w.y+uEye.y)*.5,0.)*.022),.65); float f=1.-exp(-d*uFogD*hh); float s=pow(max(dot(v,uSun),0.),5.); return mix(c,uFog+uSunC*.16*s,f*.94); }`;

export const VS = `in vec3 aP,aN,aC; in float aM; in vec4 iP,iR; uniform mat4 uVP; uniform float uT; uniform vec3 uCam; uniform mat4 uMo;
out vec3 vW,vN,vC,vL; flat out float vM; out float vS;
void main(){ vec3 p=aP; float c=cos(iR.x),s=sin(iR.x); vL=aP; mat3 R=mat3(c,0,-s,0,1,0,s,0,c); p=R*(p*iP.w); vec3 n=R*aN;
 p.x+=iR.y*p.y; if(aM==28.){ float ph=iR.w; p.xyz+=vec3(sin(uT*.9+ph),cos(uT*.7+ph*1.7),sin(uT*.6+ph*2.3))*.05; } if(aM==5.&&iR.w>0.){ float ph=iR.w+p.x*.7+p.y*.4; p.xz+=vec2(sin(uT*1.6+ph),cos(uT*1.3+ph*1.3))*.018*clamp(p.y,0.,3.); }

 p+=iP.xyz; vec4 w=uMo*vec4(p,1.); vW=w.xyz; vN=mat3(uMo)*n; vC=aM==14.||aM==1.||aM==10.||aM==11.?aC:aC*iR.z; vM=aM; vS=iR.w; gl_Position=uVP*w; }`;
export const FS_SH = `void main(){}`;
/* Bahan: pasir dan granit pulau, danau berwarna, laut, daun, kayu, kaca, cairan, sel mikroba, kristal garam, kertas, kain, logam. Nomor teknik mengikuti daftar di README. */
export const FS = `in vec3 vW,vN,vC,vL; flat in float vM; in float vS; out vec4 o; ${NOI}${LIGHT}
uniform float uT,uWet,uClip,uMir,uCer,uKerak; uniform vec3 uZenR,uHorR; uniform vec4 uTi,uDan,uPs; uniform vec2 uRes; uniform sampler2D uSign,uRefl;
vec3 W3; vec4 tr(vec3 p){ return tn(p.zy)*W3.x+tn(p.xz)*W3.y+tn(p.xy)*W3.z; } // 01 Procedural Noise, tiga arah
vec3 pb(vec3 n,vec3 P,float h){ vec3 dx=dFdx(P),dy=dFdy(P); vec3 a=cross(dy,n),b=cross(n,dx); float d=dot(dx,a); return normalize(abs(d)*n-sign(d)*(dFdx(h)*a+dFdy(h)*b)+n*1e-9); } // 02 Bump Mapping dari turunan tinggi
void main(){ vec3 P=vW; if(uMir>.5&&P.y<uClip) discard; vec3 n=normalize(vN),v=normalize(uEye-P); int m=int(vM+.5); if(dot(n,v)<0.) n=-n;
 vec3 c=m==1||m==10||m==11||m==14?vC:vC*uTi.rgb,em=vec3(0),sc=vec3(0); float h=0.,rg=.80,ao=1.,wr=.10,sp=.04,far=length(P-uEye),dt=smoothstep(40.,4.,far),gen=0.; vec3 q3=pow(abs(n),vec3(4.)); W3=q3/(q3.x+q3.y+q3.z); vec3 n0=n;
 if(m==0){ vec4 a=tn(vL.xy*.21+vL.z*.17); c*=.84+.30*a.r; h=a.r*.006; }
 else if(m==1){ // Middle Island: pasir putih, kerak garam di tepi danau, lantai hutan, granit bukit. vC = (jarak danau, jarak pantai, hutan)
  float te=vC.r*40.-10.,pa=vC.g*40.-10.; vec4 a=tr(P*.055),b=tr(P*.33),d=tr(P*1.9); vec3 ps=mix(vec3(.56,.47,.34),vec3(.78,.70,.56),a.r*.6+b.r*.4); ps*=.86+.20*d.r; float rk=sin((P.x*.35+P.z)*5.2+b.r*5.)*.5+.5; h=b.r*.030+rk*.010*dt+(d.b*.0022+d.r*.004)*dt;
  float ht=smoothstep(.12,.55,vC.b+(a.r-.5)*.5); vec3 fl=mix(vec3(.10,.15,.045),vec3(.27,.29,.12),b.r*.7+d.r*.3); c=mix(ps,fl,ht); h=mix(h,b.r*.09+d.g*.03,ht);
  float kr=smoothstep(2.4+uKerak*4.,.1,te+(b.r-.5)*2.2)*step(-9.,te); c=mix(c,vec3(.86,.80,.78),kr*.8); h+=kr*d.g*.005*dt; rg=mix(.93,.55,kr*.6);
  float bs=smoothstep(1.6,.0,min(te+(b.r-.5)*.6,pa+(b.r-.5)*1.6)); c*=1.-.34*bs; rg=mix(rg,.35,bs*.8);
  float gr=smoothstep(4.,7.5,P.y+a.r*3.)*(1.-ht*.8); vec3 gn=mix(vec3(.34,.29,.26),vec3(.62,.55,.49),b.r*.55+a.g*.45); gn=mix(gn,vec3(.58,.36,.20),smoothstep(.60,.75,a.b*.4+b.g*.6)*.6); gn*=.72+.5*d.r; float rt=(1.-smoothstep(0.,.022,abs(b.r-.5)))*smoothstep(.45,.62,a.r); gn*=1.-.35*rt; c=mix(c,gn,gr); h=mix(h,a.r*.3+b.r*.12+d.r*.02*dt-rt*.05,gr); ao=mix(1.,mix(.65,1.,smoothstep(.2,.55,b.r)),gr); rg=mix(rg,.86,gr);
  gen=uWet*smoothstep(.55,.63,a.r*.55+b.r*.45)*step(.9,n0.y)*step(.3,te)*(1.-gr); }
 else if(m==2){ vec4 a=tr(vL*.4),b=tr(vL*1.7),d=tr(vL*6.); c*=.62+.42*a.r+.22*b.r; c=mix(c,vec3(.60,.37,.20)*.9,smoothstep(.60,.74,b.g*.6+a.b*.3)*.45); c*=.82+.3*d.r; h=b.r*.03+d.r*.008; ao=.75+.25*smoothstep(.3,.6,b.r); rg=.84; }
 else if(m==4){ float s=tn(vec2(vL.x*.7+vL.z*.6,vL.y*.09+vL.z*.04)).a,s2=tn(vL.xz*.4+vL.y*.6).r; c*=.52+.72*s*(.75+.5*s2); h=s*.006; rg=.50+.30*s2; }
 else if(m==5){ vec4 a=tn(vL.xz*.35+vL.y*.21); c*=.58+.84*a.g; h=a.r*.03; wr=.4; sc=c*vec3(.8,1.05,.35)*.7; ao=.60+.40*n.y; rg=.62; }
 else if(m==15){ vec4 a=tn(vL.xy*.5+vL.z*.4); c*=.80+.28*a.r; h=a.r*.02; wr=.35; sc=c*.95; rg=.90; }
 else if(m==14||m==22){ if(m==14) c=texture(uSign,vC.xy).rgb; vec4 a=tn(vL.xy*2.2+vL.z); c*=.90+.15*a.r; h=a.b*.0012; sc=c*.35; rg=.80; em=c*uTi.w; }
 else if(m==21){ vec4 a=tr(P*1.4); c*=.90+.16*a.r; rg=.20+.18*a.g; sp=.06; h=a.r*.0006; }
 else if(m==23){ vec4 a=tr(vL*2.3),b=tr(vL*9.); c*=.68+.42*a.r; h=b.r*.0015; rg=.24+.30*b.r; sp=.62; }
 else if(m==26){ // kaca bening: hanya tepi dan pantulan yang terlihat (dilukis terakhir, tercampur)
  float nv=abs(dot(n,v)),fr=pow(1.-nv,2.6); vec3 rv=reflect(-v,n),ev=mix(uHorR,uZenR,clamp(rv.y*1.2,0.,1.)); vec3 hh=normalize(v+uSun); float s1=pow(max(dot(n,hh),0.),260.)*5.+smoothstep(.93,.985,sin(atan(n.x,n.z)*2.+.7))*.10; float al=clamp(.05+fr*.62,0.,.8); o=vec4((ev*.8+uSunC*.05)*al+uSunC*s1*.5,al); return; }
 else if(m==27){ // cairan dalam gelas dan permen karet: cahaya menembus, tepi lebih pekat
  float nv=abs(dot(n,v)); vec4 a=tr(vL*3.+uT*.02); vec3 L=uAmbU*.62+uSunC*(.30+.22*pow(max(dot(v,-uSun),0.),3.)); vec3 q=c*mix(.62,1.12,pow(nv,.7))*(.94+.12*a.r)*L*mix(.8,1.,shadow(P,n)); vec3 hh=normalize(v+uSun); q+=uSunC*pow(max(dot(n,hh),0.),180.)*1.2+mix(uHorR,uZenR,.4)*pow(1.-nv,5.)*.35; q+=c*uTi.w; o=vec4(fog(q,P),0.); return; }
 else if(m==28){ // sel mikroba 3D: membran tembus cahaya
  vec4 a=tr(vL*1.3); c*=.70+.5*a.r; wr=.7; sc=c*1.5; rg=.35; sp=.05; em=c*pow(1.-max(dot(n,v),0.),2.)*.55; h=a.r*.02; }
 else if(m==29){ // kristal garam: putih tembus, bidang mengilap
  vec4 a=tr(vL*2.1),b=tr(vL*7.); c*=.84+.22*a.r; h=a.r*.010+b.r*.003; rg=.16+.30*a.g; sp=.05; sc=c*.8; wr=.45; em=uSunC*.6*step(.975,b.b)*dt*max(dot(n,normalize(v+uSun)),0.); }
 else if(m==34){ o=vec4(c*(1.+.06*sin(uT*17.+vL.x*9.)),0.); return; }
 if(m==10||m==11) gen=1.;
 float ws=uWet*(m==1||m==2?1.:.35); c*=1.-.38*ws*step(.0001,uWet); rg=mix(rg,.30,ws*.7);
 if(gen<.99) n=pb(n,P,h*(1.-gen)); // 03 Roughness Map: rg dihitung per bahan dari derau yang sama
 float nv=max(dot(n,v),.001),nl=dot(n,uSun),sh=shadow(P,n0);
 float df=clamp((nl+wr)/(1.+wr),0.,1.)*sh; vec3 F0=mix(vec3(sp),c,step(.5,sp)),dif=c*(1.-step(.5,sp)*.45); // 04 Ambient Occlusion celah batu dan daun (ditambah SSAO layar)
 vec3 r=dif*(uSunC*df*.66+mix(uAmbD,uAmbU,n.y*.5+.5)*ao*.66+uSunC*uAmbD*.10*ao*max(0.,.6-n.y));
 vec3 hh=normalize(v+uSun); float al=rg*rg,a2=al*al,nh=max(dot(n,hh),0.),D=a2/(3.1416*pow(nh*nh*(a2-1.)+1.,2.)),k=(rg+1.)*(rg+1.)/8.,G=1./(4.*mix(nv,1.,k)*mix(max(nl,.0),1.,k)); vec3 Fr=F0+(1.-F0)*pow(1.-max(dot(hh,v),0.),5.); r+=min(uSunC*D*G*Fr*max(nl,0.)*sh,vec3(9.));
 if(sc.r+sc.g>0.){ float tl=pow(max(dot(v,-uSun),0.),3.)*1.1+clamp(-nl*.5+.35,0.,1.)*.55; r+=sc*uSunC*tl*mix(.35,1.,sh)*.42; } // 06 Subsurface Scattering: cahaya menembus daun, sel, garam, kain
 vec3 rv=reflect(-v,n),ev=mix(uHorR,uZenR,clamp(rv.y*1.2,0.,1.)); r+=ev*(F0+(max(vec3(1.-rg),F0)-F0)*pow(1.-nv,5.))*(1.-rg*.75)*ao*(.35+.65*sh); // 08 Fresnel
 r+=mix(uHorR,uSunC*.5,.4)*pow(1.-nv,4.)*(1.-rg*.55)*.16*ao*step(.3,far);
 vec3 gl=uGlowP-P; float gd=length(gl); vec3 gn=gl/gd; r+=uGlowC*ao*(dif*clamp(dot(n,gn)*.75+.25,0.,1.)+F0*pow(max(dot(n,normalize(v+gn)),0.),mix(60.,8.,rg))*1.5)/(1.+gd*gd*uGlowK);
 if(gen>0.){ vec2 p2=mat2(.8,.6,-.6,.8)*P.xz; vec2 rp=vec2(tn(P.xz*.13+uT*.011).r-.5,tn(p2*.13-uT*.009+.3).r-.5)*.8+vec2(tn(p2*.71+uT*.05).r-.5,tn(P.xz*.63-uT*.04+.6).r-.5)*.7+.35*vec2(tn(P.xz*2.1-uT*.09).r-.5,tn(p2*2.3+uT*.08).r-.5); rp*=mix(1.,.06,smoothstep(14.,90.,far));
  float ri=0.; if(uWet>.3&&far<40.) for(int k=0;k<2;k++){ vec2 q=P.xz*(k==0?1.1:1.9)+float(k)*7.3,i=floor(q),f=fract(q)-.5; float t0=fract(uT*1.7+hash(i)*7.),d=length(f+.3*(vec2(hash(i+3.),hash(i+9.))-.5)); ri+=sin((d-t0*.5)*60.)*smoothstep(.06,.0,abs(d-t0*.45))*(1.-t0); }
  vec3 wn=normalize(vec3(rp.x*.42+ri*.25,1.,rp.y*.42)); float fz=.03+.97*pow(1.-max(dot(wn,v),0.),5.); vec3 re=reflect(-v,wn),er=mix(uHorR,uZenR,pow(clamp(re.y,0.,1.),.6)); vec2 uv=gl_FragCoord.xy/uRes+rp*.030+ri*.008; vec3 rf=uCer>.5&&uMir<.5&&m!=11?texture(uRefl,clamp(uv,.003,.997)).rgb:er; vec3 L=uAmbU*.46+uSunC*max(uSun.y,.12)*.42*mix(.55,1.,sh); vec3 ds;
  if(m==10){ float te=vC.r*40.-30.; if(te>1.5) discard; float mk=clamp(uDan.x+uDan.y*(1.-smoothstep(uDan.z-uDan.w,uDan.z+uDan.w,length(P.xz-uPs.xy)+6.*(tn(P.xz*.02).r-.5)*min(1.,uDan.z*.08))),0.,1.); float ar=tn(P.xz*.012+uT*.001).r*.6+tn(P.xz*.06).r*.4; vec3 pk=mix(vec3(.94,.24,.41),vec3(1.,.38,.54),ar),ab=mix(vec3(.30,.39,.42),vec3(.46,.54,.56),ar); pk=mix(pk,vec3(1.,.55,.62),smoothstep(-3.5,.2,te)*.55); ab=mix(ab,vec3(.62,.64,.60),smoothstep(-3.5,.2,te)*.6); ds=mix(ab,pk,mk)*L; ds*=.88+.42*(rp.x+rp.y)+.16*(tn(P.xz*.021+uT*.003).r-.5)+.12*(tn(mat2(.8,.6,-.6,.8)*P.xz*.047).r-.5); }
  else if(m==11){ float pa=20.-vC.r*200.; if(pa>2.6) discard; float nz=tn(P.xz*.03).r; vec3 dl=mix(vec3(.010,.085,.24),vec3(.02,.16,.36),nz),dk=vec3(.10,.62,.66); ds=mix(dl,dk,smoothstep(-46.,-3.,pa+(nz-.5)*22.))*L*1.15; float w1=pa*.55+uT*.75+nz*5.; float bh=smoothstep(.86,1.,sin(w1))*smoothstep(-15.,-1.,pa)+smoothstep(-1.6,.6,pa+sin(uT*.8+P.x*.1)*.8); bh*=smoothstep(.36,.62,tn(P.xz*.22+uT*.02).r*.6+tn(P.xz*1.1).r*.4); ds=mix(ds,vec3(.92,.96,.97)*L,clamp(bh,0.,.9)); fz*=.8; }
  else ds=r*.55; vec3 wt=mix(ds,rf,clamp(fz*(m==10?.80:.9)+(m==1?.22:.0),0.,.86)); wt+=uSunC*pow(max(dot(wn,hh),0.),m==11?240.:480.)*1.6*sh*min(1.,3.*uSun.y); r=mix(r,wt,gen); } // 07 Planar Reflection: danau, laut, dan genangan yang hanya muncul saat hujan
 o=vec4(fog(r+em,P),0.); }`; // alfa 0 = dunia 3D, 1 = kartu tokoh (dipakai saat pemetaan warna)

export const VS_F = `out vec2 vU; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); vU=p; gl_Position=vec4(p*2.-1.,.99999,1.); }`;
export const FS_SKY = `in vec2 vU; out vec4 o; ${NOI} uniform mat4 uIVP; uniform vec3 uEye,uZen,uHor,uSun,uSunC; uniform float uDisc,uCeil,uT,uFlash; uniform vec3 uCeA,uCeB;
void main(){ vec4 q=uIVP*vec4(vU*2.-1.,1.,1.); vec3 d=normalize(q.xyz/q.w-uEye); float h=max(d.y,0.); vec3 c=mix(uHor,uZen,pow(h,.52)); float s=max(dot(d,uSun),0.); c+=uSunC*(pow(s,8.)*.10+pow(s,90.)*.25+smoothstep(.9993,.9997,s)*6.*uDisc);
 if(uCeil>0.){ vec2 p=d.xz/(h+.16); vec2 q1=vec2(tn(p*.05+uT*.0012).r,tn(p*.05+.4-uT*.001).r); float a=tn(p*.075+q1*.22).r*.6+tn(p*.21+q1*.3).g*.28+tn(p*.5).r*.12; vec3 e=mix(uCeA,uCeB,smoothstep(.36,.66,a)); e+=uCeB*uFlash*smoothstep(.5,.7,a)*3.; c=mix(c,e,uCeil*smoothstep(-.02,.16,h)); }
 o=vec4(c,0.); }`;

export const VS_CARD = `in vec3 aP; uniform mat4 uVP; uniform vec3 uO,uX,uY; uniform vec4 uQ; out vec2 vU; out vec3 vW; void main(){ vU=vec2(aP.x,1.-aP.y); vec3 w=uO+uX*((aP.x-.5)*uQ.x)+uY*(aP.y*uQ.y-uQ.z); vW=w; gl_Position=uVP*vec4(w,1.); }`;
export const FS_CARD = `in vec2 vU; in vec3 vW; out vec4 o; ${NOI}${LIGHT} uniform sampler2D uTex; uniform vec3 uTint,uRim; uniform vec2 uRimD; uniform float uA,uMir,uClip;
void main(){ if(uMir>.5&&vW.y<uClip) discard; vec4 t=texture(uTex,vU); if(t.a<.04) discard; vec3 c=t.rgb/t.a; float e=texture(uTex,vU+uRimD*vec2(.010,.0075)).a; float rim=clamp(t.a-e,0.,1.); float side=clamp(dot((vU-.5)*vec2(1.,-.6),-uRimD)*1.6+.25,0.,1.); vec4 s=uSM*vec4(vW,1.); vec3 q=s.xyz*.5+.5; q.z-=.006; float sh=(q.x<0.||q.y<0.||q.x>1.||q.y>1.)?1.:(texture(uSh,q)+texture(uSh,q+vec3(.004,.002,0.))+texture(uSh,q+vec3(-.003,.004,0.)))/3.; vec3 g=uGlowP-vW; c=c*((uTint+uRim*side*.45)*mix(.80,1.,sh)+uGlowC*.10/(1.+dot(g,g)*uGlowK))+uRim*rim*.20*sh; c=mix(c,fog(c,vW),.45); float al=t.a; if(uA<1.) al*=clamp(uA+(hash(gl_FragCoord.xy)-.5)*.24,0.,1.); o=vec4(c,al); }`; // 08 Fresnel Rim tokoh: tepi menghadap matahari menyala tipis
export const FS_CSH = `in vec2 vU; in vec3 vW; uniform sampler2D uTex; void main(){ if(texture(uTex,vU).a<.5) discard; }`;

// awan/asap dipanggang sekali saat mulai (raymarch gumpalan SDF)
export const FS_BAKE = `in vec2 vU; out vec4 o; ${NOI}
float sm(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);} float H(float n){return fract(sin(n*91.7)*4373.5);}
float D(vec3 p,float id){ float d=9.; bool w=id<4.; for(int i=0;i<7;i++){ float f=float(i)+id*9.; vec3 c=w?vec3((float(i)-3.)*.21+(H(f)-.5)*.1,-.16+(1.-abs(float(i)-3.)/3.6)*.22*(.5+H(f+2.)),(H(f+3.)-.5)*.2):vec3(H(f)-.5,H(f+1.)-.5,H(f+2.)-.5)*.5; float r=w?.13+.13*(1.-abs(float(i)-3.)/4.)*(.6+.8*H(f+5.)):.2+.14*H(f+4.); d=sm(d,length(p-c)-r,.09); }
 vec3 q=p*.62+id*.37; float n=texture(uN3,q).r*.62+texture(uN3,q*2.1).r*.27+texture(uN3,q*4.4).r*.11; d-=(n-.42)*.20; if(w) d=max(d,-(p.y+.27)); return d; }
void main(){ vec2 g=vU*vec2(4.,2.); float id=floor(g.x)+floor(g.y)*4.; vec2 u=(fract(g)-.5)*2.; vec3 r=vec3(u*vec2(1.,1.),1.4),L=normalize(vec3(-.5,.75,.55)); r=vec3(u.x*.92,u.y*.92,1.2); if(id<4.) r.xy*=vec2(1.42,.78); float a=0.,mn=1.; vec3 p=r; for(int i=0;i<60;i++){ float d=D(p,id); mn=min(mn,d); if(d<.003){a=1.;break;} p.z-=max(d*.6,.004); if(p.z<-1.) break; }
 float al=a>0.?1.:smoothstep(.045,.0,mn); if(al<=0.){o=vec4(0);return;} vec2 e=vec2(.02,0); vec3 n=normalize(vec3(D(p+e.xyy,id)-D(p-e.xyy,id),D(p+e.yxy,id)-D(p-e.yxy,id),D(p+e.yyx,id)-D(p-e.yyx,id)));
 float sh=1.; vec3 s=p+n*.03; for(int i=0;i<9;i++){ s+=L*.055; sh=min(sh,smoothstep(-.06,.05,D(s,id))+.15); } float ao=clamp(D(p+n*.12,id)/.10,0.,1.); float li=clamp(dot(n,L)*.6+.4,0.,1.)*mix(.35,1.,sh); o=vec4(li,ao,n.x*.5+.5,al); }`;

export const VS_SP = `in vec3 aP; in vec4 iP,iR; uniform mat4 uVP; uniform vec3 uRt,uUp; out vec2 vU; out vec3 vW; void main(){ vec2 e=(aP.xy-.5)*2.; vU=e; float c=cos(iR.x),s=sin(iR.x); vec2 r=vec2(e.x*c-e.y*s,e.x*s+e.y*c); vec3 w=iP.xyz+(uRt*r.x*iR.y+uUp*r.y)*iP.w; vW=w; gl_Position=uVP*vec4(w,1.); }`;
export const FS_SP = `in vec2 vU; in vec3 vW; out vec4 o; ${NOI} uniform sampler2D uAt,uDep; uniform vec3 uLc,uSc,uEye,uFog; uniform vec4 uSp; /*jenis,sel,alfa,fase*/ uniform vec2 uRes; uniform vec4 uPr; uniform float uUseD,uFogD,uT;
void main(){ int k=int(uSp.x+.5); vec3 c; float a; float vis=1.; if(uUseD>.5){ float z=texture(uDep,gl_FragCoord.xy/uRes).r; float zl=uPr.x/(uPr.y-z*2.+1.), zf=uPr.x/(uPr.y-gl_FragCoord.z*2.+1.); vis=clamp((zl-zf)/uPr.z,0.,1.); if(vis<=0.) discard; }
 if(k==0){ vec2 g=vU*.5+.5; vec4 t=texture(uAt,(g*.98+.01+vec2(mod(uSp.y,4.),floor(uSp.y/4.)))/vec2(4.,2.)); a=t.a*uSp.z*vis; c=mix(uSc,uLc,smoothstep(.12,.8,t.r)); c*=.72+.28*t.g; float d=length(vW-uEye); c=mix(c,uFog,(1.-exp(-d*uFogD))*.75); o=vec4(c*a,a); return; }
 if(k==1){ // lidah api: dua lapis derau naik, alas membulat dan larut, inti kuning, tepi jingga merah
  vec2 p=vU; float y=p.y*.5+.5; float n=tn(vec2(p.x*.14+uSp.w,y*.17-uT*.42)).r-.5,n2=tn(vec2(p.x*.40+uSp.w*1.7,y*.42-uT*.85)).r-.5,n3=tn(vec2(p.x*.95+uSp.w*2.3,y*1.0-uT*1.5)).r-.5; p.x+=(n*1.9+n2*.9+n3*.35)*y*(.45+.75*y); float w=.60*pow(max(1.-y,0.),.62)*sqrt(clamp(y*3.2,0.,1.))+.004; float d=abs(p.x)/w; float f=(1.-smoothstep(.15,1.,d))*smoothstep(1.,.45,y+n*.9+n2*.5)*smoothstep(.0,.16,y+n2*.10); float pn=clamp(f*(1.35-y*1.05)+n2*.45+n3*.25,0.,1.); c=mix(vec3(1.35,.13,.012),vec3(3.0,.92,.07),smoothstep(.10,.48,pn)); c=mix(c,vec3(3.9,2.5,.75),smoothstep(.55,.98,pn)); a=smoothstep(.03,.42,f)*uSp.z*vis; o=vec4(c*a,a*.72); return; }
 float r=length(vU); if(k==2){ a=pow(max(0.,1.-r),2.2)*uSp.z*vis; o=vec4(uLc*a,0.); return; }
 if(k==3){ vec2 p=vU*vec2(1.,1.9); a=smoothstep(1.,.8,length(p)+abs(p.x)*.25)*uSp.z*vis; o=vec4(uLc*(vU.y>0.?1.:.7)*a,a); return; }
 if(k==4){ a=smoothstep(1.,.35,r)*uSp.z*vis; o=vec4(uLc*a,a); return; }
 /* gelembung */ a=(smoothstep(.70,.88,r)*smoothstep(1.,.94,r)*.8+smoothstep(.34,.1,length(vU-vec2(-.35,.4)))*.9+.06*step(r,.95))*uSp.z*vis; o=vec4(uLc*a,a*.5); }`;

export const FS_BL = `in vec2 vU; out vec4 o; uniform sampler2D uTex; uniform vec2 uD; uniform float uTh; void main(){ vec3 c=vec3(0); float W=0.; for(int i=-6;i<=6;i++){ float w=exp(-float(i*i)/14.); vec3 s=min(texture(uTex,vU+uD*float(i)).rgb,vec3(12.)); if(uTh>0.) s=max(s-uTh,0.); c+=s*w; W+=w; } o=vec4(c/W,1.); }`;
export const FS_AO = `in vec2 vU; out vec4 o; uniform sampler2D uDep; uniform vec4 uPr; uniform vec2 uRes; float Z(vec2 u){ return uPr.x/(uPr.y-texture(uDep,u).r*2.+1.); } void main(){ float z=Z(vU); float fd=smoothstep(70.,25.,z); if(fd<=0.){o=vec4(1);return;} float r=clamp(uPr.w*.70/z,2./uRes.x,.09); float a=0.,j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)*6.28; for(int i=0;i<12;i++){ float f=(float(i)+.5)/12.,t=float(i)*2.4+j; vec2 d=vec2(cos(t),sin(t)*.5625)*r*sqrt(f); float z1=Z(vU+d),z2=Z(vU-d); float k=(z-z1)+(z-z2); float R=.5; a+=smoothstep(.03*z*.12+.02,R*.5,k)*smoothstep(R*5.,R*1.5,max(z-z1,z-z2)); } o=vec4(1.-a/12.*1.25*fd); }`;
export const FS_DOF = `in vec2 vU; out vec4 o; uniform sampler2D uTex,uDep; uniform vec4 uPr; uniform vec2 uRes; uniform float uFoc,uCi; float C(vec2 u){ float z=uPr.x/(uPr.y-texture(uDep,u).r*2.+1.); return clamp((1.-uFoc/max(z,.1))*uCi,-uCi*.9,uCi); }
void main(){ float c0=abs(C(vU)); vec3 a=min(texture(uTex,vU).rgb,vec3(6.)); float W=1.; for(int i=0;i<40;i++){ float f=float(i),r=sqrt((f+.5)/40.),t=f*2.39996; float R=max(c0,uCi*.35); vec2 u=vU+vec2(cos(t),sin(t))*r*R/uRes; float c=C(u); float ok=smoothstep(r*R-1.5,r*R+.5,abs(c)+.5); a+=min(texture(uTex,u).rgb,vec3(6.))*ok; W+=ok; } o=vec4(a/W,c0); }`;
/* berkas cahaya: langit terang ditarik menjauhi matahari, terhalang batu */
export const FS_RAY = `in vec2 vU; out vec4 o; uniform sampler2D uTex,uDep; uniform vec2 uSS; void main(){ vec2 d=(uSS-vU)/26.; vec2 u=vU+d*fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5); float a=0.,w=1.; for(int i=0;i<26;i++){ if(u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.){ float z=texture(uDep,u).r; a+=smoothstep(.9990,1.,z)*w*exp(-dot(u-uSS,u-uSS)*3.); } u+=d; w*=.965; } o=vec4(vec3(a/17.),1.); }`;
export const FS_POST = `in vec2 vU; out vec4 o; uniform sampler2D uTex,uBl,uAO,uDof,uDep,uRay,uN; uniform float uExp,uSat,uVig,uFl,uCi,uFoc,uBloom,uCon,uGod,uPanas,uT; uniform vec3 uGain,uRayC; uniform vec4 uPr; uniform vec2 uRes;
vec3 aces(vec3 x){ return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.); } // 11 ACES Tone Mapping
void main(){ vec2 U=vU; if(uPanas>0.){ float z=uPr.x/(uPr.y-texture(uDep,vU).r*2.+1.); U.x+=(texture(uN,vec2(vU.x*1.7,vU.y*2.2-uT*.33)).r-.5)*.012*uPanas*smoothstep(5.,30.,z); } vec4 t=texture(uTex,U); vec3 c=t.rgb; float k=clamp(t.a,0.,1.),ao=0.; for(int i=0;i<4;i++) ao+=texture(uAO,U+(vec2(i&1,i>>1)-.5)*3./uRes).r*.25; ao=mix(ao,1.,k*.85); c*=mix(vec3(.30,.26,.30),vec3(1.),ao); // 04
 if(uCi>.4){ vec4 d=texture(uDof,U); float z=uPr.x/(uPr.y-texture(uDep,U).r*2.+1.); float q=clamp(abs(1.-uFoc/max(z,.1))*uCi*.5,0.,1.); c=mix(c,d.rgb,smoothstep(.15,.8,q)); }
 c+=texture(uBl,U).rgb*uBloom*mix(1.,.45,k); c+=uRayC*texture(uRay,vU).r*uGod*mix(1.,.35,k); c*=uExp*uGain; // 10 Emissive Bloom + berkas cahaya
 float l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,uSat),0.);
 vec3 A=pow(aces(c*.60),vec3(1./2.2)); A=mix(A,A*A*(3.-2.*A),uCon*.80); vec3 B=min(pow(c*(1.+c*.12)/(1.+c*.60)*1.24,vec3(1./2.2)),1.); B=mix(B,B*B*(3.-2.*B),.42); c=mix(A,B,k); // tokoh memakai kurva sendiri supaya warnanya tetap bersih
 vec2 q=vU-.5; c*=1.-uVig*dot(q,q)*1.5; c=mix(c,vec3(1.,.95,.84),uFl); o=vec4(c+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.,1.); }`;
