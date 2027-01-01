await p.click("[data-a=guest]");await sleep(300);const g=async(n,f)=>{await ev(f);await sleep(1300);await shot(n)};
await g("u1",()=>fury.menu.modes());await g("u2",()=>fury.menu.heroes());await g("u3",()=>fury.menu.guns("ar"));await g("u4",()=>fury.menu.skins());await g("u5",()=>fury.menu.shop("heroes"));await g("u6",()=>fury.menu.draw());
