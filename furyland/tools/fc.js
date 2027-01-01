// stand at (x,z), look at yourself from a fixed place
window.stage=(x,z,guns,yaw=0)=>{const G=fury.game;fury.state="x";while(G.t<11)G.update(.05);if(G.me.mode==="plane")G.use();const me=G.me;me.mode="foot";me.pos.set(x,(me.ground=true,7),z);me.hp=200;G.kit(me,guns,1);G.cy=yaw;for(const a of G.actors)if(a!==me){a.ai.peace=true;a.safe=1e9}};
