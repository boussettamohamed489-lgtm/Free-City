await p.evaluate(require("fs").readFileSync("tools/fc.js","utf8"));await p.click("[data-a=guest]");await sleep(200);await p.click("[data-a=play]");await wait(()=>fury.state==="play"&&!fury.busy);const st=()=>ev(()=>{const i=fury.r.info.render;return i.calls+" calls "+(i.triangles/1000|0)+"k"});const run=(f,n=30)=>ev(([f,n])=>{const G=fury.game;fury.state="x";(new Function("G","me",f))(G,G.me);for(let i=0;i<n;i++)G.update(.05);fury.hud.update(.2);fury.state="play";fury.paused=true;return G.me.mode},[f,n]);const go=async(n,f,k)=>{console.log(n,await run(f,k));await ev(()=>{fury.paused=false});await sleep(900);await shot(n);console.log(await st())};
await ev(()=>{stage(-140,-165,["m4","awm"],0)});
await go("h1",'me.mode="chute";me.pos.set(-150,70,-120);G.cy=-2.4;G.cp=-.25',25);
await go("h2",'me.mode="foot";me.pos.set(350,-1,70);G.cy=2;G.I.my=1;G.cp=-.1',40);
await go("h3",'me.pos.set(-215,7,128+14);G.I.my=0;me.stance=2;me.swim=false;G.cy=.5;G.cp=-.05',30);
await go("h4",'me.stance=0;const c=G.cars.find(c=>c.type==="jeep"||c.c.n.includes("جيب"))||G.cars[0];me.pos.copy(c.pos);G.enter(me,c,0);G.I.my=1',50);
await go("h5",'G.I.my=0;G.leave(me);me.pos.y+=.1;G.crates.length||G.crate(me.pos.x+9,me.pos.z+9,5);G.crates[0].m.position.y=me.pos.y+9;G.cy=.78;G.cp=.1;G.boom(me.pos.clone().add({x:14,y:0,z:6}),5,0,null,"gren")',3);
