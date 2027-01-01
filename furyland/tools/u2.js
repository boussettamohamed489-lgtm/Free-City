await p.click("[data-a=guest]");await sleep(300);const g=async(n,f)=>{await ev(f);await sleep(1000);await shot(n)};
await g("v1",()=>fury.menu.passes());await g("v2",()=>fury.menu.tasks());await g("v3",()=>fury.menu.events());await g("v4",()=>fury.menu.account());await g("v5",()=>fury.menu.friends());await g("v6",()=>fury.menu.settings());
