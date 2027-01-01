# فيوري لاند · Furyland

لعبة معركة ملكية ثلاثية الأبعاد تعمل في المتصفح. جزيرة واحدة فيها 22 منطقة، و20 مقاتلًا، و51 سلاحًا، و10 مركبات.

- `src/` الشيفرة، `assets/` الخامات والأصوات والمقاتلون، `people/` سكربتات بناء المقاتلين، `tools/` أدوات المعاينة والفحص.
- البناء: `npm install` ثم `npm run build`. الناتج في `dist/`، ونسخة جاهزة منه في `docs/` في جذر المستودع.
- أندرويد: `android/build.sh` يضع `docs/` داخل تطبيق. ملف التوقيع غير محفوظ هنا.
- رابط ديسكورد: ضعه في `src/config.js`.
- اللعب عبر الإنترنت: اتصال مباشر بين اللاعبين (WebRTC) عبر خادم PeerJS العام، ولا يحتاج خادمًا خاصًا.
- الحسابات محفوظة على جهاز اللاعب، وتُنقل برمز.

## Credits

three.js (MIT), PeerJS (MIT), ez-tree (MIT) for the trees, ambientCG surfaces (CC0), MakeHuman bodies, clothes and hair (CC0), Quaternius animations (CC0), Cairo typeface (OFL), sounds and lobby music from @netforge/asset-library-files (CC0).
The island, buildings, vehicles, weapons, menus and all code were made for this game. It is not affiliated with any other game.
