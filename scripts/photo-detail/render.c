// Display renderer for the bundled small pictures. Rebuild with pack.js.
// FSRCNN x3 luminance, bilinear chroma. Stream six layers through rolling rows
// instead of allocating 56 floats per pixel for an entire phone image.
typedef unsigned char byte;
typedef float vec __attribute__((vector_size(16)));
#define MAX 640
#define PAD 6
#define W (MAX+2*PAD)
typedef struct { vec v[3]; } feature;
static byte rgba[MAX*MAX*4], out[MAX*MAX*36];
static float y[5][W];
static feature rows[5][3][W];
static struct {
  vec f1[25][14], b1[14], a1[14];
  vec f2[56][3], b2[3], a2[3];
  struct {vec f[108][3], b[3], a[3];} middle[4];
  vec f7[12][14], b7[14], a7[14];
  vec f8[56][3]; float bias;
} net;

byte *input(void){return rgba;}
void *weights(void){return &net;}
static inline int bound(int n,int m){return n<0?0:n>=m?m-1:n;}
static inline byte limit(float n){return n<0?0:n>255?255:(byte)(n+.5f);}
static inline vec prelu(vec x,vec a){return __builtin_elementwise_max(x,(vec){0})+a*__builtin_elementwise_min(x,(vec){0});}
static inline vec splat(float x){return (vec){x,x,x,x};}

static inline void expand(vec *v, const vec *bias, const vec *alpha){
  for(int j=0;j<14;j++) v[j]=prelu(v[j]+bias[j],alpha[j]);
}
static inline void accum(vec *sum,vec x,const vec *w){
  for(int j=0;j<3;j++)sum[j]+=x*w[j];
}
static inline void finish(feature *p,vec *sum,const vec *bias,const vec *alpha){
  for(int j=0;j<3;j++)p->v[j]=prelu(sum[j]+bias[j],alpha[j]);
}
static inline void start(int r,int w){
  for(int x=2;x<w+10;x++){
    vec v[14]={0}, sum[3]={0};
    for(int i=0;i<5;i++){
      float *line=y[(r-4+i)%5];
      for(int k=0;k<5;k++){
        vec s=splat(line[x+k-2]);
        for(int j=0;j<14;j++)v[j]+=s*net.f1[i*5+k][j];
      }
    }
    expand(v,net.b1,net.a1);
    for(int i=0;i<56;i++)accum(sum,splat(v[i/4][i%4]),net.f2[i]);
    finish(&rows[0][r%3][x],sum,net.b2,net.a2);
  }
}
static inline void middle(int r,int w,int layer){
  for(int x=3+layer;x<w+9-layer;x++){
    vec sum[3]={0};
    for(int i=0;i<3;i++){
      feature *line=rows[layer][(r-2+i)%3];
      for(int k=0;k<3;k++){
        feature *p=&line[x+k-1];
        for(int f=0;f<12;f++)accum(sum,splat(p->v[f/4][f%4]),net.middle[layer].f[(i*3+k)*12+f]);
      }
    }
    finish(&rows[layer+1][r%3][x],sum,net.middle[layer].b,net.middle[layer].a);
  }
}
static inline void display(int r,int w,int h){
  int sy=r-12;
  for(int x=0;x<w;x++){
    feature *p=&rows[4][r%3][x+PAD];
    vec v[14]={0}, sum[3]={0};
    for(int i=0;i<12;i++){
      vec a=splat(p->v[i/4][i%4]);
      for(int j=0;j<14;j++)v[j]+=a*net.f7[i][j];
    }
    expand(v,net.b7,net.a7);
    for(int i=0;i<56;i++)accum(sum,splat(v[i/4][i%4]),net.f8[i]);
    byte *a=&rgba[4*(sy*w+x)];
    // Flat skies and walls need no detail. Suppress the subpixel pattern
    // of the network in smooth areas, leaving edges at full strength.
    float lo=255,hi=0;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      byte *q=&rgba[4*(bound(sy+j,h)*w+bound(x+i,w))];
      float l=.299f*q[0]+.587f*q[1]+.114f*q[2];
      if(l<lo)lo=l;
      if(l>hi)hi=l;
    }
    float strength=hi-lo>14?1.f:(hi-lo)*(1.f/14);
    for(int dy=0;dy<3;dy++){
      int oy=4*w*(bound(sy+dy-1,h)-sy);
      for(int dx=0;dx<3;dx++){
        int ox=4*(bound(x+dx-1,w)-x),n=dy*3+dx;
        byte *result=&out[4*((sy*3+dy)*(w*3)+x*3+dx)];
        float color[3];
        for(int c=0;c<3;c++)color[c]=(4*a[c]+2*a[c+ox]+2*a[c+oy]+a[c+ox+oy])*(1.f/9);
        float base=.299f*color[0]+.587f*color[1]+.114f*color[2];
        float detail=strength*(255.f*(sum[n/4][n%4]+net.bias)-base);
        for(int c=0;c<3;c++)result[c]=limit(color[c]+detail);
        result[3]=255;
      }
    }
  }
}

byte *render(int w,int h){
  if(w<1||h<1||w>MAX||h>MAX)return 0;
  for(int r=0;r<h+2*PAD;r++){
    byte *line=&rgba[4*w*bound(r-PAD,h)];
    for(int x=0;x<w+2*PAD;x++){
      byte *p=line+4*bound(x-PAD,w);
      y[r%5][x]=(.299f*p[0]+.587f*p[1]+.114f*p[2])*(1.f/255);
    }
    if(r>=4)start(r,w);
    for(int l=0;l<4 && r>=6+2*l;l++)middle(r,w,l);
    if(r>=12)display(r,w,h);
  }
  return out;
}
