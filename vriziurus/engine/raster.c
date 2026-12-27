/* Perender 3D toon VRIZIURUS: visibility buffer, shadow map, garis tinta, pola tekstur, kedalaman fokus. */
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
typedef struct {float a[3],b[3],c[3]; int o; float p[3][3],n[3][3];} Tri; /* a,b,c = x,y,1/w ; atribut dibagi w */
typedef struct {float r,g,b;} C3;
static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;}
static inline float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static inline float fr(float x){return x-floorf(x);}
static inline float h2(int x,int y){uint32_t h=(uint32_t)x*374761393u+(uint32_t)y*668265263u;h=(h^(h>>13))*1274126177u;return ((h^(h>>16))&0xffff)/65535.f;}
static float vn(float x,float y){int i=(int)floorf(x),j=(int)floorf(y);float u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
  float a=h2(i,j),b=h2(i+1,j),c=h2(i,j+1),d=h2(i+1,j+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
/* pola: mengembalikan campuran warna c1->c2 (0..1) dan pengali gelap */
static float pola(int k,float u,float v,float s,float*dk,C3*sp,int*pk){
  *dk=1;*pk=0;u*=s;v*=s;float a,b,x,y;
  switch(k){
  case 1:{ /* sarung/flanel kotak */ a=fr(u);b=fr(v);float q=(a<.5f?.5f:0)+(b<.5f?.5f:0);x=fabsf(a-.25f);y=fabsf(b-.25f);if(x<.035f||y<.035f){*pk=1;sp->r=.95f;sp->g=.87f;sp->b=.62f;}return q;}
  case 2:{ /* batik lonjong miring */ x=(u+v)*.7071f;y=(v-u)*.7071f;y+=.5f*((int)floorf(x)&1);a=fr(x)-.5f;b=fr(y)-.5f;return a*a*22+b*b*7<.8f?1:0;}
  case 3:{ /* batik rantai kotak */ a=fr(u);b=fr(v);x=fmaxf(fabsf(a-.5f),fabsf(b-.5f));return (x>.36f&&x<.47f)||(fabsf(a-.5f)<.08f&&fabsf(b-.5f)>.42f)?1:0;}
  case 4:{ /* batik belah ketupat */ a=fr(u)-.5f;b=fr(v)-.5f;x=fabsf(a)+fabsf(b);if(x<.14f){*pk=1;sp->r=.85f;sp->g=.42f;sp->b=.15f;}return (x>.27f&&x<.35f)||fabsf(x-.5f)<.045f?1:0;}
  case 5:{ /* bunga kecil */ int i=(int)floorf(u),j=(int)floorf(v);a=fr(u)-.5f-(h2(i,j)-.5f)*.35f;b=fr(v)-.5f-(h2(j,i)-.5f)*.35f;x=sqrtf(a*a+b*b);float t=atan2f(b,a);y=.17f+.08f*cosf(5*t);
      if(x<.07f){*pk=1;sp->r=.98f;sp->g=.85f;sp->b=.3f;}else if(x<y&&h2(i+7,j)>.55f){*pk=1;sp->r=.97f;sp->g=.95f;sp->b=.9f;}return x<y?1:0;}
  case 6:{ /* ubin */ a=fr(u);b=fr(v);x=fminf(fminf(a,1-a),fminf(b,1-b));if(x<.018f)*dk=.80f;*dk*=.985f+.03f*h2((int)floorf(u),(int)floorf(v));return 0;}
  case 7:{ /* kotak catur */ return (((int)floorf(u)+(int)floorf(v))&1)?1:0;}
  case 8:{ /* tegel teras: merah krem titik hijau */ x=(u+v)*.5f;y=(v-u)*.5f;a=fr(x)-.5f;b=fr(y)-.5f;int c=((int)floorf(x)+(int)floorf(y))&1;if(fminf(.5f-fabsf(a),.5f-fabsf(b))<.02f)*dk=.72f;
      if(c&&a*a+b*b<.052f){*pk=1;sp->r=.16f;sp->g=.36f;sp->b=.24f;}return c;}
  case 9:{ /* papan kayu */ int j=(int)floorf(v);b=fr(v);if(b<.05f)*dk=.62f;*dk*=.93f+.1f*vn(u*1.2f+j*7,v*9);return 0;}
  case 10:{ /* teraso */ a=vn(u*9,v*9);*dk=a>.80f?.74f:a<.14f?1.10f:1;b=fmaxf(fabsf(fr(u*.22f)-.5f),fabsf(fr(v*.22f)-.5f));if(b>.49f)*dk*=.86f;return 0;}
  case 11:{ /* genteng / seng */ b=fr(v);*dk=.80f+.28f*sinf(b*3.1416f);return 0;}
  case 12:{ /* anyaman bambu */ int i=(int)floorf(u),j=(int)floorf(v);a=fr(u);b=fr(v);*dk=((i+j)&1)?.90f+.12f*sinf(a*3.14f):.76f+.14f*sinf(b*3.14f);return 0;}
  case 13:{ /* rolling door */ b=fr(v);*dk=b<.12f?.70f:.92f+.1f*b;return 0;}
  case 14:{ /* gorden motif */ a=fr(u)-.5f;b=fr(v)-.5f;x=a+.18f*sinf(v*6.283f);return fabsf(x)<.12f||(a*a+b*b<.03f)?1:0;}
  case 15:{ /* trotoar batu */ int j=(int)floorf(v);a=fr(u*.55f+.5f*(j&1));b=fr(v);if(a<.02f||b<.035f)*dk=.74f;*dk*=.95f+.08f*h2((int)floorf(u*.55f+.5f*(j&1)),j);return 0;}
  case 16:{ /* beton retak */ a=vn(u*1.7f,v*1.7f);b=vn(u*.7f+9,v*.7f);*dk=.95f+.08f*a;if(fabsf(b-.5f)<.0022f&&a>.55f)*dk*=.82f;x=fr(v*.28f);if(x<.012f)*dk*=.82f;return 0;}
  case 17:{ /* aspal */ *dk=.92f+.13f*vn(u*2,v*8);return 0;}
  case 18:{ /* garis reflektif rompi */ return 0;}
  case 19:{ /* daun */ a=vn(u*3,v*3);*dk=.86f+.26f*(a>.5f);return 0;}
  case 20:{ /* garis tegak papan dinding */ a=fr(u);if(a<.05f)*dk=.84f;return 0;}
  case 21:{ /* belang */ return fr(v)<.5f;}
  } return 0;}

typedef struct{float ex[3],R[9],f,cx,cy;}Cam;
static int klip(const float in[3][9],float out[4][9],float zn){int n=0;for(int i=0;i<3;i++){const float*a=in[i],*b=in[(i+1)%3];int ia=a[2]>zn,ib=b[2]>zn;if(ia){memcpy(out[n++],a,36);}if(ia!=ib){float t=(zn-a[2])/(b[2]-a[2]);for(int k=0;k<9;k++)out[n][k]=a[k]+(b[k]-a[k])*t;n++;}}return n;}

/* par: 0-2 arah cahaya, 3-5 warna terang, 6-8 warna bayangan, 9-11 kabut, 12 jarak kabut, 13 langit(0 siang,1 malam,2 senja,3 subuh,4 polos), 14 garis, 15 fokus, 16 bukaan, 17 benih,
   18-20 titik tengah shadow, 21 jari shadow, 22 n lampu, 23.. lampu: x y z r g b radius */
int render(int W,int H,int S,int no,const float*M,const int*ob,const int*ms,const float*V,const float*N,const int*T,const float*mat,const float*cam,const float*par,const int*tx,const uint8_t*TX,uint8_t*out){
  int w=W*S,h=H*S,np=w*h; const float*R=cam+3;float f=cam[12]*h*.5f; /* cam: pos3, R9 (kanan,atas,belakang), f */
  size_t cap=1<<16,nt=0;Tri*tr=malloc(cap*sizeof(Tri));int*id=malloc(np*4);float*zb=malloc(np*4);
  memset(id,255,np*4);memset(zb,0,np*4);
  #define SM 1536
  float*sm=malloc(SM*SM*4);for(int i=0;i<SM*SM;i++)sm[i]=1e9f;
  float L[3]={par[0],par[1],par[2]},lx[3],ly[3];{float up[3]={0,1,0};if(fabsf(L[1])>.98f){up[1]=0;up[2]=1;}lx[0]=up[1]*L[2]-up[2]*L[1];lx[1]=up[2]*L[0]-up[0]*L[2];lx[2]=up[0]*L[1]-up[1]*L[0];float q=1/sqrtf(lx[0]*lx[0]+lx[1]*lx[1]+lx[2]*lx[2]);for(int i=0;i<3;i++)lx[i]*=q;ly[0]=L[1]*lx[2]-L[2]*lx[1];ly[1]=L[2]*lx[0]-L[0]*lx[2];ly[2]=L[0]*lx[1]-L[1]*lx[0];}
  const float*SC=par+18;float SR=par[21],sk=SM*.5f/SR;
  float*NM=malloc(no*36);
  for(int o=0;o<no;o++){const float*m=M+o*12;float*n=NM+o*9;/* cofactor */
    n[0]=m[5]*m[10]-m[6]*m[9];n[1]=m[6]*m[8]-m[4]*m[10];n[2]=m[4]*m[9]-m[5]*m[8];n[3]=m[2]*m[9]-m[1]*m[10];n[4]=m[0]*m[10]-m[2]*m[8];n[5]=m[1]*m[8]-m[0]*m[9];n[6]=m[1]*m[6]-m[2]*m[5];n[7]=m[2]*m[4]-m[0]*m[6];n[8]=m[0]*m[5]-m[1]*m[4];
    float det=m[0]*n[0]+m[1]*n[1]+m[2]*n[2];if(det<0)for(int i=0;i<9;i++)n[i]=-n[i];}
  float*wv=0;size_t wc=0;
  for(int o=0;o<no;o++){const float*m=M+o*12;const int*q=ms+ob[o]*4;const float*v=V+q[0]*3,*nn=N+q[0]*3;const int*t=T+q[2]*3;int fl=(int)mat[o*16+8];
    if((size_t)q[1]*6>wc){wc=q[1]*6;free(wv);wv=malloc(wc*4);}
    float mnz=1e9;for(int i=0;i<q[1];i++){const float*p=v+i*3;float x=m[0]*p[0]+m[1]*p[1]+m[2]*p[2]+m[3],y=m[4]*p[0]+m[5]*p[1]+m[6]*p[2]+m[7],z=m[8]*p[0]+m[9]*p[1]+m[10]*p[2]+m[11];
      float dx=x-cam[0],dy=y-cam[1],dz=z-cam[2];float*c=wv+i*6;c[0]=R[0]*dx+R[1]*dy+R[2]*dz;c[1]=R[3]*dx+R[4]*dy+R[5]*dz;c[2]=-(R[6]*dx+R[7]*dy+R[8]*dz);
      dx=x-SC[0];dy=y-SC[1];dz=z-SC[2];c[3]=(lx[0]*dx+lx[1]*dy+lx[2]*dz)*sk+SM*.5f;c[4]=(ly[0]*dx+ly[1]*dy+ly[2]*dz)*sk+SM*.5f;c[5]=-(L[0]*dx+L[1]*dy+L[2]*dz);if(c[2]>-1e9&&c[2]<mnz)mnz=c[2];}
    for(int i=0;i<q[3];i++){const int*k=t+i*3;const float*A=wv+k[0]*6,*B=wv+k[1]*6,*D=wv+k[2]*6;
      if(!(fl&1)){float x0=A[3],y0=A[4],x1=B[3],y1=B[4],x2=D[3],y2=D[4];float ar=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(fabsf(ar)>1e-6f){int xa=(int)cl(fminf(x0,fminf(x1,x2)),0,SM-1),xb=(int)cl(fmaxf(x0,fmaxf(x1,x2))+1,0,SM-1),ya=(int)cl(fminf(y0,fminf(y1,y2)),0,SM-1),yb=(int)cl(fmaxf(y0,fmaxf(y1,y2))+1,0,SM-1);float ia=1/ar;
          for(int y=ya;y<=yb;y++)for(int x=xa;x<=xb;x++){float px=x+.5f,py=y+.5f;float w1=((px-x0)*(y2-y0)-(x2-x0)*(py-y0))*ia,w2=((x1-x0)*(py-y0)-(px-x0)*(y1-y0))*ia,w0=1-w1-w2;if(w0>=0&&w1>=0&&w2>=0){float z=w0*A[5]+w1*B[5]+w2*D[5];if(z<sm[y*SM+x])sm[y*SM+x]=z;}}}}
      if(A[2]<.06f&&B[2]<.06f&&D[2]<.06f)continue;
      float in[3][9];for(int j=0;j<3;j++){const float*c=wv+k[j]*6,*p=v+k[j]*3,*u=nn+k[j]*3;in[j][0]=c[0];in[j][1]=c[1];in[j][2]=c[2];memcpy(in[j]+3,p,12);memcpy(in[j]+6,u,12);}
      float ou[4][9];int nn2=klip(in,ou,.06f);
      for(int g=2;g<nn2;g++){int kk[3]={0,g-1,g};if(nt==cap){cap*=2;tr=realloc(tr,cap*sizeof(Tri));}Tri*z=tr+nt;float*sc[3]={z->a,z->b,z->c};
        for(int j=0;j<3;j++){float*c=ou[kk[j]];float iw=1/c[2];sc[j][0]=w*.5f+c[0]*f*iw;sc[j][1]=h*.5f-c[1]*f*iw;sc[j][2]=iw;for(int e=0;e<3;e++){z->p[j][e]=c[3+e]*iw;z->n[j][e]=c[6+e]*iw;}}
        float x0=z->a[0],y0=z->a[1],x1=z->b[0],y1=z->b[1],x2=z->c[0],y2=z->c[1];float ar=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(fabsf(ar)<1e-7f)continue;if((fl&8)&&ar>0)continue;z->o=o;
        int xa=(int)cl(floorf(fminf(x0,fminf(x1,x2))),0,w),xb=(int)cl(ceilf(fmaxf(x0,fmaxf(x1,x2))),0,w),ya=(int)cl(floorf(fminf(y0,fminf(y1,y2))),0,h),yb=(int)cl(ceilf(fmaxf(y0,fmaxf(y1,y2))),0,h);if(xa>=xb||ya>=yb)continue;
        float ia=1/ar,ax=(y2-y0)*ia,ay=-(x2-x0)*ia,bx=-(y1-y0)*ia,by=(x1-x0)*ia;float bias=(fl&32)?1.0006f:1;int al=(int)(mat[o*16+12]*4+.5f);
        for(int y=ya;y<yb;y++){float py=y+.5f-y0;float r1=ay*py,r2=by*py;/* rentang baris */float lo=xa,hi=xb;
          float cs[3]={-(ax+bx),ax,bx},c0[3]={1-(r1+r2),r1,r2};int ok=1;for(int j=0;j<3;j++){float c=c0[j]+cs[j]*(.5f-x0);if(cs[j]>1e-12f){float t=-c/cs[j];if(t>lo)lo=t;}else if(cs[j]<-1e-12f){float t=-c/cs[j];if(t<hi)hi=t;}else if(c<0)ok=0;}
          if(!ok)continue;int xs=(int)ceilf(lo),xe=(int)floorf(hi);if(xs<xa)xs=xa;if(xe>=xb)xe=xb-1;
          float dz=ax*(z->b[2]-z->a[2])+bx*(z->c[2]-z->a[2]);float zz=z->a[2]+(r1+ax*(xs+.5f-x0))*(z->b[2]-z->a[2])+(r2+bx*(xs+.5f-x0))*(z->c[2]-z->a[2]);
          float*zp=zb+y*w;int*ip=id+y*w;
          for(int x=xs;x<=xe;x++,zz+=dz)if(zz*bias>zp[x]){if(al<4&&((x&1)*2+(y&1))>=al)continue;zp[x]=zz*bias;ip[x]=(int)nt;}}
        nt++;}
    }}
  /* pewarnaan */
  C3*col=malloc((size_t)np*sizeof(C3));int8_t*nb=malloc((size_t)np*4);int nl=(int)par[22];int sky=(int)par[13];
  float lw=par[14]*S*H/1920.f;int e1=(int)(lw+.5f);if(e1<1)e1=1;
  float inf=1/f;
  for(int y=0;y<h;y++)for(int x=0;x<w;x++){int i=y*w+x;
    /* sampel adaptif: blok 2x2 dengan benda dan kedalaman sama cukup dihitung sekali; tepi dan tekstur tetap penuh */
    if(S==2&&((x|y)&1)){int j=(y&~1)*w+(x&~1);if(id[i]<0&&id[j]<0){col[i]=col[j];nb[i*4]=nb[i*4+1]=nb[i*4+2]=0;continue;}
      if(id[i]>=0&&id[j]>=0&&tr[id[i]].o==tr[id[j]].o&&fabsf(zb[i]-zb[j])<.006f*zb[j]){int kp=(int)mat[tr[id[i]].o*16+6];if(kp==0){col[i]=col[j];memcpy(nb+i*4,nb+j*4,3);continue;}}}
    float vx=(x+.5f-w*.5f)*inf,vy=-(y+.5f-h*.5f)*inf;
    float d[3]={R[0]*vx+R[3]*vy-R[6],R[1]*vx+R[4]*vy-R[7],R[2]*vx+R[5]*vy-R[8]};
    if(id[i]<0){float q=1/sqrtf(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]);float e=d[1]*q;C3 c;float a=atan2f(d[0],-d[2]);float t=cl(e*1.6f,0,1);
      if(sky==0){c.r=.80f-.42f*t;c.g=.90f-.25f*t;c.b=.96f-.05f*t;float n=vn(a*2.2f+3,e*16+.6f*sinf(a*3))*.65f+vn(a*6,e*40)*.35f;float m=ss(.56f,.66f,n)*ss(.02f,.16f,e)*(1-ss(.65f,.95f,e));c.r+=(.97f-c.r)*m*.9f;c.g+=(.98f-c.g)*m*.9f;c.b+=(.98f-c.b)*m*.9f;}
      else if(sky==1){c.r=.36f-.18f*t;c.g=.24f-.10f*t;c.b=.46f-.12f*t;float n=vn(a*2+1,e*14);float m=ss(.55f,.8f,n)*.22f*(1-t);c.r+=.3f*m;c.g+=.16f*m;c.b+=.3f*m;int sx=(int)(a*160),sy=(int)(e*160);if(h2(sx,sy)>.9975f&&e>.1f){c.r=c.g=.85f;c.b=.95f;}}
      else if(sky==2){c.r=.99f-.30f*t;c.g=.80f-.22f*t;c.b=.60f+.14f*t;}
      else if(sky==3){c.r=.20f-.08f*t;c.g=.30f-.14f*t;c.b=.56f-.16f*t;}
      else{c.r=par[9];c.g=par[10];c.b=par[11];}
      col[i]=c;nb[i*4]=nb[i*4+1]=nb[i*4+2]=0;continue;}
    Tri*z=tr+id[i];const float*mt=mat+z->o*16;int fl=(int)mt[8];
    float x0=z->a[0],y0=z->a[1],x1=z->b[0]-x0,y1=z->b[1]-y0,x2=z->c[0]-x0,y2=z->c[1]-y0,px=x+.5f-x0,py=y+.5f-y0,ia=1/(x1*y2-x2*y1);float b1=(px*y2-x2*py)*ia,b2=(x1*py-px*y1)*ia,b0=1-b1-b2;
    float zz=b0*z->a[2]+b1*z->b[2]+b2*z->c[2],dep=1/zz;float p[3],n[3];for(int e=0;e<3;e++){p[e]=(b0*z->p[0][e]+b1*z->p[1][e]+b2*z->p[2][e])*dep;n[e]=b0*z->n[0][e]+b1*z->n[1][e]+b2*z->n[2][e];}
    const float*q=NM+z->o*9;float nx=q[0]*n[0]+q[1]*n[1]+q[2]*n[2],ny=q[3]*n[0]+q[4]*n[1]+q[5]*n[2],nz=q[6]*n[0]+q[7]*n[1]+q[8]*n[2];float il=1/(sqrtf(nx*nx+ny*ny+nz*nz)+1e-12f);nx*=il;ny*=il;nz*=il;
    float dl=1/sqrtf(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]);float nv=-(nx*d[0]+ny*d[1]+nz*d[2])*dl;if(nv<0){nx=-nx;ny=-ny;nz=-nz;nv=-nv;}
    nb[i*4]=(int8_t)(nx*120);nb[i*4+1]=(int8_t)(ny*120);nb[i*4+2]=(int8_t)(nz*120);
    C3 c={mt[0],mt[1],mt[2]};int k=(int)mt[6];float dk=1;
    float an=fabsf(n[0]),bn=fabsf(n[1]),cn=fabsf(n[2]);float u,v;
    if(k==100){int ti=(int)mt[9];const int*tt=tx+ti*3;u=cl(p[0]+.5f,0,.9999f);v=cl(.5f-p[1],0,.9999f);float fx=u*tt[1]-.5f,fy=v*tt[2]-.5f;int ix=(int)floorf(fx),iy=(int)floorf(fy);fx-=ix;fy-=iy;float s[4]={0,0,0,0};for(int e=0;e<4;e++){int a=ix+(e&1),b=iy+(e>>1);a=a<0?0:a>=tt[1]?tt[1]-1:a;b=b<0?0:b>=tt[2]?tt[2]-1:b;float g=((e&1)?fx:1-fx)*((e>>1)?fy:1-fy);const uint8_t*t=TX+tt[0]+(b*tt[1]+a)*3;s[0]+=g*t[0];s[1]+=g*t[1];s[2]+=g*t[2];}c.r=s[0]/255;c.g=s[1]/255;c.b=s[2]/255;}
    else if(k){float sx=mt[13],sy=mt[14],sz=mt[15];float X=p[0]*sx,Y=p[1]*sy,Z=p[2]*sz;if(bn>an&&bn>cn){u=X;v=Z;}else if(an>cn){u=Z;v=Y;}else{u=X;v=Y;}if(fl&64){u=atan2f(X,Z)*.32f;v=Y;}
      C3 sp;int pk;float t=pola(k,u+50,v+50,mt[7],&dk,&sp,&pk);if(pk)c=sp;else{c.r+=(mt[3]-c.r)*t;c.g+=(mt[4]-c.g)*t;c.b+=(mt[5]-c.b)*t;}c.r*=dk;c.g*=dk;c.b*=dk;}
    float wx=cam[0]+d[0]*dep,wy=cam[1]+d[1]*dep,wz=cam[2]+d[2]*dep;
    if(!(fl&2)){
      float pn=(bn>an&&bn>cn)?vn(wx*5+7,wz*5):an>cn?vn(wz*5,wy*5):vn(wx*5,wy*5);float br=.972f+.056f*pn;
      float dt=nx*L[0]+ny*L[1]+nz*L[2];float sh=1;
      {float ox=wx+nx*.02f-SC[0],oy=wy+ny*.02f-SC[1],oz=wz+nz*.02f-SC[2];float su=(lx[0]*ox+lx[1]*oy+lx[2]*oz)*sk+SM*.5f-.5f,sv=(ly[0]*ox+ly[1]*oy+ly[2]*oz)*sk+SM*.5f-.5f,sz=-(L[0]*ox+L[1]*oy+L[2]*oz)-.012f;
        int iu=(int)floorf(su),iv=(int)floorf(sv);if(iu>0&&iv>0&&iu<SM-2&&iv<SM-2){float fu=su-iu,fv=sv-iv;float a=sm[iv*SM+iu]>=sz,b=sm[iv*SM+iu+1]>=sz,c2=sm[(iv+1)*SM+iu]>=sz,e=sm[(iv+1)*SM+iu+1]>=sz;sh=a+(b-a)*fu+(c2-a)*fv+(a-b-c2+e)*fu*fv;sh=ss(.2f,.8f,sh);}}
      float lit=ss(.0f,.13f,dt)*sh,hi=ss(.55f,.68f,dt)*sh;
      float hm=.95f+.07f*ny;float lr=par[6]+(par[3]-par[6])*lit+.05f*hi,lg=par[7]+(par[4]-par[7])*lit+.05f*hi,lb=par[8]+(par[5]-par[8])*lit+.04f*hi;
      for(int e=0;e<nl;e++){const float*l=par+23+e*7;float ax=l[0]-wx,ay=l[1]-wy,az=l[2]-wz;float r=sqrtf(ax*ax+ay*ay+az*az)+1e-4f;float g=cl(1-r/l[6],0,1);g*=g;float t=ss(-.25f,.45f,(nx*ax+ny*ay+nz*az)/r)*g;lr+=l[3]*t;lg+=l[4]*t;lb+=l[5]*t;}
      c.r*=lr*hm*br;c.g*=lg*hm*br;c.b*=lb*hm*br;
      if(fl&16){float rm=ss(.62f,.86f,1-nv)*ss(-.1f,.5f,dt+.25f*ny)*(.35f+.65f*sh)*.42f;c.r+=(par[3]*.98f-c.r)*rm;c.g+=(par[4]*.94f-c.g)*rm;c.b+=(par[5]*.82f-c.b)*rm;}
      if(mt[11]>0){float hx=L[0]-d[0]*dl,hy=L[1]-d[1]*dl,hz=L[2]-d[2]*dl;float g=1/sqrtf(hx*hx+hy*hy+hz*hz);float s=ss(.93f,.97f,(nx*hx+ny*hy+nz*hz)*g)*sh*mt[11];c.r+=(1-c.r)*s;c.g+=(1-c.g)*s;c.b+=(1-c.b)*s;}
      float fg=1-expf(-dep/par[12]);fg*=fg;c.r+=(par[9]-c.r)*fg;c.g+=(par[10]-c.g)*fg;c.b+=(par[11]-c.b)*fg;}
    col[i]=c;}
  /* garis tinta */
  float*eg=calloc(np,4);
  for(int y=0;y<h;y++)for(int x=0;x<w;x++){int i=y*w+x;int q0=id[i];if(q0<0)continue;if(x>e1&&y>e1&&x<w-e1-1&&y<h-e1-1&&id[i-e1-1]==q0&&id[i+e1+1]==q0&&id[i-(e1+1)*w]==q0&&id[i+(e1+1)*w]==q0)continue;const float*mt=mat+tr[q0].o*16;int g=(int)mt[10];if((int)mt[8]&4)continue;float dep=1/zb[i];int e=e1;float vary=vn(x*.012f/S,y*.012f/S);if(vary>.66f)e=e1+ (S>1);float s=0;
    for(int k=0;k<4;k++){int a=x+(k==0?e:k==1?-e:0),b=y+(k==2?e:k==3?-e:0);if(a<0||b<0||a>=w||b>=h)continue;int j=b*w+a;if(id[j]<0){s=1;break;}const float*m2=mat+tr[id[j]].o*16;if((int)m2[8]&4)continue;int g2=(int)m2[10];
      if(g!=g2){if(zb[i]>=zb[j]*.999f){s=1;break;}}
      else{float d2=1/zb[j];if(d2-dep>.10f+.05f*dep){s=1;break;}int dt=nb[i*4]*nb[j*4]+nb[i*4+1]*nb[j*4+1]+nb[i*4+2]*nb[j*4+2];if(dt<14400*.35f&&s<.55f)s=.55f;}}
    if(s>0)eg[i]=s*cl(7/dep,.12f,.92f);}
  for(int i=0;i<np;i++)if(eg[i]>0){float a=eg[i];C3*c=col+i;c->r+=(c->r*.24f+.045f-c->r)*a;c->g+=(c->g*.18f+.025f-c->g)*a;c->b+=(c->b*.18f+.025f-c->b)*a;}
  /* turunkan ukuran + kedalaman fokus */
  C3*lo=malloc((size_t)W*H*sizeof(C3));float*ld=malloc((size_t)W*H*4);float iS=1.f/(S*S);
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){C3 c={0,0,0};float d=0;for(int a=0;a<S;a++)for(int b=0;b<S;b++){int i=(y*S+a)*w+x*S+b;c.r+=cl(col[i].r,0,1.2f);c.g+=cl(col[i].g,0,1.2f);c.b+=cl(col[i].b,0,1.2f);d+=zb[i];}c.r*=iS;c.g*=iS;c.b*=iS;lo[y*W+x]=c;ld[y*W+x]=d*iS;}
  if(par[16]>0){int q=4,a=W/q,b=H/q;C3*m=calloc(a*b,sizeof(C3)),*m2=malloc(a*b*sizeof(C3));float*mw=calloc(a*b,4),*mw2=malloc(a*b*4);float iff=1/par[15];
    for(int y=0;y<b*q;y++)for(int x=0;x<a*q;x++){float co=cl((iff-ld[y*W+x])*par[15]*par[16],0,1);int j=(y/q)*a+x/q;float g=co+.0005f;m[j].r+=lo[y*W+x].r*g;m[j].g+=lo[y*W+x].g*g;m[j].b+=lo[y*W+x].b*g;mw[j]+=g;}
    int rd=H/480;if(rd<1)rd=1;for(int it=0;it<4;it++){int st=(it&1)?a:1;for(int y=0;y<b;y++)for(int x=0;x<a;x++){C3 c={0,0,0};float s=0;for(int k=-rd;k<=rd;k++){int X=x+((it&1)?0:k),Y=y+((it&1)?k:0);if(X<0||Y<0||X>=a||Y>=b)continue;int j=Y*a+X;c.r+=m[j].r;c.g+=m[j].g;c.b+=m[j].b;s+=mw[j];}m2[y*a+x]=c;mw2[y*a+x]=s;}(void)st;C3*t=m;m=m2;m2=t;float*u=mw;mw=mw2;mw2=u;float k=1.f/(2*rd+1);for(int j=0;j<a*b;j++){m[j].r*=k;m[j].g*=k;m[j].b*=k;mw[j]*=k;}}
    for(int y=0;y<H;y++)for(int x=0;x<W;x++){int i=y*W+x;float co=cl((iff-ld[i])*par[15]*par[16],0,1);if(co<=.01f)continue;float X=cl((x+.5f)/q-.5f,0,a-1.001f),Y=cl((y+.5f)/q-.5f,0,b-1.001f);int ix=(int)X,iy=(int)Y;float fx=X-ix,fy=Y-iy;C3 c={0,0,0};float s=0;for(int e=0;e<4;e++){int j=(iy+(e>>1))*a+ix+(e&1);float g=((e&1)?fx:1-fx)*((e>>1)?fy:1-fy);c.r+=m[j].r*g;c.g+=m[j].g*g;c.b+=m[j].b*g;s+=mw[j]*g;}s=1/(s+1e-9f);co=ss(0,1,co);lo[i].r+=(c.r*s-lo[i].r)*co;lo[i].g+=(c.g*s-lo[i].g)*co;lo[i].b+=(c.b*s-lo[i].b)*co;}
    free(m);free(m2);free(mw);free(mw2);}
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){int i=y*W+x;float u=(x-W*.5f)/W,v=(y-H*.5f)/H;float vg=1-.16f*(u*u*1.2f+v*v);float gr=(h2(x+(int)par[17]*31,y)-.5f)*.012f;out[i*3]=(uint8_t)(cl(lo[i].r*vg+gr+.008f,0,1)*255);out[i*3+1]=(uint8_t)(cl(lo[i].g*vg+gr+.004f,0,1)*255);out[i*3+2]=(uint8_t)(cl(lo[i].b*vg+gr+.004f,0,1)*255);}
  free(tr);free(id);free(zb);free(sm);free(NM);free(wv);free(col);free(nb);free(eg);free(lo);free(ld);return (int)nt;}
