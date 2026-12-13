import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View, Text, Pressable, StyleSheet, Dimensions, PanResponder,
  GestureResponderEvent, LayoutChangeEvent, StatusBar
} from "react-native";

type Bot = { id:number; x:number; y:number; hp:number; angle:number };
type Shot = { x:number; y:number; vx:number; vy:number; life:number; enemy:boolean };
const { width: SW, height: SH } = Dimensions.get("window");
const W = Math.max(SW, SH), H = Math.min(SW, SH);
const clamp = (v:number, a:number, b:number) => Math.max(a, Math.min(b, v));

export default function App() {
  const [screen, setScreen] = useState<"home"|"game"|"result">("home");
  const [nickname, setNickname] = useState("PLAYER");
  const [hp, setHp] = useState(100);
  const [alive, setAlive] = useState(12);
  const [seconds, setSeconds] = useState(0);
  const [score, setScore] = useState(0);
  const [zone, setZone] = useState(220);
  const [world, setWorld] = useState({w:W,h:H});
  const player = useRef({x:W/2,y:H/2,angle:0});
  const bots = useRef<Bot[]>([]);
  const shots = useRef<Shot[]>([]);
  const joystick = useRef({x:0,y:0});
  const firing = useRef(false);
  const frame = useRef<any>(null);
  const lastShot = useRef(0);
  const startedAt = useRef(0);
  const [drawTick, setDrawTick] = useState(0);

  const startGame = () => {
    player.current = {x:world.w/2,y:world.h/2,angle:0};
    bots.current = Array.from({length:11},(_,i)=>{
      const a = i/11*Math.PI*2, d = Math.min(world.w,world.h)*(.25+Math.random()*.2);
      return {id:i,x:world.w/2+Math.cos(a)*d,y:world.h/2+Math.sin(a)*d,hp:50,angle:a};
    });
    shots.current=[]; setHp(100);setAlive(12);setSeconds(0);setScore(0);
    setZone(Math.min(world.w,world.h)*.46);startedAt.current=Date.now();setScreen("game");
  };

  useEffect(()=>{
    if(screen!=="game") return;
    let aliveFlag=true;
    const step=()=>{
      if(!aliveFlag)return;
      const p=player.current, j=joystick.current;
      p.x=clamp(p.x+j.x*3,16,world.w-16);p.y=clamp(p.y+j.y*3,16,world.h-16);
      const targets=bots.current.filter(b=>b.hp>0);
      let target:Bot|undefined;
      if(targets.length){target=targets.reduce((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)<Math.hypot(b.x-p.x,b.y-p.y)?a:b);p.angle=Math.atan2(target.y-p.y,target.x-p.x);}
      const now=Date.now();
      if(firing.current&&target&&now-lastShot.current>260){
        shots.current.push({x:p.x+Math.cos(p.angle)*16,y:p.y+Math.sin(p.angle)*16,vx:Math.cos(p.angle)*8,vy:Math.sin(p.angle)*8,life:55,enemy:false});lastShot.current=now;
      }
      for(const b of bots.current){if(b.hp<=0)continue;const dx=p.x-b.x,dy=p.y-b.y,d=Math.hypot(dx,dy)||1;b.angle=Math.atan2(dy,dx);const move=d>130?1:d<75?-.4:.15;b.x=clamp(b.x+Math.cos(b.angle)*move,10,world.w-10);b.y=clamp(b.y+Math.sin(b.angle)*move,10,world.h-10);(b as any).cool=((b as any).cool||0)+16;if((b as any).cool>1150&&d<330){shots.current.push({x:b.x,y:b.y,vx:dx/d*5,vy:dy/d*5,life:65,enemy:true});(b as any).cool=0;}}
      for(const s of shots.current){s.x+=s.vx;s.y+=s.vy;s.life--;if(s.enemy){if(Math.hypot(s.x-p.x,s.y-p.y)<17){setHp(v=>Math.max(0,v-7));s.life=0;}}else{for(const b of bots.current){if(b.hp>0&&Math.hypot(s.x-b.x,s.y-b.y)<15){b.hp-=25;s.life=0;if(b.hp<=0)setScore(v=>v+1);break;}}}}
      shots.current=shots.current.filter(s=>s.life>0&&s.x>-10&&s.y>-10&&s.x<world.w+10&&s.y<world.h+10);
      const aliveBots=bots.current.filter(b=>b.hp>0).length;
      setAlive(aliveBots+1);setSeconds(Math.floor((Date.now()-startedAt.current)/1000));
      const radius=Math.max(75,Math.min(world.w,world.h)*.46-(Date.now()-startedAt.current)/1000*1.3);setZone(radius);
      const outside=Math.hypot(p.x-world.w/2,p.y-world.h/2)>radius;if(outside)setHp(v=>Math.max(0,v-.15));
      setDrawTick(v=>v+1);
      if(aliveBots===0||hp<=0){setScreen("result");return;}
      frame.current=setTimeout(step,33);
    };
    frame.current=setTimeout(step,33);
    return ()=>{aliveFlag=false;if(frame.current)clearTimeout(frame.current);};
  },[screen,world.w,world.h]);

  const joyPan=useMemo(()=>PanResponder.create({
    onStartShouldSetPanResponder:()=>true,onMoveShouldSetPanResponder:()=>true,
    onPanResponderMove:(_,g)=>{const max=44,dx=g.dx,dy=g.dy,len=Math.hypot(dx,dy)||1,k=Math.min(1,max/len);joystick.current={x:dx*k/max,y:dy*k/max};},
    onPanResponderRelease:()=>{joystick.current={x:0,y:0};},
    onPanResponderTerminate:()=>{joystick.current={x:0,y:0};}
  }),[]);
  const onLayout=(e:LayoutChangeEvent)=>{const {width,height}=e.nativeEvent.layout;setWorld({w:width,h:height});};
  const p=player.current;
  const fmt=(n:number)=>`${String(Math.floor(n/60)).padStart(2,"0")}:${String(n%60).padStart(2,"0")}`;

  return <View style={styles.root} onLayout={onLayout}><StatusBar hidden/>
    {screen==="home"&&<View style={styles.home}>
      <Text style={styles.logo}>SURVIVAL{"\n"}ARENA</Text>
      <Text style={styles.sub}>모바일 배틀로얄 프로토타입</Text>
      <View style={styles.card}><Text style={styles.cardTitle}>최후의 생존자가 되어라</Text><Text style={styles.copy}>가상 조이스틱으로 이동하고 공격 버튼으로 상대를 겨냥하세요. 안전 구역은 시간이 지날수록 좁아집니다.</Text></View>
      <Pressable style={styles.primary} onPress={startGame}><Text style={styles.primaryText}>게임 시작</Text></Pressable>
      <Text style={styles.note}>현재 버전: 봇과 대결하는 오프라인 시제품</Text>
    </View>}
    {screen==="game"&&<View style={styles.arena}>
      <View style={styles.hud}><Text style={styles.hudText}>생존 {alive}</Text><Text style={styles.hudText}>체력 {Math.ceil(hp)}</Text><Text style={styles.hudText}>{fmt(seconds)}</Text><Text style={styles.hudText}>처치 {score}</Text></View>
      <View style={[styles.zone,{width:zone*2,height:zone*2,left:world.w/2-zone,top:world.h/2-zone}]}/>
      {bots.current.map(b=>b.hp>0?<View key={b.id} style={[styles.bot,{left:b.x-10,top:b.y-10}]} />:null)}
      {shots.current.map((s,i)=><View key={i} style={[styles.bullet,{left:s.x-3,top:s.y-3,backgroundColor:s.enemy?"#ff9b83":"#ffe08a"}]}/>)}
      <View style={[styles.player,{left:p.x-12,top:p.y-12,transform:[{rotate:`${p.angle}rad`}]}]}><View style={styles.barrel}/></View>
      <View style={styles.joy} {...joyPan.panHandlers}><View style={styles.joyKnob}/></View>
      <Pressable style={styles.fire} onPressIn={()=>firing.current=true} onPressOut={()=>firing.current=false}><Text style={styles.fireText}>공격</Text></Pressable>
      <Text style={styles.safeText}>안전 구역 안에 머무르세요</Text>
    </View>}
    {screen==="result"&&<View style={styles.home}><Text style={styles.logo}>{hp>0&&alive===1?"WINNER":"GAME OVER"}</Text><Text style={styles.sub}>생존 시간 {fmt(seconds)} · 처치 {score}</Text><Pressable style={styles.primary} onPress={startGame}><Text style={styles.primaryText}>다시 플레이</Text></Pressable><Pressable style={styles.secondary} onPress={()=>setScreen("home")}><Text style={styles.secondaryText}>홈으로</Text></Pressable></View>}
  </View>;
}

const styles=StyleSheet.create({
 root:{flex:1,backgroundColor:"#0b1519"},home:{flex:1,alignItems:"center",justifyContent:"center",padding:24,backgroundColor:"#101f26"},
 logo:{fontSize:48,fontWeight:"900",letterSpacing:3,color:"#f3cf75",textAlign:"center",lineHeight:52},sub:{fontSize:16,color:"#d5e1df",marginTop:10,marginBottom:22},
 card:{maxWidth:430,width:"90%",padding:20,borderRadius:18,backgroundColor:"#1b3038",borderWidth:1,borderColor:"#45606a",marginBottom:22},cardTitle:{fontSize:20,fontWeight:"800",color:"white",textAlign:"center",marginBottom:8},copy:{fontSize:14,color:"#c2d1d1",textAlign:"center",lineHeight:22},
 primary:{backgroundColor:"#f3cf75",paddingHorizontal:42,paddingVertical:15,borderRadius:15,minWidth:210,alignItems:"center"},primaryText:{fontSize:18,fontWeight:"900",color:"#1a2528"},note:{color:"#8fa5a6",fontSize:12,marginTop:18},secondary:{padding:14,marginTop:10},secondaryText:{color:"white",fontWeight:"700"},
 arena:{flex:1,backgroundColor:"#315b48",overflow:"hidden"},hud:{position:"absolute",zIndex:20,top:10,left:12,right:12,flexDirection:"row",justifyContent:"space-between"},hudText:{color:"white",fontWeight:"900",backgroundColor:"#102027dd",paddingHorizontal:12,paddingVertical:8,borderRadius:12,overflow:"hidden"},
 zone:{position:"absolute",borderWidth:3,borderColor:"#f4d36a",borderRadius:999,backgroundColor:"#b6d88b12"},bot:{position:"absolute",width:20,height:20,borderRadius:10,backgroundColor:"#e97862",borderWidth:2,borderColor:"#ffe0ce"},bullet:{position:"absolute",width:7,height:7,borderRadius:4},player:{position:"absolute",width:24,height:24,borderRadius:12,backgroundColor:"#6dcfff",borderWidth:2,borderColor:"white",zIndex:5,alignItems:"flex-end",justifyContent:"center"},barrel:{width:16,height:6,backgroundColor:"#eafaff",marginRight:-12,borderRadius:3},
 joy:{position:"absolute",left:24,bottom:22,width:112,height:112,borderRadius:56,borderWidth:2,borderColor:"#ffffff88",backgroundColor:"#ffffff22",alignItems:"center",justifyContent:"center"},joyKnob:{width:48,height:48,borderRadius:24,backgroundColor:"#ffffff99",borderWidth:2,borderColor:"white"},
 fire:{position:"absolute",right:28,bottom:30,width:84,height:84,borderRadius:42,backgroundColor:"#e85d4d",borderWidth:2,borderColor:"white",alignItems:"center",justifyContent:"center"},fireText:{color:"white",fontSize:17,fontWeight:"900"},safeText:{position:"absolute",bottom:8,alignSelf:"center",color:"#e8f2d8",fontSize:11,fontWeight:"700"}
});