# Grand Auto Maroc

لعبة عالم مفتوح فوق خريطة المغرب الحقيقية، أونلاين حتى 18 لاعب فالغرفة.

- `npm i && npm run build` كيوجد الصفحة فـ `dist/`.
- `bash android/build.sh dist app.apk` كيجمعها فتطبيق أندرويد (`KS` و `KSP` ديال مفتاح التوقيع، ماشي فالمستودع).
- `t/` الخريطة: شوارع وبنايات، `src/` الكود، `people/` و `art/` و `data/` السكريبتات اللي صايبو الشخصيات والواجهات والخريطة.

الخرائط: © OpenStreetMap contributors, Overture Maps Foundation, Microsoft, Google Open Buildings (ODbL). الارتفاعات: Terrain Tiles.
أغلب ارتفاعات البنايات مقدّرة.

المطارات والقواعد العسكرية (`data/air.py`): المدارج والطرق والسياج من OpenStreetMap و Overture. الطيارات والهنگارات مصمّمين.
الأصوات (`voice/`): نموذج HADRA (أساسو Habibi-TTS، رخصة CC BY-NC-SA 4.0، ماشي للبيع) مع مقاطع من قاعدة DODa (CC BY 4.0).

## التحديثات
`android/release.py send dist live KS KSP` كيوقّع لائحة الملفات اللي تبدّلو فـ `live/`. ملي كتطلع لـ GitHub، التطبيق كيجيبها بوحدو. الرقم فـ `v.json` خاصو يزيد كل مرة.
التبديل فـ `android/` بوحدو هو اللي كيحتاج APK جديد.
