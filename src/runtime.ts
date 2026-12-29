// Fixed-storage runtime embedded in each exported sketch. No project text enters this template.
export const runtime = String.raw`
struct Pocket {
  struct Body { float x=60,y=28,vx=0,vy=0; bool visible=false; };
  Body pilot, star;
  int score=0, lives=3, scene=0, cue=0, light=0;
  float counter=0, heading=90, volume=100, pitch=0, vars[16]={};
  uint32_t timerStart=0, durationMs=100;
  float cueVolume=100;
  static constexpr double rad=3.141592653589793/180.0;
  float bound(float v,float lo,float hi) { return v<lo?lo:v>hi?hi:v; }
  float safe(double v) { return !isfinite(v)?0:(v>1e9?1e9:v< -1e9?-1e9:v); }
  float quotient(double x,double y) { return y?safe(x/y):0; }
  float modulo(double x,double y) {
    if(!y) return 0;
    double m=fmod(x,y);
    return safe(m && ((x<0)!=(y<0))?m+y:m);
  }
  float signOf(double v) { return (v>0)-(v<0); }
  float trig(int fn,double x) {
    if(fn==2 && fabs(fmod(x,180.0))==90) return 0;
    return safe(fn==0?sin(x*rad):fn==1?cos(x*rad):tan(x*rad));
  }
  float pick(double x,double y) {
    double lo=fmin(x,y),hi=fmax(x,y);
    if(floor(lo)==lo && floor(hi)==hi) return safe(lo+roll(int(hi-lo)+1));
    return safe(lo+(roll(16777216)/16777216.0)*(hi-lo));
  }
  float wrap(double v) { return fmod(fmod(v,360.0)+540.0,360.0)-180.0; }
  void advance(float distance) {
    pilot.x=safe(pilot.x+sin(heading*rad)*distance);
    pilot.y=safe(pilot.y-cos(heading*rad)*distance);
  }
  void bounce() {
    if(pilot.x<=0||pilot.x>=120){pilot.vx=-pilot.vx;heading=-heading;}
    if(pilot.y<=0||pilot.y>=56){pilot.vy=-pilot.vy;heading=wrap(180-heading);}
  }
  void play(float hz,float seconds) {
    cueVolume=volume;
    cue=volume>0?int(bound(roundf(hz*powf(2,pitch/120)),100,8000)):-1;
    durationMs=uint32_t(bound(seconds,0.01f,5)*1000+0.5f);
  }
  bool hud=false, over=false;
  uint32_t frame=0, seed=17;
  uint8_t previous=0, keys=0;

  float clip(float value, float limit) { return value<0 ? 0 : value>limit ? limit : value; }
  bool down(int bit) { return keys & (1u<<bit); }
  bool pressed(int bit) { return down(bit) && !(previous & (1u<<bit)); }
  void bounds(Body &b) { b.x=clip(b.x,120); b.y=clip(b.y,56); }
  int roll(int n) { seed=seed*1664525u+1013904223u; return (seed>>8)%n; }
  void scatter(Body &b,bool top) {
    b.visible=true; b.x=roll(121); b.y=top ? (hud?10:0) : roll(57);
  }
  void place(Body &b,float x,float y) { b.visible=true; b.x=clip(x,120); b.y=clip(y,56); }
  void shift(Body &b,float x,float y) { b.x=safe(b.x+x); b.y=safe(b.y+y); }
  void velocity(Body &b,float x,float y) { b.vx=bound(x,-8,8); b.vy=bound(y,-8,8); }
  void steer(float x,float y) { shift(pilot,(down(1)-down(0))*x,(down(3)-down(2))*y); }

  // EVENTS

  void beginGame() {
    pilot.visible=true;
    onStart();
    bounds(pilot); bounds(star);
  }
  void step(uint8_t buttons) {
    if (over) return;
    ++frame; cue=0; keys=buttons;
    onFrame();
    previous=keys;
    if (over) return;
    shift(pilot,pilot.vx,pilot.vy);
    shift(star,star.vx,star.vy);
    bool missed=star.visible && star.y>56;
    bounds(pilot); bounds(star);
    if (pilot.visible && star.visible && fabs(pilot.x-star.x)<8 && fabs(pilot.y-star.y)<8)
      onHit();
    else if (missed) onMiss();
    bounds(pilot); bounds(star);
  }

#if PB_HANDHELD
  uint8_t pixels[1024]={};
  bool oled=false, playing=false;
  uint32_t stopAt=0;
  void stopSound() {
    if(playing) { digitalWrite(3,LOW); playing=false; }
  }
  const uint8_t pins[7]={26,27,28,29,0,1,2};
  bool send(uint8_t mode,const uint8_t *data,size_t n) {
    uint8_t packet[33];
    if(n>32) return false;
    packet[0]=mode; memcpy(packet+1,data,n);
    return i2c_write_timeout_us(i2c1,0x3c,packet,n+1,false,2000)==int(n+1);
  }
  void startDisplay() {
    i2c_init(i2c1,400000);
    for(int pin : {6,7}) { gpio_set_function(pin,GPIO_FUNC_I2C); gpio_pull_up(pin); }
    const uint8_t init[]={0xae,0xd5,0x80,0xa8,63,0xd3,0,0x40,0x8d,0x14,0x20,0,
      0xa1,0xc8,0xda,0x12,0x81,0x7f,0xd9,0xf1,0xdb,0x40,0xa4,0xa6,0xaf};
    oled=send(0,init,sizeof init);
  }
  void dot(int x,int y,bool ink=true) {
    if (unsigned(x)>=128 || unsigned(y)>=64) return;
    uint8_t &cell=pixels[(y/8)*128+x], mask=1u<<(y%8);
    if (ink) cell|=mask; else cell&=~mask;
  }
  template<typename T,size_t N>
  void bits(int x,int y,const T (&rows)[N],int width=8) {
    for (size_t j=0;j<N;++j) for (int i=0;i<width;++i)
      if (rows[j]&(1u<<(width-1-i))) dot(x+i,y+int(j));
  }
  void glyph(int x,int y,const char *s,int scale=1) {
    for (int j=0;j<5*scale;j++) for(int i=0;i<3*scale;i++)
      if ((s[j/scale]-'0')&(4>>(i/scale))) dot(x+i,y+j,scale==1);
  }
  void draw() {
    if (!oled) return;
    memset(pixels,0,sizeof pixels);
    if (scene==1) {
      for(int i=0;i<32;++i) dot((i*47+11)%127,11+(i*i*7+frame/10)%51);
      const uint8_t sparkle[]={2,7,2};
      const uint8_t points[][2]={{16,28},{82,16},{114,45},{49,44},{75,34}};
      for(auto &pt:points) bits(pt[0],pt[1],sparkle,3);
      const uint16_t planet[]={62,193,256,512,512,1024,1025,515,518,268,248};
      bits(94,20,planet,11);
      for(int i=0;i<18;i++){dot(90+i,29-i/2);dot(90+i,30-i/2);}
    }
    if (scene) for(int x=0;x<128;x++) {
      int h=0;
      for(int k : {17-abs(x-7),10-abs(x-22),14-abs(x-119),7-abs(x-106)})
        if(k>h) h=k;
      for(int y=64-h;y<64;++y) dot(x,y);
      if (!(x%2)) dot(x,66-h,false);
    }
    if (hud) {
      const uint8_t emblem[]={16,16,124,56,56,68}, heart[]={54,127,127,62,28,8};
      bits(2,1,emblem);
      const char *digits[]={"75557","26227","71747","71717","55711","74717","74757","71111","75757","75717"};
      glyph(11,2,digits[score/100]); glyph(15,2,digits[score/10%10]); glyph(19,2,digits[score%10]);
      for(int i=0;i<lives;++i) bits(120-8*i,2,heart,7);
    }
    if(star.visible) bits(star.x,star.y,art[1]);
    if(pilot.visible) bits(pilot.x,pilot.y,art[0]);
    if(over) {
      for(int y=21;y<43;++y) for(int x=22;x<106;++x) dot(x,y);
      const char *msg[]={"74657","25755","57755","74647","00000","75557","55552","74647","65655"};
      for(int i=0;i<9;++i) glyph(29+i*8,27,msg[i],2);
    }
    const uint8_t range[]={0x21,0,127,0x22,0,7};
    oled=send(0,range,sizeof range);
    for(size_t off=0;oled && off<sizeof pixels;off+=16) oled=send(0x40,pixels+off,16);
  }
#endif
  void display() {
    digitalWrite(17,!(light&1)); digitalWrite(16,!(light&2)); digitalWrite(25,!(light&4));
#if PB_HANDHELD
    if(cue<0) stopSound();
    if(cue>0) {
      analogWriteFreq(cue);
      analogWriteRange(1000);
      analogWrite(3,int(bound(cueVolume*5,1,500)));
      playing=true; stopAt=millis()+durationMs;
    }
    draw();
#endif
  }
  void begin() {
    Serial.begin(115200);
    for(int p : {17,16,25}) { pinMode(p,OUTPUT); digitalWrite(p,HIGH); }
#if PB_HANDHELD
    for(auto p:pins) pinMode(p,INPUT_PULLUP);
    startDisplay();
#endif
    beginGame(); display();
  }
  uint32_t nextFrame=0, lastReport=0;
  void poll() {
#if PB_HANDHELD
    if(playing && int32_t(millis()-stopAt)>=0) stopSound();
#endif
    uint32_t now=micros();
    if(Serial && uint32_t(now-lastReport)>=350000 && Serial.availableForWrite()>=34) {
      lastReport=now;
      Serial.println("PocketBlocks/XIAO-RP2040/1");
    }
    if(over || int32_t(now-nextFrame)<0) { delay(1); return; }
    nextFrame+=33333;
    if(int32_t(now-nextFrame)>=0) nextFrame=now+33333;
    uint8_t sample=0;
#if PB_HANDHELD
    for(int i=0;i<7;i++) if(!digitalRead(pins[i])) sample|=1u<<i;
#endif
    step(sample); display();
  }
};
static_assert(sizeof(Pocket)<=2048,"Game state exceeds 2 KiB");
Pocket game;
void setup() { game.begin(); game.nextFrame=micros()+33333; }
void loop() { game.poll(); }
`;
