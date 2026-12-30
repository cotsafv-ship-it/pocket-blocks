import {quarterWave,pitchScale} from "./model.ts";

const legacyMath=String.raw`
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
  void advance(Body &actor,float distance) {
    actor.x=safe(actor.x+sin(actor.heading*rad)*distance);
    actor.y=safe(actor.y-cos(actor.heading*rad)*distance);
  }
`;
const legacySound=String.raw`
  void play(float hz,float seconds) {
    cueVolume=volume;
    cue=volume>0?int(bound(roundf(hz*powf(2,pitch/120)),100,8000)):-1;
    durationMs=uint32_t(bound(seconds,0.01f,5)*1000+0.5f);
  }
`;
// Integer sketches use bounded 32-bit state and widen products before clamping.
// Only the host generates the quarter-wave and pitch tables.
const integerMath=String.raw`
  int32_t bound(int32_t v,int32_t lo,int32_t hi){return v<lo?lo:v>hi?hi:v;}
  int32_t safe(int64_t n){
    return n>1000000000?1000000000:n< -1000000000?-1000000000:int32_t(n);
  }
  int32_t quotient(int32_t x,int32_t y){return y?x/y:0;}
  int32_t modulo(int32_t x,int32_t y){
    if(!y)return 0;
    int32_t m=x%y;
    return m && ((x<0)!=(y<0))?m+y:m;
  }
  int32_t lowerOf(int32_t a,int32_t b){return a<b?a:b;}
  int32_t higherOf(int32_t a,int32_t b){return a>b?a:b;}
  int32_t pick(int32_t a,int32_t b){return lowerOf(a,b)+roll(1+magnitude(a-b));}
  int32_t magnitude(int32_t n){return n<0?-n:n;}
  int32_t signOf(int32_t n){return (n>0)-(n<0);}
  int32_t rootOf(int32_t x){
    int32_t lo=0,hi=31623;
    while(hi-lo>1){
      int32_t mid=(lo+hi)/2;
      if(mid*mid<=x)lo=mid;else hi=mid;
    }
    return lo;
  }
  int32_t powerOf(int32_t x,int32_t n){
    if(n<0)return x==1?1:x==-1?(n%2?-1:1):0;
    int32_t result=1;
    while(n){
      if(n&1)result=safe(int64_t(result)*x);
      n>>=1;
      if(n)x=safe(int64_t(x)*x);
    }
    return result;
  }
  int32_t wrap(int32_t n){return (n%360+540)%360-180;}
  int32_t component(int32_t angle,int32_t distance){
    static const uint16_t wave[]={${quarterWave.join(",")}};
    int a=(angle%360+360)%360;
    const int32_t scale=wave[lowerOf(a%180,180-a%180)];
    const int32_t signedDistance=a>=180?-distance:distance;
    if(distance==1||distance==-1)return scale>=16384?signedDistance:0;
    return int32_t(int64_t(signedDistance)*scale/32768);
  }
  void advance(Body &actor,int32_t distance){
    shift(actor,component(actor.heading,distance),-component(actor.heading+90,distance));
  }
`;
const integerSound=String.raw`
  void playMs(int32_t hz,int32_t ms){
    static const uint16_t scale[]={${pitchScale.join(",")}};
    const int p=pitch+360;
    int64_t scaled=int64_t(hz)*scale[p%120]*(1<<(p/120));
    cueVolume=volume;
    cue=volume>0?bound(safe((scaled+131072)/262144),100,8000):-1;
    durationMs=ms;
  }
  void play(int32_t hz,int32_t seconds){
    playMs(hz,bound(seconds,0,5)*1000+(seconds<=0?10:0));
  }
`;

// Fixed-storage runtime embedded in each exported sketch. No project text enters this template.
function makeRuntime(whole:boolean){
  const scalar=whole?"int32_t":"float";
  return String.raw`
struct Pocket {
  struct Body { ${scalar} x=60,y=28,vx=0,vy=0,heading=90; uint8_t tile=4; bool visible=false; };
  static constexpr int count=PB_COUNT;
  Body pilot, star, extra[6];
  Body& sprite(int i) { return i==0?pilot:i==1?star:extra[i-2]; }
  uint16_t saved[8]={};
  bool auxButton=false, dirty=false;
  void remember(int i,${scalar} x){
    uint16_t value=uint16_t(bound(x,0,65535));
    if(saved[i]!=value){saved[i]=value;dirty=true;}
  }
  uint8_t hits[8]={}, exits[8]={};
  int score=0, lives=3, scene=0, cue=0, light=0;
  ${scalar} counter=0, volume=100, pitch=0, vars[16]={};
  uint32_t timerStart=0, durationMs=100;
  ${scalar} cueVolume=100;
${whole?integerMath:legacyMath}  void bounce(Body &actor) {
    if(actor.x<=0||actor.x>=120){actor.vx=-actor.vx;actor.heading=-actor.heading;}
    if(actor.y<=0||actor.y>=56){actor.vy=-actor.vy;actor.heading=wrap(180-actor.heading);}
  }
${whole?integerSound:legacySound}  bool hud=false, scoreOnly=false, over=false;
  uint32_t frame=0, seed=17;
  uint8_t previous=0, keys=0;

  ${scalar} clip(${scalar} value, ${scalar} limit) { return value<0 ? 0 : value>limit ? limit : value; }
  bool down(int bit) { return keys & (1u<<bit); }
  bool pressed(int bit) { return down(bit) && !(previous & (1u<<bit)); }
  void bounds(Body &b) { b.x=clip(b.x,120); b.y=clip(b.y,56); }
  int roll(int n) { seed=seed*1664525u+1013904223u; return (seed>>8)%n; }
  void scatter(Body &b,bool top) {
    b.visible=true; b.x=roll(121); b.y=top ? (hud?10:0) : roll(57);
  }
  void place(Body &b,${scalar} x,${scalar} y) { b.visible=true; b.x=clip(x,120); b.y=clip(y,56); }
  void shift(Body &b,${scalar} x,${scalar} y) { b.x=safe(b.x+x); b.y=safe(b.y+y); }
  void velocity(Body &b,${scalar} x,${scalar} y) { b.vx=bound(x,-8,8); b.vy=bound(y,-8,8); }
  void steer(Body &actor,${scalar} x,${scalar} y) { shift(actor,(down(1)-down(0))*x,(down(3)-down(2))*y); }

  // Direction indices follow tileModes in the cartridge schema.
  bool overlap(const Body &a,const Body &b) {
    return a.visible && b.visible
      && (a.tile==2 || b.tile==3 || a.x<b.x+8)
      && (b.tile==2 || a.tile==3 || b.x<a.x+8)
      && (a.tile==0 || b.tile==1 || a.y<b.y+8)
      && (b.tile==0 || a.tile==1 || b.y<a.y+8);
  }

  // EVENTS

  void beginGame() {
    pilot.visible=true;
    onStart();
    for(int i=0;i<count;i++) bounds(sprite(i));
  }
  void step(uint8_t buttons) {
    if (over) return;
    ++frame; cue=0; keys=buttons;
    onFrame();
    previous=keys;
    if (over) return;
    for(int i=0;i<count;++i) {
      Body &a=sprite(i);
      shift(a,a.vx,a.vy);
      exits[i]=a.visible ? (a.y>56) | ((a.y<0)<<1) | ((a.x<0)<<2) | ((a.x>120)<<3) : 0;
      bounds(a);
      hits[i]=0;
    }
    for(int i=0;i<count;++i) for(int j=0;j<i;++j) {
      Body &a=sprite(i), &b=sprite(j);
      if(overlap(a,b)) {
        hits[i]|=1u<<j;
        hits[j]|=1u<<i;
      }
    }
    onContacts();
    for(int i=0;i<count;++i) bounds(sprite(i));
  }

#if PB_HANDHELD
  uint8_t pixels[1024]={};
  bool oled=false, playing=false;
  uint32_t stopAt=0;
  void stopSound() {
    if(playing) { digitalWrite(3,LOW); playing=false; }
  }
  static constexpr uint8_t pins[7]={26,27,28,29,0,1,2};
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
    if(scene==3) {
      const uint8_t moon[]={30,48,96,96,96,113,63,14}, sparkle[]={2,7,2};
      bits(94,6,moon);
      for(int i=0;i<16;++i){
        int x=(i*37+128-(frame/6)%128)%128,y=10+(i*i*7+i*11+19)%44;
        if((frame/12+i)%11==0) bits(x,y,sparkle,3);
        else dot(x,y);
      }
      for(int x=0;x<128;++x){
        int h=1+((x*13+x/5)%5==0?3:0)+(x%3==0?1:0);
        for(int y=64-h;y<64;++y) dot(x,y);
      }
    }
    if (scene==1||scene==2) for(int x=0;x<128;x++) {
      int h=0;
      for(int k : {17-abs(x-7),10-abs(x-22),14-abs(x-119),7-abs(x-106)})
        if(k>h) h=k;
      for(int y=64-h;y<64;++y) dot(x,y);
      if (!(x%2)) dot(x,66-h,false);
    }
    for(int i=0;i<count;++i) {
      Body &a=sprite(i);
      if(!a.visible)continue;
      int dx=a.tile==2?-8:a.tile==3?8:0;
      int dy=a.tile==0?-8:a.tile==1?8:0;
      for(int x=int(a.x),y=int(a.y);x>-8&&x<128&&y>-8&&y<64;x+=dx,y+=dy){
        bits(x,y,art[i]);
        if(!dx&&!dy)break;
      }
    }
    if (hud) {
      if(scoreOnly)for(int y=0;y<9;y++)for(int x=0;x<23;x++)dot(x,y,false);
      const uint8_t emblem[]={16,16,124,56,56,68}, heart[]={54,127,127,62,28,8};
      bits(2,1,emblem);
      const char *digits[]={"75557","26227","71747","71717","55711","74717","74757","71111","75757","75717"};
      glyph(11,2,digits[score/100]); glyph(15,2,digits[score/10%10]); glyph(19,2,digits[score%10]);
      if(!scoreOnly)for(int i=0;i<lives;++i) bits(120-8*i,2,heart,7);
    }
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
#if PB_SAVES
  // Use a tagged record in the emulated EEPROM only if the region is blank
  // or already contains our record. Never initialise unknown storage.
  bool writable=false;
  uint32_t changedAt=0;
  bool queued=false;
  void openSlots(){
    EEPROM.begin(4096);
    for(int i=24;i<4096;i++)if(EEPROM.read(i)!=255)return;
    bool blank=true;
    for(int i=0;i<24;i++)if(EEPROM.read(i)!=255)blank=false;
    if(!blank){
      const uint8_t tag[4]={80,66,83,1};
      for(int i=0;i<4;i++)if(EEPROM.read(i)!=tag[i])return;
      uint32_t sum=0;
      for(int i=0;i<16;i++)sum+=(i+1)*EEPROM.read(4+i);
      for(int i=0;i<4;i++)if(EEPROM.read(20+i)!=uint8_t(sum>>(8*i)))return;
      for(int i=0;i<8;i++)saved[i]=EEPROM.read(4+2*i)|(uint16_t(EEPROM.read(5+2*i))<<8);
    }
    writable=true;
  }
  void flushSlots(){
    static uint8_t writes=0;
    static uint32_t lastWrite=0;
    if(!dirty||!writable||writes>=4)return;
    uint32_t now=millis();
    if(!queued){queued=true;changedAt=now;return;}
    if(uint32_t(now-changedAt)<2000||(writes&&uint32_t(now-lastWrite)<60000))return;
    uint8_t bytes[24]={80,66,83,1};
    uint32_t sum=0;
    for(int i=0;i<16;i++){
      bytes[i+4]=uint8_t(saved[i/2]>>((i%2)*8));
      sum+=(i+1)*bytes[i+4];
    }
    for(int i=0;i<4;i++)bytes[i+20]=uint8_t(sum>>(8*i));
    bool different=false;
    for(int i=0;i<24;i++)if(EEPROM.read(i)!=bytes[i]){different=true;EEPROM.write(i,bytes[i]);}
    if(different){
      writes++;lastWrite=now;
      if(!EEPROM.commit()){writable=false;return;}
    }
    dirty=queued=false;
  }
#endif
  void begin() {
    Serial.begin(115200);
#if PB_SAVES
    openSlots();
#endif
#if PB_AUX
    pinMode(D9,INPUT_PULLUP);auxButton=!digitalRead(D9);
#endif
    for(int p : {17,16,25}) { pinMode(p,OUTPUT); digitalWrite(p,HIGH); }
#if PB_HANDHELD
    for(auto p:pins) pinMode(p,INPUT_PULLUP);
    startDisplay();
#endif
    beginGame(); display();
  }
  uint32_t nextFrame=0, lastReport=0;
  uint32_t worstFrame=0,lateFrames=0;
  void poll() {
#if PB_SAVES
    flushSlots();
#endif
#if PB_HANDHELD
    if(playing && int32_t(millis()-stopAt)>=0) stopSound();
#endif
    uint32_t now=micros();
    if(Serial && uint32_t(now-lastReport)>=350000 && Serial.availableForWrite()>=34) {
      lastReport=now;
      Serial.println("PocketBlocks/XIAO-RP2040/1");
      if(Serial.availableForWrite()>=56){
        Serial.print("max_us=");Serial.print(worstFrame);
        Serial.print(" over_budget=");Serial.println(lateFrames);
      }
    }
#if PB_HANDHELD
    if(over && !digitalRead(pins[6])) {
      stopSound();
      const bool ready=oled;
#if PB_SAVES
      const bool canWrite=writable,pending=dirty;
      uint16_t slots[8];memcpy(slots,saved,sizeof saved);
#endif
      *this=Pocket{};
#if PB_SAVES
      writable=canWrite;dirty=pending;memcpy(saved,slots,sizeof saved);
#endif
      oled=ready;
      beginGame(); display();
      nextFrame=micros()+33333;
      return;
    }
#endif
    if(over || int32_t(now-nextFrame)<0) { delay(1); return; }
    nextFrame+=33333;
    if(int32_t(now-nextFrame)>=0) nextFrame=now+33333;
    uint8_t sample=0;
#if PB_HANDHELD
    for(int i=0;i<7;i++) if(!digitalRead(pins[i])) sample|=1u<<i;
#endif
#if PB_AUX
    auxButton=!digitalRead(D9);
#endif
    const uint32_t started=micros();
    step(sample); display();
    const uint32_t duration=micros()-started;
    if(duration>worstFrame)worstFrame=duration;
    if(duration>33333)lateFrames++;
  }
};
static_assert(sizeof(Pocket)<=2048,"Game state exceeds 2 KiB");
Pocket game;
void setup() { game.begin(); game.nextFrame=micros()+33333; }
void loop() { game.poll(); }
`;
}
export const runtime=makeRuntime(false);
export const integerRuntime=makeRuntime(true);
