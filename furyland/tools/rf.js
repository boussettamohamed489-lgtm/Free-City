await p.evaluate(require("fs").readFileSync("tools/fc.js","utf8"));await p.click("[data-a=guest]");await sleep(600);await shot("L0");await p.click("[data-a=play]");await wait(()=>fury.state==="play"&&!fury.busy);
console.log(await ev(()=>{stage(-140,-165,["m4"],0);const G=fury.game,me=G.me;const B=G.world.kitB||0;return typeof B}));
