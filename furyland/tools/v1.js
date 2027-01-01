await p.click("[data-a=guest]");await sleep(2500);await shot('v0');await p.click("[data-a=play]");await wait(()=>fury.state==="play"&&!fury.busy);await sleep(1500);
console.log(await ev(()=>{const g=fury.game,m=g.me;return JSON.stringify({a:g.actors.length,gun:m.gun,tex:fury.world.T.alb.image.width,mem:fury.r.info.memory})}));await shot('v1');
