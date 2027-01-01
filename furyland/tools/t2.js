await p.click("[data-a=guest]");await sleep(500);await shot("w1");await ev(()=>{fury.play("solo")});await wait(()=>fury.state==="play"&&!fury.busy);await sleep(2000);await shot("w2");
