// الطائرات: بيانات حقيقية تقريبية + نماذج ثلاثية الأبعاد تبنى بالكود
// fus: [z من الأنف, نصف العرض, نصف الارتفاع, إزاحة y, شكل المقطع] بالمتر
'use strict';
const US = { ir: 'AIM-9X', rad: 'AIM-120D', agm: 'AGM-65', bomb: 'GBU-31' }, RU = { ir: 'R-74M', rad: 'R-77', agm: 'Kh-38', bomb: 'KAB-500' };
const JETS = {
  f35: { name: 'F-35A Lightning II', ar: 'شبحية: ما يكشفها إلا مقلاع داوود', L: 15.7, span: 10.7, mass: 19500, S: 42.7, ab: 191, mil: 125, vsl: 340, g: 9, roll: 3.6, rcs: .22, gun: ['GAU-22/A عيار 25', 181, 55, 13], w: { ...US, agm: 'GBU-53/B' }, load: [2, 4, 2, 2], col: ['#5d6369', '#555b61', '#686e74'], gold: 1,
    fus: [[0, .03, .02, 0, 1.6], [.8, .42, .26, 0, 1.6], [2.4, .85, .6, .05, 1.6], [4.2, 1.35, .85, .05, 1.8], [6, 1.75, .95, 0, 2.4], [9, 1.85, .95, 0, 2.4], [12, 1.45, .8, 0, 2.2], [13.6, .85, .68, 0, 2], [14.2, .7, .62, 0, 2]],
    surf: [[[1.4, .12, 5.6, 7], [2, .1, 6.9, 5.4], [5.35, 0, 9.6, 1.5]], [[1.1, 0, 11.4, 2.9], [3.4, 0, 13.4, 1.3]]], fins: [[1.15, .6, 10.7, 3.1, 2.5, 13, 1.35, 22]], canopy: [4.1, 1.75, .5, .62, .55], intake: [[1.35, -.02, 4.5, 4, .42, .62]], eng: [[0, 0, 14.2, .62]] },
  f16: { name: 'F-16C Block 72', ar: 'مقاتلة خفيفة رشيقة', L: 15, span: 10, mass: 12200, S: 27.9, ab: 131, mil: 79, vsl: 410, g: 9, roll: 4.8, rcs: .75, gun: ['M61A1 عيار 20', 511, 100, 9], w: US, load: [4, 4, 4, 2], col: ['#767d83', '#5a6168', '#83898e'], gold: 1,
    fus: [[0, .02, .02, .02, 2], [.7, .2, .19, .01, 2], [2.2, .47, .47, .02, 2], [3.8, .62, .74, .02, 2], [6, .85, .85, 0, 2.2], [8.5, 1, .8, 0, 2.3], [11.5, .85, .74, .03, 2.1], [13.4, .6, .62, .04, 2], [14, .56, .58, .04, 2]],
    surf: [[[.5, .1, 4.4, 8], [1, .1, 6.7, 4.7], [4.75, .05, 9.75, 1.15]], [[.8, -.1, 11.7, 2.7], [2.8, -.28, 13.4, 1.05]]], fins: [[0, .65, 9.7, 4.3, 3.05, 12.9, 1.5, 0], [.55, -.55, 10.9, 1.3, -.8, 11.3, .8, -22]], canopy: [3.9, 1.95, .47, .68, .6], intake: [[0, -.78, 4.5, 4.6, .62, .42]], eng: [[0, .04, 14, .55]], tipMsl: 1 },
  f22: { name: 'F-22A Raptor', ar: 'شبحية للتفوق الجوي: ما يكشفها إلا مقلاع داوود', L: 18.9, span: 13.6, mass: 25000, S: 78, ab: 312, mil: 232, vsl: 415, g: 9, roll: 4.3, rcs: .18, gun: ['M61A2 عيار 20', 480, 100, 9], w: { ...US, agm: 'GBU-53/B' }, load: [2, 6, 0, 2], col: ['#6b7177', '#555b60', '#777d82'], gold: 1,
    fus: [[0, .03, .02, 0, 1.5], [1, .48, .28, 0, 1.5], [3, .95, .7, .05, 1.6], [5.4, 1.5, .9, .05, 2], [7.5, 2.1, .95, 0, 2.8], [11, 2.2, .92, 0, 3], [14.5, 1.95, .75, 0, 3], [16.6, 1.5, .5, 0, 3.4], [17.2, 1.4, .42, 0, 3.4]],
    surf: [[[1.7, .15, 6.4, 9], [2.1, .13, 7.8, 7], [6.8, 0, 12.1, 1.7]], [[1.8, 0, 14.3, 3.8], [4.4, 0, 16.4, 1.6]]], fins: [[1.75, .6, 12.2, 4, 2.7, 14.4, 1.9, 28]], canopy: [4.9, 2, .52, .72, .6], intake: [[1.6, .02, 5.2, 4, .55, .62]], eng: [[.75, 0, 17.2, .55, 1], [-.75, 0, 17.2, .55, 1]] },
  f15: { name: 'F-15EX Eagle II', ar: 'ثقيلة بأكبر حمولة صواريخ', L: 19.4, span: 13, mass: 24000, S: 56.5, ab: 262, mil: 158, vsl: 412, g: 9, roll: 3.8, rcs: 1.25, gun: ['M61A1 عيار 20', 500, 100, 9], w: US, load: [4, 8, 4, 4], col: ['#535a60', '#454b51', '#5d646a'],
    fus: [[0, .03, .03, -.05, 2], [1, .32, .32, -.03, 2], [3, .65, .68, 0, 2], [5, .8, .95, .08, 2], [7.4, 1, .95, .05, 2.4], [10, 1.75, .75, 0, 3.4], [14, 1.8, .65, 0, 3.6], [16.5, 1.6, .55, 0, 3], [17.3, 1.35, .45, 0, 3]],
    surf: [[[1.6, .42, 7.8, 7], [2, .42, 8.6, 6.1], [6.5, .3, 12.9, 1.7]], [[1.9, .05, 14.6, 3.6], [4.3, .05, 17, 1.7]]], fins: [[1.85, .5, 13.3, 3.4, 3.3, 16.1, 1.1, 0]], canopy: [4.7, 2.3, .55, .85, .75], intake: [[1.35, -.05, 5.7, 5.5, .5, .85]], eng: [[.78, 0, 17.2, .6], [-.78, 0, 17.2, .6]] },
  f18: { name: 'F/A-18E Super Hornet', ar: 'بحرية متعددة المهام', L: 18.3, span: 13.6, mass: 19500, S: 46.5, ab: 196, mil: 116, vsl: 375, g: 7.6, roll: 4, rcs: .8, gun: ['M61A2 عيار 20', 412, 100, 9], w: US, load: [4, 6, 4, 3], col: ['#7c8388', '#6d7479', '#888f94'],
    fus: [[0, .02, .02, -.05, 2], [1, .3, .3, -.03, 2], [3, .6, .7, 0, 2], [5.2, .75, .9, .08, 2], [8, 1.05, .9, .05, 2.4], [11, 1.4, .8, 0, 3], [14.5, 1.35, .7, 0, 3], [16.6, 1.15, .52, 0, 2.6], [17.2, 1.05, .45, 0, 2.6]],
    surf: [[[.7, .32, 3.8, 10], [1.65, .3, 6.2, 6], [2.1, .28, 8.4, 4.6], [6.75, .12, 10.6, 1.9]], [[1.3, -.05, 14, 3], [3.6, -.1, 16.3, 1.5]]], fins: [[1.15, .55, 11.2, 3.1, 2.75, 13.7, 1.3, 20]], canopy: [4.4, 1.95, .5, .78, .72], intake: [[1.2, -.32, 7.4, 4, .45, .5]], eng: [[.55, 0, 17.1, .52], [-.55, 0, 17.1, .52]], tipMsl: 1 },
  a10: { name: 'A-10C Thunderbolt II', ar: 'مدمرة الدبابات', L: 16.3, span: 17.5, mass: 15000, S: 47, ab: 81, mil: 81, vsl: 205, g: 7, roll: 2.3, rcs: 1.2, hp: 170, gun: ['GAU-8/A عيار 30', 1174, 65, 26], w: US, load: [2, 0, 6, 6], col: ['#5f666a', '#54595d', '#6a7074'],
    fus: [[0, .15, .15, -.2, 2], [.4, .42, .5, -.15, 2], [2, .65, .85, 0, 2.2], [4, .68, 1, .08, 2.3], [8, .65, .85, .05, 2.4], [12, .5, .62, .15, 2.2], [15, .25, .35, .25, 2], [16, .06, .1, .3, 2]],
    surf: [[[.5, -.55, 5.9, 3.05], [2.9, -.55, 5.9, 3.05], [8.7, .15, 6.6, 2]], [[.2, .3, 13.6, 2.1], [2.85, .3, 13.7, 2]]], fins: [[2.85, -.35, 13.1, 2.7, 2.7, 13.7, 1.7, 0]], canopy: [2.9, 1.5, .5, .75, .72], intake: [], eng: [[1.35, 1.15, 11.6, .5, 0, 3.2], [-1.35, 1.15, 11.6, .5, 0, 3.2]], noAB: 1 },
  su35: { name: 'Su-35S Flanker-E', ar: 'مناورة خارقة بدفع موجّه', L: 21.9, span: 15.3, mass: 25500, S: 62, ab: 284, mil: 172, vsl: 390, g: 9, roll: 3.9, aoa: 38, rcs: 1.1, gun: ['GSh-30-1 عيار 30', 150, 25, 24], w: RU, load: [4, 6, 4, 3], col: ['#5d7080', '#3f4e5b', '#7c8d99'],
    fus: [[0, .03, .03, -.35, 2], [1.2, .38, .38, -.3, 2], [3.4, .75, .8, -.12, 2], [5.5, .85, 1, .05, 2], [8, .95, .85, .1, 2.1], [11, 1.5, .55, .12, 2.6], [15, 1.4, .42, .1, 2.6], [18.5, .55, .4, .08, 2], [20.5, .28, .28, .08, 2], [21.6, .08, .08, .08, 2]],
    surf: [[[.6, .12, 5.6, 12.5], [1.6, .12, 7.4, 9.6], [2.2, .12, 9.4, 6.7], [7.4, .1, 14.6, 1.9]], [[2.1, -.05, 16.3, 3.6], [4.9, -.05, 18.8, 1.6]]], fins: [[2.15, .1, 13.8, 4, 3.5, 16.7, 1.7, 0]], canopy: [5.1, 2, .52, .82, .75], intake: [[1.25, -.72, 8, 9.5, .55, .62]], eng: [[1.25, -.42, 19.2, .6], [-1.25, -.42, 19.2, .6]], tipMsl: 1 },
  su57: { name: 'Su-57 Felon', ar: 'المقاتلة الروسية الثقيلة', L: 20.1, span: 14.1, mass: 26000, S: 78.8, ab: 294, mil: 186, vsl: 400, g: 9, roll: 4.1, aoa: 36, rcs: .32, gun: ['GSh-30-1 عيار 30', 150, 25, 24], w: { ...RU, rad: 'R-77M' }, load: [2, 4, 2, 2], col: ['#7f8a93', '#4a545c', '#aab3b8'],
    fus: [[0, .03, .02, -.1, 1.6], [1, .42, .3, -.08, 1.6], [3.2, .88, .75, .02, 1.7], [5.4, 1.05, .95, .08, 1.9], [8, 1.2, .8, .08, 2.2], [11.5, 1.5, .5, .08, 2.6], [15.5, 1.1, .42, .08, 2.4], [18.4, .4, .28, .08, 2], [19.8, .06, .08, .08, 2]],
    surf: [[[.8, .1, 5.2, 12.4], [2, .1, 6.8, 10.3], [2.5, .08, 9.1, 7.2], [6.9, .04, 14, 1.8]], [[2, 0, 15.5, 3.6], [4.8, 0, 18, 1.6]]], fins: [[1.95, .25, 14.1, 3, 2.3, 16, 1.6, 26]], canopy: [4.8, 1.9, .52, .75, .7], intake: [[1.5, -.5, 7.6, 9, .6, .5]], eng: [[1.5, -.28, 18.3, .58], [-1.5, -.28, 18.3, .58]] },
  mig29: { name: 'MiG-29SMT Fulcrum', ar: 'اعتراضية سريعة قريبة المدى', L: 17.3, span: 11.4, mass: 15300, S: 38, ab: 163, mil: 100, vsl: 415, g: 9, roll: 4, rcs: .95, gun: ['GSh-30-1 عيار 30', 150, 25, 24], w: { ...RU, ir: 'R-73', agm: 'Kh-29' }, load: [4, 2, 2, 2], col: ['#76806f', '#565f52', '#8d958a'],
    fus: [[0, .02, .02, -.25, 2], [1, .32, .32, -.2, 2], [2.9, .62, .68, -.05, 2], [4.8, .72, .88, .08, 2], [7, .82, .78, .1, 2.1], [10, 1.25, .5, .1, 2.6], [13.5, 1.1, .4, .08, 2.6], [15.8, .4, .25, .05, 2], [16.4, .2, .15, .05, 2]],
    surf: [[[.6, .1, 4.4, 10], [1.5, .1, 6.6, 7], [1.9, .08, 7.8, 5.5], [5.6, -.05, 10.9, 1.6]], [[1.7, 0, 13.2, 2.9], [3.8, 0, 15.6, 1.3]]], fins: [[1.7, .1, 10.8, 3.6, 2.9, 13.4, 1.3, 6]], canopy: [4.2, 1.75, .48, .75, .7], intake: [[1.02, -.6, 6.2, 8, .46, .5]], eng: [[1.02, -.32, 15.9, .52], [-1.02, -.32, 15.9, .52]] },
  typhoon: { name: 'Eurofighter Typhoon', ar: 'أوروبية بجناح دلتا', L: 15.96, span: 10.95, mass: 15500, S: 51.2, ab: 180, mil: 120, vsl: 420, g: 9, roll: 4.4, rcs: .55, gun: ['BK-27 عيار 27', 150, 28, 19], w: { ir: 'IRIS-T', rad: 'AIM-120C', agm: 'Brimstone', bomb: 'Paveway IV' }, load: [4, 4, 6, 4], col: ['#858c91', '#7a8186', '#91979b'],
    fus: [[0, .02, .02, .05, 2], [.9, .28, .28, .04, 2], [2.8, .58, .65, .05, 2], [4.6, .68, .92, .05, 2], [7, .95, .95, 0, 2.6], [10, 1.15, .85, 0, 2.8], [13, 1.05, .7, 0, 2.6], [14.6, .9, .5, 0, 2.4]],
    surf: [[[.8, -.35, 6, 8.6], [1.2, -.35, 6.6, 7.9], [5.4, -.45, 12.2, 1.6]], [[.55, .22, 2.4, 1.7], [2.05, .02, 4, .6]]], fins: [[0, .8, 9.2, 4.8, 3.1, 13, 1.6, 0]], canopy: [4.1, 1.8, .48, .78, .68], intake: [[0, -.92, 5, 5, .85, .45]], eng: [[.47, -.05, 14.6, .45], [-.47, -.05, 14.6, .45]], tipPod: 1 },
  rafale: { name: 'Dassault Rafale F5', ar: 'فرنسية متطورة ضد الدفاعات', L: 15.3, span: 10.9, mass: 14500, S: 45.7, ab: 150, mil: 100, vsl: 385, g: 9, roll: 4.5, rcs: .55, gun: ['30M791 عيار 30', 125, 42, 24], w: { ir: 'MICA IR', rad: 'MICA EM', agm: 'AASM', bomb: 'GBU-24' }, load: [4, 4, 4, 3], col: ['#6a7076', '#5d6368', '#757b80'],
    fus: [[0, .02, .02, -.05, 2], [.9, .3, .3, -.03, 2], [2.7, .6, .65, .02, 2], [4.4, .7, .9, .05, 2], [6.5, 1, .95, 0, 2.1], [9.5, 1.15, .82, 0, 2.4], [12.5, 1, .65, 0, 2.4], [14.2, .88, .5, 0, 2.4]],
    surf: [[[.8, 0, 5.6, 8], [1.15, 0, 6.2, 7.2], [5.35, -.08, 11.3, 1.6]], [[.85, .4, 4.3, 1.9], [2.6, .42, 5.8, .75]]], fins: [[0, .75, 8.6, 4.5, 3, 12.3, 1.5, 0]], canopy: [4, 1.7, .47, .75, .68], intake: [[.95, -.38, 5, 4, .42, .48]], eng: [[.45, 0, 14.2, .43], [-.45, 0, 14.2, .43]], tipMsl: 1 },
  j20: { name: 'J-20 Mighty Dragon', ar: 'صينية بعيدة المدى', L: 21.2, span: 13, mass: 27000, S: 73, ab: 290, mil: 180, vsl: 400, g: 9, roll: 3.7, rcs: .28, gun: null, w: { ir: 'PL-10', rad: 'PL-12', agm: 'KD-88', bomb: 'LS-6' }, load: [2, 6, 2, 2], col: ['#474e54', '#3d4449', '#535a60'], gold: 1,
    fus: [[0, .03, .02, 0, 1.6], [1.1, .46, .3, 0, 1.6], [3.4, .95, .75, .05, 1.7], [6, 1.4, .95, .05, 2], [8.5, 1.8, .95, 0, 2.7], [13, 1.85, .88, 0, 2.8], [17, 1.55, .72, 0, 2.6], [19.4, 1.25, .5, 0, 2.6]],
    surf: [[[1.6, .1, 9, 9.4], [2, .08, 10, 8.3], [6.4, -.05, 15.3, 1.9]], [[1.55, .42, 6.6, 2.9], [3.8, .72, 8.9, 1.2]]], fins: [[1.45, .6, 15.4, 3.2, 2.2, 17.5, 1.6, 24], [1.3, -.45, 16, 2.6, -1, 17, 1.4, -24]], canopy: [5.3, 2.1, .55, .78, .68], intake: [[1.5, -.05, 6.2, 4, .5, .65]], eng: [[.68, 0, 19.4, .58], [-.68, 0, 19.4, .58]] },
};
Object.assign(JETS.f35, { ext: { lr: ['AIM-260A', 2], arm: ['AGM-88G', 2] } });
Object.assign(JETS.f16, { ext: { lr: [0, 0], arm: ['AGM-88E', 2] } });
Object.assign(JETS.f22, { ext: { lr: ['AIM-260A', 2], arm: ['AGM-88G', 2] } });
Object.assign(JETS.f15, { ext: { lr: ['AIM-260A', 4], arm: [0, 0] } });
Object.assign(JETS.f18, { ext: { lr: ['AIM-174B', 2], arm: ['AGM-88E', 2] } });
Object.assign(JETS.a10, { ext: { lr: [0, 0], arm: [0, 0] } });
Object.assign(JETS.su35, { ext: { lr: ['R-37M', 2], arm: ['Kh-31P', 2] } });
Object.assign(JETS.su57, { ext: { lr: ['R-37M', 2], arm: ['Kh-58U', 2] } });
Object.assign(JETS.mig29, { ext: { lr: [0, 0], arm: ['Kh-31P', 1] } });
Object.assign(JETS.typhoon, { ext: { lr: ['Meteor', 4], arm: [0, 0] } });
Object.assign(JETS.rafale, { ext: { lr: ['Meteor', 2], arm: ['RJ10', 2] } });
Object.assign(JETS.j20, { ext: { lr: ['PL-15', 4], arm: ['YJ-91', 2] } });
{ // الستينات والسبعينات: محركات تدخن، عدادات عقارب، وصواريخ جيلها
  const w = (ir, rad, agm, bomb) => ({ ir, rad, agm, bomb });
  JETS.f4 = { name: 'F-4J Phantom II', ar: 'أسطورة الستينات (1960): محركين بدخان أسود وحمولة ثقيلة', L: 19.2, span: 11.7, mass: 18800, S: 49.2, ab: 159, mil: 106, vsl: 385, g: 7, roll: 3.3, rcs: 1.3, gun: ['SUU-23 عيار 20', 600, 100, 9], w: w('AIM-9G', 'AIM-7E', 'AGM-12', 'Mk 84'), load: [4, 4, 2, 4], ext: { lr: [0, 0], arm: ['AGM-45', 2] }, smk: 1, old: 1 };
  JETS.mig21 = { name: 'MiG-21bis Fishbed', ar: 'صاروخ بجناح دلتا من الستينات: صغيرة وسريعة وصعب تشوفها', L: 15.8, span: 7.15, mass: 8700, S: 23, ab: 84, mil: 44, vsl: 375, g: 8, roll: 4.3, rcs: .85, gun: ['GSh-23L عيار 23', 200, 55, 13], w: w('R-60M', 'R-3R', 'Kh-66', 'FAB-500'), load: [4, 2, 1, 2], ext: { lr: [0, 0], arm: [0, 0] }, smk: 1, old: 1 };
  JETS.mirage3 = { name: 'Mirage IIIE', ar: 'فرنسية كلاسيكية (1961): دلتا خفيفة وسريعة', L: 15, span: 8.7, mass: 9100, S: 35, ab: 78, mil: 46, vsl: 386, g: 7.5, roll: 4.5, rcs: .95, gun: ['DEFA 552 عيار 30', 250, 40, 18], w: w('R.550 Magic', 'R.530', 'AS-30', 'SAMP 400'), load: [2, 2, 1, 2], ext: { lr: [0, 0], arm: ['AS.37', 1] }, old: 1 };
}
{ // نسخ إضافية على صور اللاعب، بترتيب القائمة
  const o = { ...JETS }; for (const k in o) delete JETS[k];
  JETS.x77 = { name: 'X-77 Wraith', ar: 'الطيف: ما يكشفها أي رادار ولا طيار، وتطلق موجة كهرومغناطيسية تعطّل المنظومات', L: 19.9, span: 17.8, mass: 21000, S: 92, ab: 330, mil: 245, vsl: 430, g: 9, roll: 4.5, aoa: 34, rcs: .02, hp: 130, gun: ['ليزر نبضي عيار 30', 400, 60, 15], w: { ir: 'AIM-9X', rad: 'AIM-120D', agm: 'GBU-53/B', bomb: 'GBU-31' }, load: [8, 10, 12, 6], ext: { lr: ['AIM-260A', 6], arm: ['AGM-88G', 6] }, unseen: 1, emp: 1, auto: 4, guard: 4, blue: 1, gold: 1 };
  for (const k in o) { JETS[k] = o[k]; if (k == 'f22') JETS.f22x = { ...o.f22, name: 'F-22X Raptor', ar: 'رابتر معدّلة: سحابة تخفي تفجر الصواريخ، و4 صواريخ تصيد المنظومات لحالها', cloak: 1, auto: 4 }; if (k == 'f15') JETS.f15x = { ...o.f15, name: 'F-15X Titan', ar: 'مدرعة ثقيلة: 4 صواريخ تصيد القبة ومقلاع داوود، و2 تعترض الصواريخ، كلها لحالها', ab: 330, mil: 205, vsl: 420, roll: 4.4, hp: 170, auto: 4, hunt: ['sling', 'dome'], guard: 2 }; if (k == 'f16') JETS.f16b = { ...o.f16, name: 'F-16C Block 52', ar: 'النسخة الأقدم: أخف وبرادار أضعف', mass: 11900, ab: 129, rcs: .85, w: { ...US, rad: 'AIM-120C' }, load: [4, 4, 4, 3], ext: { lr: [0, 0], arm: ['AGM-88C', 2] } }; if (k == 'j20') JETS.j25 = { ...o.j20, name: 'J-25', ar: 'ثقيلة بلا أجنحة أمامية', L: 22.4, span: 13.8, mass: 28500, S: 82, ab: 320, mil: 210, vsl: 425, roll: 3.9, rcs: .2, load: [2, 6, 3, 2], ext: { lr: ['PL-17', 4], arm: [0, 0] } }; }
  for (const k in JETS) { const J = JETS[k]; J.bays = J.rcs < .4; J.stealth = k == 'f35' || k == 'f22' || k == 'f22x' || k == 'x77'; if (!J.stealth) J.rcs = Math.max(J.rcs, .8); } // الشبحيتان فقط: F-35 وF-22
  // عدد محدود من الصواريخ: حراري وراداري وجو-أرض فقط
  for (const k in JETS) { const J = JETS[k]; J.load = [J.load[0], J.load[1] + Math.ceil(J.ext.lr[1] / 2), Math.max(4, J.load[2])]; J.ext = { lr: [0, 0], arm: [0, 0] }; }
  JETS.f35.gold = JETS.j20.gold = JETS.j25.gold = JETS.f16.gold = JETS.f16b.gold = 0;
}
{ // القاذفة النووية أول القائمة، والدرونات لوضع الدرون فقط
  const o = { ...JETS }; for (const k in o) delete JETS[k];
  JETS.b21 = { name: 'B-21X Raider', ar: 'قاذفة شبحية تحمل قنبلتين نوويتين. قنبلة وحدة على المدينة وتنتصر', L: 21, span: 32, mass: 60000, S: 300, ab: 330, mil: 330, vsl: 305, g: 5, roll: 2.1, rcs: .05, hp: 220, gun: null, w: { ir: 'AIM-9X', rad: 'AIM-120D', agm: 'JASSM', nuke: 'B61-12' }, load: [4, 4, 4], ext: { lr: [0, 0], arm: [0, 0] }, nuke: 2, stealth: true, bays: true, noAB: 1 };
  JETS.tsar = { name: 'TSR-1 Sovereign', ar: 'قاذفة غير مرئية: جسمها شفاف في الجو وما يكشفها أي رادار أو طيار. تحمل القيصر، أكبر قنبلة نووية في التاريخ. ارمها فوق المدينة وشاهدها لين تنفجر', L: 22, span: 38.8, mass: 95000, S: 470, ab: 520, mil: 520, vsl: 305, g: 4.5, roll: 1.8, rcs: .05, hp: 300, gun: null, w: { ir: 'AIM-9X', rad: 'AIM-120D', agm: 'JASSM', nuke: 'القيصر AN602' }, load: [4, 4, 4], ext: { lr: [0, 0], arm: [0, 0] }, nuke: 1, tsar: 1, unseen: 1, ghost: 1, stealth: true, bays: true, noAB: 1 };
  { const b = JETS.b21; delete JETS.b21; JETS.b21 = b; }
  Object.assign(JETS, o);
  JETS.uavk = { name: 'شاهد-238', ar: 'درون انتحاري نفاث. اقفل على الهدف واضغط انقضاض وينزل عليه لحاله', L: 5.6, span: 4.7, mass: 380, S: 5, ab: 2.7, mil: 2.7, vsl: 215, g: 7, roll: 3.4, rcs: .1, hp: 60, gun: null, w: { ir: '', rad: '', agm: 'رأس متفجر' }, load: [0, 0, 1], uav: 10, noAB: 1, small: 1 };
  JETS.uavm = { name: 'MQ-9 Reaper', ar: 'درون مسلّح بـ 8 صواريخ هيلفاير. يضرب من بعيد ويرجع لك غيره إذا سقط', L: 10, span: 18, mass: 4700, S: 24, ab: 13, mil: 13, vsl: 150, g: 4, roll: 1.9, rcs: .3, hp: 80, gun: null, w: { ir: '', rad: '', agm: 'AGM-114' }, load: [0, 0, 8], uav: 4, noAB: 1, small: 1, prop: [[0, .12, 4.45, 1.35]] };
  JETS.irifi = { name: 'إريفي', ar: 'درون مغربي مسلّح بـ 10 صواريخ موجّهة، مو انتحاري. سريع وبصمته صغيرة على الرادار', L: 9.6, span: 14.1, mass: 3200, S: 17.5, ab: 10.2, mil: 10.2, vsl: 178, g: 5, roll: 2.3, rcs: .12, hp: 85, gun: null, w: { ir: '', rad: '', agm: 'AGM' }, load: [0, 0, 10], uav: 4, noAB: 1, small: 1, prop: [[0, .18, 4.2, 1.2]] };
  JETS.tb2 = { name: 'Bayraktar TB2', ar: 'درون تركي خفيف بـ 4 قنابل ذكية. رخيص، فعندك منه 7', L: 6.8, span: 12, mass: 700, S: 5, ab: 2, mil: 2, vsl: 135, g: 4, roll: 2.1, rcs: .15, hp: 60, gun: null, w: { ir: '', rad: '', agm: 'MAM-L' }, load: [0, 0, 4], uav: 7, noAB: 1, small: 1, prop: [[0, .13, 1.66, .82]] };
  JETS.akinci = { name: 'Bayraktar Akıncı', ar: 'درون تركي ثقيل بمحركين و12 صاروخ. الأقوى حمولة ويتحمل ضربة', L: 12.2, span: 20, mass: 5500, S: 29, ab: 16.5, mil: 16.5, vsl: 160, g: 4, roll: 1.7, rcs: .35, hp: 130, gun: null, w: { ir: '', rad: '', agm: 'MAM-T' }, load: [0, 0, 12], uav: 3, noAB: 1, small: 1, prop: [[3.1, .9, -3.3, 1.25], [-3.1, .9, -3.3, 1.25]] };
}
const UAV_IDS = ['irifi', 'uavm', 'akinci', 'tb2', 'uavk'], JET_IDS = Object.keys(JETS).filter(k => !JETS[k].uav);

function mergeGeo(list) {
  const P = [], N = [], U = [], I = [], C = [], col = list.some(g => g.attributes.color); let o = 0;
  for (const g of list) {
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); u ? U.push(u.getX(i), u.getY(i)) : U.push(0, 0); }
    if (col) { const c = g.attributes.color; for (let i = 0; i < p.count; i++) c ? C.push(c.getX(i), c.getY(i), c.getZ(i)) : C.push(1, 1, 1); }
    if (g.index) for (const i of g.index.array) I.push(i + o); else for (let i = 0; i < p.count; i++) I.push(i + o);
    o += p.count;
  }
  const g = new THREE.BufferGeometry(); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
function loft(rings, uvs, cap) { // حلقات من النقاط => سطح أملس
  const m = rings[0].length, P = [], U = [], I = [];
  rings.forEach((r, i) => r.forEach((p, j) => { P.push(...p); U.push(...uvs(p, i / (rings.length - 1), j / (m - 1))); }));
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + 1, c = a + m, d = c + 1; I.push(a, c, b, b, c, d); }
  if (cap) for (const e of cap) { const b = e * m; for (let j = 1; j < m - 1; j++) I.push(b, b + j, b + j + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  // لحام درزة الدوران
  const n = g.attributes.normal; if (!cap) for (let i = 0; i < rings.length; i++) { const a = i * m, b = a + m - 1, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
  return g;
}
const spow = (x, p) => Math.sign(x) * Math.pow(Math.abs(x), p);
const ring = (w, h, x, y, z, n, m) => Array.from({ length: m + 1 }, (_, i) => { const a = i / m * Math.PI * 2 - Math.PI / 2; return [x + w * spow(Math.cos(a), 2 / n), y + h * spow(Math.sin(a), 2 / n), z]; });
function stationsAt(S, z) {
  let i = 0; while (i < S.length - 2 && z > S[i + 1][0]) i++;
  const a = S[Math.max(0, i - 1)], b = S[i], c = S[i + 1], d = S[Math.min(S.length - 1, i + 2)], t = (z - b[0]) / (c[0] - b[0]), h = c[0] - b[0];
  return [1, 2, 3, 4].map(k => { const m1 = (c[k] - a[k]) / ((c[0] - a[0]) || 1) * h, m2 = (d[k] - b[k]) / ((d[0] - b[0]) || 1) * h, t2 = t * t, t3 = t2 * t, v = (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * c[k] + (t3 - t2) * m2; return k == 3 ? v : Math.max(.01, v); });
}
const FOIL = [[0, 0], [.03, .45], [.12, .8], [.35, 1], [.7, .6], [1, .03], [1, -.03], [.7, -.6], [.35, -1], [.12, -.8], [.03, -.45], [0, 0]];
function surface(sec, L, span) { // sec: [x,y,zLE,chord,nx,ny,t]
  const r = sec.map(s => FOIL.map(f => [s[0] + s[4] * f[1] * s[6] * s[3], s[1] + s[5] * f[1] * s[6] * s[3], s[2] + f[0] * s[3]]));
  return loft(r, p => sec[0][4] ? [p[1] / 8 + .5, p[2] / L] : [p[0] / span + .5, p[2] / L], [r.length - 1]);
}
function paint(id) { // طلاء + خطوط ألواح ومسامير محفورة + تفاوت لمعان
  const J = JETS[id], R = rng(id.length * 991 + id.charCodeAt(1) * 77 + id.charCodeAt(id.length - 1)), S = QHI ? 2048 : 1024, k = S / 1024, mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; }, cc = mk(), hc = mk(), rc = mk(), c = cc.getContext('2d'), h = hc.getContext('2d'), g = rc.getContext('2d');
  c.fillStyle = J.col[0]; c.fillRect(0, 0, S, S); c.filter = `blur(${16 * k}px)`; c.globalAlpha = .75;
  for (let i = 0; i < 22; i++) { c.fillStyle = J.col[1 + (i & 1)]; c.beginPath(); const x = R() * S, y = R() * S; for (let a = 0; a < 9; a++) { const t = a / 9 * 6.28, d = (55 + R() * 90) * k; c.lineTo(x + Math.cos(t) * d * 1.3, y + Math.sin(t) * d); } c.fill(); }
  c.filter = 'grayscale(1) contrast(1.3)'; c.globalAlpha = .13; c.globalCompositeOperation = 'overlay'; c.drawImage(TEX.rock.image, 0, 0, S, S); c.drawImage(TEX.dirt.image, 0, 0, S, S); c.filter = 'none'; c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  h.fillStyle = '#aaa'; h.fillRect(0, 0, S, S); g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, S, S); g.globalAlpha = .4; g.filter = 'grayscale(1)'; g.drawImage(TEX.rock.image, 0, 0, S, S); g.filter = 'none'; g.globalAlpha = 1;
  for (let i = 0; i < 260; i++) { const x = R() * S, y = R() * S, w = (12 + R() * 80) * k, d = (12 + R() * 70) * k, a = R(); c.fillStyle = a < .5 ? `rgba(0,0,0,${R() * .07})` : `rgba(255,255,255,${R() * .05})`; c.fillRect(x, y, w, d); g.fillStyle = `rgba(${a < .5 ? 60 : 210},${a < .5 ? 60 : 210},${a < .5 ? 60 : 210},.16)`; g.fillRect(x, y, w, d); }
  const line = (x0, y0, x1, y1) => { c.strokeStyle = 'rgba(8,9,11,.34)'; c.lineWidth = 1.1 * k; h.strokeStyle = '#4a4a4a'; h.lineWidth = 1.5 * k; for (const q of [c, h]) { q.beginPath(); q.moveTo(x0, y0); q.lineTo(x1, y1); q.stroke(); } const n = Math.hypot(x1 - x0, y1 - y0) / (7 * k); if (R() < .6) for (let i = 0; i < n; i++) { const t = i / n, px = x0 + (x1 - x0) * t + 3.4 * k, py = y0 + (y1 - y0) * t + 3.4 * k; c.fillStyle = 'rgba(8,9,11,.28)'; c.fillRect(px, py, k, k); h.fillStyle = '#ddd'; h.fillRect(px, py, k, k); } };
  let y = 0; while (y < S) { y += (22 + R() * 34) * k; let x = 0; while (x < S) { const l = (90 + R() * 260) * k; if (R() < .82) line(x, y, x + l, y); x += l; } }
  for (let i = 0; i < 130; i++) { const x = R() * S, y0 = R() * S; line(x, y0, x, y0 + (30 + R() * 90) * k); }
  for (let i = 0; i < 46; i++) { const x = R() * S, y0 = R() * S, w = (9 + R() * 26) * k, d = (9 + R() * 22) * k; line(x, y0, x + w, y0); line(x, y0 + d, x + w, y0 + d); line(x, y0, x, y0 + d); line(x + w, y0, x + w, y0 + d); }
  for (let i = 0; i < 260; i++) { const x = R() * S, y0 = R() * S, l = (20 + R() * 80) * k, q = c.createLinearGradient(0, y0, 0, y0 + l); q.addColorStop(0, `rgba(14,12,10,${.08 + R() * .16})`); q.addColorStop(1, 'rgba(14,12,10,0)'); c.fillStyle = q; c.fillRect(x, y0, (1 + R() * 5) * k, l); }
  const nose = c.createLinearGradient(0, 0, 0, S * .1); nose.addColorStop(0, 'rgba(38,40,43,.75)'); nose.addColorStop(.97, 'rgba(38,40,43,.6)'); nose.addColorStop(1, 'rgba(38,40,43,0)'); c.fillStyle = nose; c.fillRect(0, 0, S, S * .1);
  const tail = c.createLinearGradient(0, S * .8, 0, S); tail.addColorStop(0, 'rgba(24,20,17,0)'); tail.addColorStop(1, 'rgba(24,20,17,.5)'); c.fillStyle = tail; c.fillRect(0, S * .8, S, S * .2);
  const T = (v, q) => { const t = new THREE.CanvasTexture(v); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (q) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: T(cc, 1), nor: T(normalFrom(hc, 1.1)), rough: T(rc) };
}
let QHI = true;
const JCACHE = {}, GH = {}, gearH = id => GH[id] || 2.2; // ارتفاع كل طائرة عن المدرج حسب عجلاتها

// النوع: [الطول, نصف القطر, [موضع الزعنفة, طولها, امتدادها]..., لون الجسم, لون الأنف]
const MSHAPE = {
  ir: [3, .064, [[-.4, .3, .22], [.33, .2, .15]], '#b9bcbd', '#23282b', '#8a6d1c'], rad: [3.65, .089, [[-.44, .22, .23], [-.02, .36, .2]], '#c3c6c6', '#d9d9d4', '#8a6d1c'], lr: [4.1, .115, [[-.43, .34, .24], [.02, 1.1, .07]], '#a4a9ab', '#c9cac4', '#8a3a1c'],
  agm: [2.6, .155, [[-.36, .85, .2]], '#565b4c', '#15181a', '#8a6d1c'], arm: [4.2, .127, [[-.42, .4, .24], [.03, .5, .38]], '#d2d2cc', '#8f8a7c', '#8a3a1c'],
  sam: [5.6, .17, [[-.44, .5, .3], [-.05, 1.6, .16]], '#c9cabf', '#dcdcd3', '#8a3a1c'], lsam: [7.2, .26, [[-.45, .7, .34]], '#b7b9ae', '#d5d3c6', '#8a3a1c'], patriot: [5.2, .13, [[-.43, .34, .22], [.2, .3, .16]], '#c9cabf', '#b9bab0', '#8a3a1c'], barak: [4.5, .115, [[-.43, .34, .2], [-.05, 1.3, .08]], '#d2d3cc', '#d9d9d4', '#1c3f8a'], sling: [4.6, .15, [[-.43, .4, .2], [-.02, 1.5, .1]], '#c9cbc8', '#7e8890', '#1c3f8a'], thaad: [6.2, .17, [[-.46, .34, .16]], '#c6bfa8', '#8d9296', '#8a3a1c'], s400: [7.5, .26, [[-.45, .5, .34]], '#b9bdb6', '#dcdcd6', '#8a3a1c'], pantsir: [3.2, .085, [[-.44, .22, .14], [.36, .16, .1]], '#8d9182', '#3a3f3c', '#8a6d1c'], dome: [3, .08, [[-.42, .3, .16], [.3, .22, .14]], '#cfd0c4', '#5b6167', '#8a6d1c'],
  manpad: [1.55, .04, [[-.44, .14, .07], [.36, .08, .05]], '#5a5f4b', '#1c2022', '#8a6d1c']
};
const MCACHE = {};
function missileGeo(k) {
  const [L, r, fins] = MSHAPE[k], pts = [[r * .7, -L / 2], [r, -L / 2 + .02]]; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([Math.max(.002, r * Math.sqrt(1 - Math.pow(t, 1.9))), L / 2 - r * 5 + r * 5 * t]); }
  const b = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 14); b.rotateX(-Math.PI / 2); const p = b.attributes.position, u = b.attributes.uv; for (let i = 0; i < p.count; i++) u.setY(i, .5 - p.getZ(i) / L);
  const l = [b]; for (const [z, len, sp] of fins) for (let q = 0; q < 4; q++) { const g = new THREE.BufferGeometry(), a = Math.PI / 4 + q * Math.PI / 2, zz = -z * L, P = []; for (const [d, e] of [[r * .8, -len / 2], [r * .8, len / 2], [r + sp, len / 2], [r + sp, len * .08]]) P.push(Math.cos(a) * d, Math.sin(a) * d, zz + e); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([.1, .3, .1, .3, .1, .3, .1, .3], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); l.push(g); }
  return mergeGeo(l);
}
function mslParts(k) {
  if (MCACHE[k]) return MCACHE[k]; const [, , , body, nose, band] = MSHAPE[k];
  const map = canvasTex(64, 512, (c, w, h) => { c.fillStyle = body; c.fillRect(0, 0, w, h); c.fillStyle = nose; c.fillRect(0, 0, w, 46); c.fillStyle = 'rgba(0,0,0,.55)'; for (const y of [46, 150, 262, 400]) c.fillRect(0, y, w, 2); c.fillStyle = band; c.fillRect(0, 118, w, 11); c.fillStyle = '#5b4a35'; c.fillRect(0, 288, w, 9); c.fillStyle = 'rgba(20,16,12,.4)'; c.fillRect(0, 488, w, 24); }, true);
  return MCACHE[k] = { geo: missileGeo(k), mat: new THREE.MeshStandardMaterial({ map, roughness: .42, metalness: .25, side: THREE.DoubleSide }) };
}
// نار محرك الصاروخ: قلب أبيض مزرق، لسان برتقالي، وماسات صدمة، كلها ملتصقة بالفوهة
const PLUME = { G: null, on(m, k, s) {
  if (m.userData.pl) return m.userData.pl; if (!this.G) {
    const mk = (r0, r1, l) => { const p = []; for (let i = 0; i <= 14; i++) { const t = i / 14; p.push(new THREE.Vector2(Math.max(.001, (r0 + (r1 - r0) * Math.pow(t, .55)) * Math.pow(1 - t, .62) + .002), t * l)); } const g = new THREE.LatheGeometry(p, 14); g.rotateX(Math.PI / 2); const P = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < P.count; i++) u.setY(i, P.getZ(i) / l); return g; };
    this.G = [mk(.8, 1.15, 16), mk(1, 3.1, 46)]; const m = (c, e) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: uTime }, vertexShader: 'varying float z,f; void main(){ z=uv.y; vec4 p=modelViewMatrix*vec4(position,1.); f=abs(dot(normalize(normalMatrix*normal),normalize(p.xyz))); gl_Position=projectionMatrix*p; }', fragmentShader: `varying float z,f; uniform float uT; void main(){ float t=mod(uT,50.); float k=.82+.12*sin(t*91.+z*9.)+.1*sin(t*57.-z*23.); float d=.55+.45*cos(z*${e ? '38.' : '26.'}); vec3 c=${c}; float a=pow(1.-z,${e ? '1.1' : '1.9'})*pow(f,${e ? '1.1' : '1.7'})*k*smoothstep(0.,.03,z+.012); gl_FragColor=vec4(c*a*(${e ? '.7+1.1*d' : '1.'}),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    this.M = [m('mix(vec3(6.,7.,9.),vec3(9.,5.,1.6),smoothstep(0.,.6,z))', 1), m('mix(vec3(3.4,1.7,.5),vec3(1.1,.2,.02),smoothstep(0.,.75,z))', 0)];
  }
  const S = MSHAPE[{ sead: 'arm', aam: 'ir' }[k] || k]; if (!S) return; const g = m.userData.pl = new THREE.Group(); this.G.forEach((q, i) => { const o = new THREE.Mesh(q, this.M[i]); o.renderOrder = 6; g.add(o); }); g.position.z = S[0] / 2 - .02; g.r = S[1] * (S[1] > .15 ? .8 : 1) * (s || 1); g.scale.setScalar(g.r); m.add(g); return g;
} };
const mslMesh = k => { const p = mslParts({ sead: 'arm', aam: 'ir' }[k] || k); return new THREE.Mesh(p.geo, p.mat); };
let MATS;
// نماذج FlightGear الحقيقية (GPL): انظر jets/CREDITS.txt. eng: [x, y, z, نصف القطر, تسطيح, فوهة إضافية]، st: تسليح ظاهر
const REAL = {
  f35: { tone: 1, eng: [[0, .45, 6.2, .55, 1, 1]], tip: [5.3, .55, 3], st: [] },
  f16: { tone: .5, tank: [[2.0, -.82, .5, 5.4, .34]], eng: [[0, .05, 5, .5, 1, 1]], tip: [4.8, .05, 2], st: [[4.85, .02, 1.4, 'ir'], [3.15, -.5, 1.2, 'rad']] },
  f16b: { tone: .5, tank: [[2.0, -.82, .5, 5.4, .34]], eng: [[0, .05, 5, .5, 1, 1]], tip: [4.8, .05, 2], st: [[4.85, .02, 1.4, 'ir'], [3.15, -.5, 1.2, 'rad']] },
  f22: { tone: .66, eng: [[.72, -.72, 6.75, .42, .7], [-.72, -.72, 6.75, .42, .7]], tip: [6.6, -.6, 3.5], st: [] },
  f15: { tone: .7, eng: [[.7, .1, 7, .5, 1, 1], [-.7, .1, 7, .5, 1, 1]], tip: [6.3, .3, 4.5], st: [[3.05, -.35, 1.6, 'rad'], [3.75, -.2, 1.6, 'ir'], [1.62, -.85, -.6, 'lr'], [1.62, -.85, 3.8, 'rad']] },
  f18: { tone: .62, eng: [[.52, 0, 6.45, .42], [-.52, 0, 6.45, .42]], tip: [5.8, .3, 2.5], st: [[4, null, 1.8, 'ir'], [3, null, 1.4, 'rad'], [2.1, null, 1, 'agm']] },
  typhoon: { tone: .66, eng: [[.5, 0, 6.1, .42], [-.5, 0, 6.1, .42]], tip: [5.5, -.3, 4], st: [[4, -.72, 2.4, 'ir'], [2.9, -.75, 2, 'rad'], [1.05, -1.02, .2, 'rad']] },
  mig29: { tone: .66, eng: [[1, -.2, 6, .45, 1, 1], [-1, -.2, 6, .45, 1, 1]], tip: [5.6, .3, 3], st: [[3.9, -.2, 1.6, 'ir'], [2.9, -.25, 1.2, 'rad']] },
  su35: { tone: .62, eng: [[1.25, -1.1, 8.1, .55], [-1.25, -1.1, 8.1, .55]], tip: [7.2, -.4, 4.5], st: [[7.2, -.42, 2.6, 'ir'], [4.6, -.95, 1.6, 'rad'], [1.3, -2, .6, 'rad']] },
  a10: { tone: .56, eng: [[1.5, 1.2, 4, .5], [-1.5, 1.2, 4, .5]], tip: [8.9, .7, 1.4], st: [[3.9, -.65, -.6, 'agm'], [6.3, -.35, -.5, 'ir']] },
  su57: { tone: .62, eng: [[1.42, 0, 7.55, .5], [-1.42, 0, 7.55, .5]], tip: [7.1, .05, 5], st: [] },
  rafale: { tone: 1, crew: 2, probe: [[.26, -.2, -5.2], [.32, .12, -5.5], [.35, .3, -5.9], [.36, .33, -6.6]], eng: [[.52, -.45, 6.75, .48, 1, 1], [-.52, -.45, 6.75, .48, 1, 1]], tip: [5.7, -.6, 4.2], st: [[5.72, -.62, 3.4, 'ir'], [3.6, -1.05, 2.6, 'rad'], [2.4, -1.05, 2.2, 'agm']] },
  j20: { tone: 1, eng: [[.72, -.72, 8, .58, 1, 1], [-.72, -.72, 8, .58, 1, 1]], tip: [6.6, -.6, 3.5], st: [] },
  j25: { tone: 1, eng: [[.72, -.74, 8.6, .6, 1, 1], [-.72, -.74, 8.6, .6, 1, 1]], tip: [6.8, -.6, 3.6], st: [] }
};
REAL.x77 = { tone: 1.15, eng: [[1.2, .03, 9.25, .62, .3], [-1.2, .03, 9.25, .62, .3]], tip: [8.8, 0, 5.8], st: [] };
REAL.f22x = { ...REAL.f22, tone: REAL.f22.tone * .34, base: 'f22' }; // نفس المجسم بطلاء داكن، وbase يعني ما نحمّل ملفاته مرتين
REAL.f4 = { tone: .72, crew: 2, eng: [[.56, -.83, 3.05, .46, 1, 1], [-.56, -.83, 3.05, .46, 1, 1]], tip: [5.9, -.75, 3], st: [[3.35, null, -1, 'ir'], [2.3, null, -1.2, 'rad'], [2.9, null, .2, 'arm']] };
REAL.mig21 = { tone: .8, eng: [[0, .18, 5.25, .4, 1, 1]], tip: [3.5, .15, 2.4], st: [[2.7, null, .6, 'ir'], [1.75, null, .3, 'rad']] };
REAL.mirage3 = { tone: .8, eng: [[0, -.2, 5.85, .42, 1, 1]], tip: [4.3, -.7, 4.4], st: [[3.1, null, 2.6, 'ir'], [1.9, null, 1.4, 'rad']] };
REAL.f15x = { ...REAL.f15, tone: REAL.f15.tone * .42, base: 'f15' };
REAL.b21 = { tone: .9, eng: [[3.1, .75, 3.6, .3, .35], [-3.1, .75, 3.6, .3, .35]], tip: [15.4, .02, 5.4], st: [] };
REAL.tsar = { tone: .9, eng: [[3.5, .95, 7.4, .3, .35], [-3.5, .95, 7.4, .3, .35], [5, .85, 7, .3, .35], [-5, .85, 7, .3, .35]], tip: [18.6, .02, 8.4], st: [] };
REAL.uavk = { tone: 1, eng: [[0, .48, 2.66, .13]], tip: [2.3, 0, 2.2], st: [] };
REAL.uavm = { tone: 1, eng: [[0, .12, 4.4, .05]], tip: [8.9, .4, .5], st: [[1.7, -.5, .1, 'agm'], [2.9, -.42, .1, 'agm']] };
REAL.irifi = { tone: 1, eng: [[0, .18, 4.1, .05]], tip: [7.0, .95, 2.4], st: [[1.9, -.36, .7, 'agm'], [3.1, -.32, .85, 'agm'], [4.3, -.28, 1, 'agm']] };
REAL.tb2 = { tone: 1, ws: .72, eng: [[0, .13, 1.6, .04]], tip: [6.05, .8, .2], st: [[.95, -.08, -.05, 'agm'], [2, -.08, -.05, 'agm']] };
REAL.akinci = { tone: 1, eng: [[3.1, .96, 1.6, .08], [-3.1, .96, 1.6, .08]], tip: [10, 1.1, .8], st: [[1.7, .03, .1, 'agm'], [4.5, .17, .1, 'agm'], [5.9, .12, .1, 'agm'], [7.2, .08, .1, 'agm']] };
const RAW = {};
async function loadJets(cb) {
  const ids = Object.keys(REAL).filter(k => !REAL[k].base), TL = new THREE.TextureLoader(); let n = 0;
  await Promise.all(ids.map(async id => { const d = await (await fetch('jets/' + id + '.json')).json(); RAW[id] = d; d.tex = {}; await Promise.all([...new Set(d.groups.map(g => g.t).filter(Boolean))].map(t => new Promise((ok, no) => TL.load('jets/' + t, x => { x.colorSpace = THREE.SRGBColorSpace; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 8; d.tex[t] = x; ok(); }, undefined, no)))); cb(++n / ids.length); }));
  for (const k in REAL) if (REAL[k].base) RAW[k] = { ...RAW[REAL[k].base], mats: undefined };
}
// نسخة خفيفة للمسافات البعيدة: ندمج الرؤوس المتقاربة
function lite(geo, q) {
  const P = geo.attributes.position.array, N = geo.attributes.normal, I = geo.index.array, m = new Map(), id = [], o = [];
  for (let i = 0; i < P.length / 3; i++) { const k = Math.round(P[i * 3] / q) + ',' + Math.round(P[i * 3 + 1] / q * 2) + ',' + Math.round(P[i * 3 + 2] / q) + ',' + (N.getY(i) > .2 ? 1 : N.getY(i) < -.2 ? 2 : 0); if (!m.has(k)) m.set(k, i); id.push(m.get(k)); }
  for (let i = 0; i < I.length; i += 3) { const a = id[I[i]], b = id[I[i + 1]], c = id[I[i + 2]]; if (a != b && b != c && a != c) o.push(a, b, c); }
  const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(o); return g;
}
// دمج النقاط المتطابقة بلا أي فرق في الشكل: نفس المجسم بربع الحمل على كرت الشاشة
function weld(geo, q) {
  const P = geo.attributes.position.array, N = geo.attributes.normal.array, C = geo.attributes.color?.array, I = geo.index.array, m = new Map(), n = P.length / 3, id = new Uint32Array(n), o = [], f = Math.round;
  for (let i = 0; i < n; i++) { const j = i * 3; let k = (f(P[j] / q) + 4096) * 8192 + f(P[j + 1] / q) + 4096; k = k * 8192 + f(P[j + 2] / q) + 4096; k = k * 512 + (f(N[j] * 3) + 3) * 64 + (f(N[j + 1] * 3) + 3) * 8 + f(N[j + 2] * 3) + 3; k = k * 32 + (C ? (C[j] * 310 + C[j + 1] * 170 + C[j + 2] * 70 | 0) & 31 : 0); const e = m.get(k); if (e === undefined) { m.set(k, i); id[i] = i; } else id[i] = e; }
  const M = new Uint32Array(n), K = []; for (let i = 0; i < I.length; i += 3) { const a = id[I[i]], b = id[I[i + 1]], c = id[I[i + 2]]; if (a == b || b == c || a == c) continue; for (const v of [a, b, c]) { if (!M[v]) { K.push(v); M[v] = K.length; } o.push(M[v] - 1); } }
  const g = new THREE.BufferGeometry(); for (const k in geo.attributes) { const a = geo.attributes[k], z = a.itemSize, s = a.array, t = new s.constructor(K.length * z); for (let i = 0; i < K.length; i++) for (let e = 0; e < z; e++) t[i * z + e] = s[K[i] * z + e]; g.setAttribute(k, new THREE.BufferAttribute(t, z, a.normalized)); } g.setIndex(new THREE.BufferAttribute(K.length > 65535 ? new Uint32Array(o) : new Uint16Array(o), 1)); return g;
}
const tint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); };
function realParts(id) {
  const d = RAW[id], R = REAL[id], J = JETS[id], bin = Uint8Array.from(atob(d.b), c => c.charCodeAt(0)).buffer, meshes = [], metal = [], dark = [], crew = [], pods = []; let gb = null;
  for (const g of d.groups) {
    const geo = new THREE.BufferGeometry(), P = new Int16Array(bin, g.o[0], g.n * 3), N = new Int8Array(bin, g.o[1], g.n * 3), U = new Uint16Array(bin, g.o[2], g.n * 2), u = new Float32Array(g.n * 2), p = new Float32Array(g.n * 3);
    for (let i = 0; i < p.length; i++) p[i] = P[i] / 1500; for (let i = 0; i < u.length; i++) u[i] = U[i] / 65535 * g.us + g.u0[i & 1];
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); geo.setAttribute('uv', new THREE.BufferAttribute(u, 2)); geo.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, g.o[3], g.i), 1));
    let mat; if (g.r == 'glass') { mat = 'glass'; geo.computeBoundingBox(); const b = geo.boundingBox; if (b.max.z - b.min.z > (gb ? gb.max.z - gb.min.z : .8)) gb = b; } else if (g.r == 'glow') mat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...g.c), side: THREE.DoubleSide }); else if (g.r == 'decal') { d.tex[g.t].anisotropy = 16; mat = new THREE.MeshStandardMaterial({ map: d.tex[g.t], transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, roughness: .6, metalness: .1 }); } else if (g.t) { const t = d.tex[g.t]; mat = new THREE.MeshStandardMaterial({ map: t, normalScale: new THREE.Vector2(1, 1), color: g.r == 'gear' ? 0xffffff : new THREE.Color().setScalar(R.tone), bumpMap: t, bumpScale: 1.2, roughness: g.r == 'gear' ? .5 : .34, metalness: g.r == 'gear' ? .2 : .42, envMapIntensity: 1.35, side: THREE.DoubleSide }); } else { const c = new THREE.Color().setRGB(...g.c.map(v => Math.min(.62, v)), THREE.SRGBColorSpace); mat = new THREE.MeshStandardMaterial({ color: c, roughness: .6, metalness: .25, side: THREE.DoubleSide }); }
    if (g.r == 'gear') { let m = 0; for (let i = 1; i < p.length; i += 3) m = Math.min(m, p[i]); GH[id] = clamp(Math.max(-m, GH[id] || 0), 1.3, 3.3); }
    if (g.r == 'body' && g.t) ((d.mats ||= {})[g.t] ||= []).push(mat); meshes.push([geo, mat, g.r]);
  }
  for (const [x, y, z, r, sy, own] of R.eng) if (own) { metal.push(loft([ring(r * 1.1, r * 1.1, x, y, z - 1, 2, 32), ring(r * 1.06, r * 1.06, x, y, z - .7, 2, 32), ring(r * .8, r * .8, x, y, z, 2, 32), ring(r * .76, r * .76, x, y, z - .02, 2, 32), ring(r * .92, r * .92, x, y, z - .9, 2, 32)], (p, u, v) => [v, u])); }
  // طيار بخوذة ومقعد قذف داخل الزجاج
  if (gb) { const n = R.crew || 1, L = gb.max.z - gb.min.z, cx = (gb.min.x + gb.max.x) / 2; for (let i = 0; i < n; i++) { const z = gb.min.z + L * (n == 2 ? .4 + i * .3 : .5), y = gb.max.y - (n == 2 ? .3 : .34), B = (w, h, l, a, b, c, t) => { const g = new THREE.BoxGeometry(w, h, l, 1, 1, 1); g.translate(cx + a, y + b, z + c); tint(g, t); crew.push(g); }, Sp = (r, a, b, c, t, sy = 1, sz = 1) => { const g = new THREE.SphereGeometry(r, 18, 12); g.scale(1, sy, sz); g.translate(cx + a, y + b, z + c); tint(g, t); crew.push(g); }; Sp(.135, 0, 0, 0, [.16, .17, .16], 1.05, 1.12); Sp(.122, 0, .005, -.045, [.008, .008, .01], .8, 1.05); Sp(.06, 0, -.1, -.13, [.03, .03, .03], 1, 1.2); Sp(.2, 0, -.33, .02, [.09, .1, .07], 1.1, .75); B(.34, .5, .13, 0, -.12, .25, [.04, .04, .042]); B(.24, .16, .14, 0, .1, .22, [.05, .045, .04]); B(.42, .5, .1, 0, -.42, .3, [.03, .03, .03]); if (!i) B(.4, .16, .2, 0, -.3, -.55, [.02, .02, .022]); } }
  if (R.probe) { const c = new THREE.CatmullRomCurve3(R.probe.map(p => new V3(...p))); pods.push(new THREE.TubeGeometry(c, 20, .045, 8)); const e = R.probe.at(-1), t = new THREE.CylinderGeometry(.035, .075, .3, 10); t.rotateX(-Math.PI / 2); t.translate(e[0], e[1], e[2] - .12); pods.push(t); }
  for (const [x, y, z, l, r] of R.tank || []) for (const m of [1, -1]) { const p = []; for (let i = 0; i <= 22; i++) { const t = i / 22; p.push(new THREE.Vector2(Math.max(.004, r * Math.pow(Math.sin(Math.PI * Math.pow(t, .82)), .62)), (t - .5) * l)); } const g = new THREE.LatheGeometry(p, 20); g.rotateX(Math.PI / 2); g.translate(x * m, y, z); pods.push(g); const b = new THREE.BoxGeometry(.09, .5, 1.9); b.translate(x * m, y + r + .16, z + .1); pods.push(b); for (const a of [.8, -.8, 2.35, -2.35]) { const f = new THREE.BoxGeometry(.02, .42, .5); f.translate(0, r * .62 + .14, l * .42); f.rotateZ(a); f.translate(x * m, y, z); pods.push(f); } }
  const under = (x, z, w = .35, d = .8) => { let y = 9; for (const [g, , r] of meshes) if (r == 'body') { const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i] - x) < w && Math.abs(a[i + 2] - z) < d) y = Math.min(y, a[i + 1]); } return y == 9 ? w > 2 ? -.5 : under(x, z, w * 2, d * 2) : y; };
  for (const [x, y0, z, k] of R.st) if (x < R.tip[0] - .3) for (const m of [1, -1]) { const b = new THREE.BoxGeometry(.07, .3, 1.5); const y = y0 ?? under(x, z) - .3; b.translate(x * m, y + .2, z + .1); pods.push(b); const a = new THREE.BoxGeometry(.12, .1, 2.2); a.translate(x * m, y + .12, z); pods.push(a); }
  const far = meshes.filter(m => m[2] != 'gear' && m[2] != 'decal').map(([g, m]) => [lite(g, .34), m]).filter(m => m[0].index.count);
  return JCACHE[id] = { real: meshes, far, crew: crew.length ? mergeGeo(crew) : null, pods: pods.length ? mergeGeo(pods) : null, metal: metal.length ? mergeGeo(metal) : null, stores: [], under, belly: under(0, 0, .8, 2), eng: R.eng.map(e => [e[0], e[1], e[2], e[3] * .78, e[4] || 1]), tip: R.tip };
}
function jetParts(id) {
  if (!JCACHE[id] && RAW[id]) return realParts(id);
  if (JCACHE[id]) return JCACHE[id];
  const J = JETS[id], L = J.L, z0 = L * .56, body = [], dark = [], metal = [], F = J.fus, zE = F[F.length - 1][0], rings = [];
  const pilot = [];
  for (let i = 0; i <= 90; i++) { const z = zE * Math.pow(i / 90, 1.25), s = stationsAt(F, z); rings.push(ring(s[0], s[1], 0, s[2], z, s[3], 48)); }
  body.push(loft(rings, (p, u, v) => [v, p[2] / L], null)); { const e = stationsAt(F, zE); dark.push(loft([ring(e[0], e[1], 0, e[2], zE, e[3], 28), ring(.01, .01, 0, e[2], zE - .15, 2, 28)], () => [0, 0])); }
  J.surf.forEach((s, k) => { for (const m of [1, -1]) body.push(surface(s.map(a => [a[0] * m, a[1], a[2], a[3], 0, 1, k ? .022 : .026]), L, J.span)); });
  for (const f of J.fins) { const [x, y, z, ch, h, zt, ct, cant] = f, a = cant * Math.PI / 180, sg = Math.sign(h);
    for (const m of x ? [1, -1] : [1]) body.push(surface([0, 1].map(t => [m * (x + Math.abs(h) * t * Math.sin(Math.abs(a)) * (sg < 0 ? 1 : 1)), y + h * t * Math.cos(a), lerp(z, zt, t), lerp(ch, ct, t), Math.cos(a), -m * sg * Math.sin(Math.abs(a)), .028]), L, J.span)); }
  for (const [x, y, z, len, w, h] of J.intake) for (const m of x ? [1, -1] : [1]) {
    const rr = [0, .12, .4, .75, 1].map((t, i) => ring(w * [.96, 1.02, 1, .85, .5][i], h * [.96, 1.02, 1, .8, .35][i], x * m * (1 - t * t * .25), y * (1 - t * t * .3), z + len * t, 4.5, 20).map(p => [p[0], p[1], p[2] + (t == 0 ? (y < -.3 ? (y - p[1]) * -.35 : (Math.abs(p[0]) - x) * .5) : 0)]));
    body.push(loft(rr, (p, u, v) => [v * .4, p[2] / L]));
    dark.push(loft([rr[0].map(p => [x * m + (p[0] - x * m) * .93, y + (p[1] - y) * .93, p[2] + .03]), ring(w * .5, h * .5, x * m * .9, y, z + .9, 3, 20), ring(.01, .01, x * m * .9, y, z + .9, 3, 20)], () => [0, 0]));
  }
  const eng = J.eng.map(([x, y, z, r, flat, nac]) => {
    const n = flat ? 4.5 : 2, sy = flat ? .62 : 1;
    if (nac) body.push(loft([ring(r * 1.0, r * 1.0, x, y, z - nac, 2, 20), ring(r * 1.32, r * 1.32, x, y, z - nac * .75, 2, 20), ring(r * 1.25, r * 1.25, x, y, z - nac * .3, 2, 20), ring(r, r, x, y, z, 2, 20)], (p, u, v) => [v * .3, u * .3])), dark.push(loft([ring(r, r, x, y, z - nac + .02, 2, 20), ring(.01, .01, x, y, z - nac + .2, 2, 20)], () => [0, 0])), body.push(surface([[x * .3, .6, z - 2, 1.8, 0, 1, .08], [x * .75, y, z - 2, 1.8, 0, 1, .08]], L, J.span));
    else if (r) body.push(loft([ring(r * .9, r * .9 * sy, x, y, z - 4.5, n, 20), ring(r * 1.16, r * 1.16 * sy, x, y, z - 2.2, n, 20), ring(r * 1.08, r * 1.08 * sy, x, y, z, n, 20)], (p, u, v) => [v * .4, p[2] / L]));
    const e = nac ? .35 : .95; metal.push(loft([ring(r * 1.06, r * 1.06 * sy, x, y, z - .05, n, 24), ring(r, r * sy, x, y, z + e * .4, n, 24), ring(r * .8, r * .8 * sy, x, y, z + e, n, 24), ring(r * .74, r * .74 * sy, x, y, z + e - .02, n, 24), ring(r * .85, r * .85 * sy, x, y, z, n, 24)], (p, u, v) => [v, u]));
    return [x, y, z + e, r * .74, sy];
  });
  const [cz, cl, cw, ch, cy] = J.canopy, can = [];
  for (let i = 0; i <= 18; i++) { const t = i / 18, k = Math.pow(Math.sin(Math.PI * Math.pow(t, .72)), .62), f = stationsAt(F, cz - cl + t * cl * 2.15); can.push(ring(Math.max(.01, cw * k), Math.max(.01, ch * k), 0, Math.max(cy * .72, f[2] + f[1] * .62), cz - cl + t * cl * 2.15, 2, 20)); }
  const canopy = loft(can, () => [0, 0]);
  // تسليح ظاهر تحت الجناح (الشبحيات تحمل داخليا)
  const st = {}, sf = J.surf[0], tip = sf[sf.length - 1], rt = sf[sf.length - 2], stealth = J.bays;
  const add = (x, y, z, k) => { const g = mslParts(k).geo.clone(); g.translate(x, y, z); (st[k] ||= []).push(g); };
  if (!stealth) for (const m of [1, -1]) { for (const t of [.25, .48, .7]) { const x = lerp(rt[0], tip[0], t), zz = lerp(rt[2], tip[2], t) + lerp(rt[3], tip[3], t) * .42, y = lerp(rt[1], tip[1], t); const p = new THREE.BoxGeometry(.07, .3, 1.5); p.translate(x * m, y - .2, zz); dark.push(p); add(x * m, y - .46, zz, t < .3 ? 'agm' : J.load[1] ? 'rad' : 'ir'); } }
  if (J.tipMsl) for (const m of [1, -1]) add((tip[0] + .1) * m, tip[1], tip[2] + tip[3] * .4, 'ir');
  if (J.tipPod) for (const m of [1, -1]) add((tip[0] + .1) * m, tip[1], tip[2] + tip[3] * .5, 'ir');
  // قمرة القيادة: حوض، مقعد، طيار بخوذة، زجاج عرض، وإطار الغطاء
  { const f = stationsAt(F, cz), by = Math.max(cy * .72, f[2] + f[1] * .62), top = by + ch, S = (r, x, y, z, a, b, c) => { const g = new THREE.SphereGeometry(r, 14, 10); g.scale(a || 1, b || 1, c || 1); g.translate(x, y, z); return g; }, B = (w, h, d, x, y, z, rx) => { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); g.translate(x, y, z); return g; }, hy = top - .3, pz = cz + .1;
    dark.push(S(1, 0, by, cz + .05, cw * .8, .3, cl * .62), B(.42, .75, .14, 0, hy - .18, pz + .3, -.2), B(cw * 1.1, .26, .4, 0, by + .22, cz - cl * .42)); pilot.push(S(.15, 0, hy, pz, 1, 1.05, 1.15), S(.3, 0, hy - .38, pz + .04, .95, .8, .62)); J.vis = [0, hy - .01, pz - .035];
    const bow = new THREE.TorusGeometry(1, .035, 6, 24, Math.PI), t = .3, kk = Math.pow(Math.sin(Math.PI * Math.pow(t, .72)), .62); bow.scale(cw * kk * 1.01, ch * kk * 1.01, 1); bow.translate(0, by, cz - cl + t * cl * 2.15); body.push(bow);
    const pt = new THREE.CylinderGeometry(.012, .02, .9, 6); pt.rotateX(Math.PI / 2); pt.translate(0, F[0][3], -.35); dark.push(pt); }
  const decal = []; { const a = rt, b = tip, t = .52, c0 = lerp(a[3], b[3], t); for (const m of [1, -1]) { const g = new THREE.PlaneGeometry(1.15, 1.15); g.rotateX(-Math.PI / 2); g.translate(lerp(a[0], b[0], t) * m, lerp(a[1], b[1], t) + c0 * .03 + .03, lerp(a[2], b[2], t) + c0 * .45); decal.push(g); } }
  const gear = []; for (const [x, z] of [[0, L * .27], [1.25, L * .6], [-1.25, L * .6]]) { const s = new THREE.CylinderGeometry(.07, .07, 1.5, 6); s.translate(x, -1.35, z); const w = new THREE.CylinderGeometry(.36, .36, .24, 14); w.rotateZ(Math.PI / 2); w.translate(x, -1.85, z); gear.push(s, w); }
  const mk = l => { const g = mergeGeo(l); g.translate(0, 0, -z0); return g; };
  canopy.translate(0, 0, -z0);
  return JCACHE[id] = { body: mk(body), dark: mk(dark), metal: mk(metal), stores: Object.entries(st).map(([k, l]) => [mk(l), mslParts(k).mat]), pilot: mk(pilot), decal: mk(decal), vis: J.vis.map((v, i) => i == 2 ? v - z0 : v), gear: mk(gear), canopy, eng: eng.map(e => [e[0], e[1], e[2] - z0, e[3], e[4]]), tip: [tip[0], tip[1], tip[2] + tip[3] - z0], ...paint(id) };
}
function flameMat() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, uT: uTime },
    vertexShader: 'varying vec2 u; varying float f; void main(){ u=uv; vec3 n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); f=abs(dot(n,normalize(p.xyz))); gl_Position=projectionMatrix*p; }',
    fragmentShader: `varying vec2 u; varying float f; uniform float k,uT; void main(){ float x=1.-u.y; float t=mod(uT,60.); float d=.5+.5*cos(x*30.); float a=pow(1.-x,1.5)*pow(f,1.7)*k*smoothstep(0.,.04,x)*(.93+.05*sin(t*23.+x*7.)+.03*sin(t*37.));
vec3 c=mix(vec3(1.5,.36,.05),vec3(1.9,1.05,.42),exp(-x*3.5))*mix(1.,.6+d*.8,.6*(1.-x)); gl_FragColor=vec4(c*a*1.8,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
}
function makeJet(id) {
  const P = jetParts(id), J = JETS[id], g = new THREE.Group();
  MATS ||= { dark: new THREE.MeshStandardMaterial({ color: 0x08090a, roughness: .95, side: THREE.DoubleSide }), metal: new THREE.MeshStandardMaterial({ map: canvasTex(512, 64, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2b2622'); g.addColorStop(.5, '#6d6159'); g.addColorStop(1, '#8d8790'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 24; i++) { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(i * w / 24, 0, 3, h); c.fillStyle = 'rgba(255,240,225,.12)'; c.fillRect(i * w / 24 + 4, 0, 5, h); } }, true), roughness: .42, metalness: .9, side: THREE.DoubleSide }), stores: new THREE.MeshStandardMaterial({ color: 0xa9adae, roughness: .5, metalness: .2 }), gear: new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: .8 }),
    pilot: new THREE.MeshStandardMaterial({ color: 0x4b5240, roughness: .8 }), visor: new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: .08, metalness: .9 }),
    decal: new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: .7, map: canvasTex(128, 128, c => { c.strokeStyle = 'rgba(30,34,38,.62)'; c.lineWidth = 9; c.beginPath(); c.arc(64, 64, 50, 0, 7); c.stroke(); c.fillStyle = 'rgba(30,34,38,.62)'; c.beginPath(); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2.094; c.lineTo(64 + Math.cos(a) * 36, 64 + Math.sin(a) * 36); } c.fill(); }) }),
    gold: new THREE.MeshStandardMaterial({ color: 0x7a5a24, roughness: .03, metalness: .75, envMapIntensity: 1.3, transparent: true, opacity: .7, depthWrite: false }), glass: new THREE.MeshStandardMaterial({ color: 0x2c3a40, roughness: .03, metalness: .6, envMapIntensity: 1.3, transparent: true, opacity: .62, depthWrite: false }) };
  if (P.real) {
    const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = m !== MATS.gold && m !== MATS.glass; if (!o.castShadow) o.renderOrder = 1; return o; }, lod = new THREE.LOD(), near = new THREE.Group(), far = new THREE.Group(), gear = g.userData.gear = new THREE.Group(), M = m => m == 'glass' ? (J.gold ? MATS.gold : MATS.glass) : m; gear.visible = false; near.add(gear); lod.addLevel(near, 0); lod.addLevel(far, 420); g.add(lod);
    for (const [geo, m, r] of P.real) (r == 'gear' ? gear : near).add(add(geo, M(m))); for (const [geo, m] of P.far) far.add(add(geo, M(m))); if (P.metal) near.add(add(P.metal, MATS.metal)); if (P.pods) near.add(add(P.pods, MATS.pod ||= new THREE.MeshStandardMaterial({ color: 0x6a6e73, roughness: .4, metalness: .35, envMapIntensity: 1.3 }))); if (P.crew) near.add(add(P.crew, MATS.crew ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }))); for (const [q, m] of P.stores) near.add(add(q, m));
    ARMS.fit(near, id, P, g.userData); return finishJet(g, P, J);
  }
  P.mat ||= new THREE.MeshStandardMaterial({ map: P.map, normalMap: P.nor, normalScale: new THREE.Vector2(.55, .55), roughnessMap: P.rough, roughness: .82, metalness: .3, envMapIntensity: 1.35, side: THREE.DoubleSide });
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  add(P.body, P.mat); add(P.dark, MATS.dark); add(P.metal, MATS.metal); add(P.pilot, MATS.pilot); { const v = new THREE.Mesh(new THREE.SphereGeometry(.135, 14, 10), MATS.visor); v.position.set(...P.vis); g.add(v); const d = new THREE.Mesh(P.decal, MATS.decal); d.receiveShadow = true; g.add(d); const n = add(P.canopy, J.gold ? MATS.gold : MATS.glass); n.castShadow = n.receiveShadow = false; n.renderOrder = 1; }
  for (const [q, m] of P.stores) add(q, m);
  g.userData.gear = add(P.gear, MATS.gear); g.userData.gear.visible = false;
  return finishJet(g, P, J);
}
function finishJet(g, P, J) {
  const fm = flameMat(), glow = new THREE.MeshBasicMaterial({ color: 0xff7a30 }); if (J.blue) fm.fragmentShader = fm.fragmentShader.replace('vec3(1.5,.36,.05),vec3(1.9,1.05,.42)', 'vec3(.1,.42,1.7),vec3(.6,1.45,2.1)'); g.userData.blue = J.blue; g.userData.flame = fm; g.userData.glow = glow; g.userData.cones = [];
  for (const [x, y, z, r, sy] of P.eng) {
    const d = new THREE.Mesh(new THREE.CircleGeometry(r * .98, 20), glow); d.position.set(x, y, z - .35); d.scale.y = sy; g.add(d);
    if (J.noAB) continue;
    for (const [s, l] of [[1, 6.4], [.55, 4.2]]) { const c = new THREE.CylinderGeometry(r * s * 1.02, r * s * .12, l, 20, 12, true); c.rotateX(-Math.PI / 2); c.translate(0, 0, l / 2); const o = new THREE.Mesh(c, fm); o.position.set(x, y, z - .1); o.scale.y = sy; o.renderOrder = 5; g.add(o); g.userData.cones.push(o); }
  }
  g.userData.prop = []; for (const [x, y, z, r] of J.prop || []) { // المراوح تدور
    const p = new THREE.Group(), b = []; g.userData.prop.push(p); for (let i = 0; i < 3; i++) { const e = new THREE.BoxGeometry(.13, r, .03); e.rotateY(.5); e.translate(0, r / 2, 0); e.rotateZ(i * 2.094); b.push(e); } p.add(new THREE.Mesh(mergeGeo(b), MATS.dark)); const d = new THREE.Mesh(new THREE.CircleGeometry(r, 24), MATS.disc ||= new THREE.MeshBasicMaterial({ color: 0x20242a, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false })); d.renderOrder = 2; p.add(d); p.position.set(x, y, z); g.add(p);
  }
  g.userData.tip = P.tip; g.userData.eng = P.eng; return g;
}
function setEngine(g, thr, dt) { // thr: 0..1 عادي، حتى 1.3 حارق
  for (const p of g.userData.prop) p.rotation.z += dt * (18 + thr * 30);
  const u = g.userData, ab = clamp((thr - 1) / .3, 0, 1); u.flame.uniforms.k.value += (ab - u.flame.uniforms.k.value) * Math.min(1, dt * 6);
  const k = u.flame.uniforms.k.value; for (const c of u.cones) { c.visible = k > .02; c.scale.z = .5 + k * .6; }
  u.glow.color.setRGB(.05 + thr * thr * .42 + ab * 1.9, .014 + thr * thr * .09 + ab * .85, .01 + thr * .01 + ab * .28); if (u.blue) { const c = u.glow.color; c.setRGB(c.b, c.g * 1.3, c.r); }
}

// أهداف أرضية
let GTEX; const gndTex = () => GTEX ||= canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#d8d8d8'; c.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(${i % 2 ? '70,66,56' : '255,250,235'},.22)`; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 20 + Math.random() * 45, 12 + Math.random() * 28, Math.random() * 3, 0, 7); c.fill(); } for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(30,24,16,${Math.random() * .25})`; c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 9); } c.strokeStyle = 'rgba(0,0,0,.4)'; for (let i = 0; i <= 4; i++) { c.strokeRect(i * 64, -2, 64, 260); c.strokeRect(-2, i * 64, 260, 64); } }, true);
function groundModel(kind) {
  if (DEFK.includes(kind)) return defModel(kind);
  let tn = 1; const paintC = g => { const n = g.attributes.position.count, a = new Float32Array(n * 3).fill(tn); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }, B = (w, h, d, x, y, z, rx, rz) => { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, z); return paintC(g); }, C = (r, l, x, y, z, rx, rz, n) => { const g = new THREE.CylinderGeometry(r, r, l, n || 10); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, z); return paintC(g); };
  const wh = (n, w, l, r) => { const a = [], o = tn; tn = .22; for (let i = 0; i < n; i++) for (const m of [1, -1]) a.push(C(r, .5, m * w, r, -l / 2 + i * l / (n - 1), 0, Math.PI / 2)); tn = o; return a; }, tt = (v, ...l) => l, K = (v, f) => { const o = tn; tn = v; const g = f(); tn = o; return g; },
    // شاحنة 8x8 مع كابينة وزجاج، ولوح رادار، وصناديق إطلاق
    truck = (x, z, l) => { const G2 = [B(2.9, .55, l, 0, 1.45, 0), B(2.8, 1.9, 2.3, 0, 2.6, -l / 2 + 1.1), K(.12, () => B(2.5, .75, .1, 0, 3.05, -l / 2 - .06)), K(.12, () => B(2.86, .7, 1, 0, 3.05, -l / 2 + .9)), K(.5, () => B(2.4, .9, .9, 0, 2.2, -l / 2 + 2.9)), ...wh(4, 1.25, l - 2, .62)]; for (const g of G2) g.translate(x, 0, z); return G2; },
    box = (x, y, z, w, h, l, rx) => { const G2 = [B(w, h, l, x, y, z, rx)], e = new THREE.BoxGeometry(w * .86, h * .86, .08); e.translate(0, 0, -l / 2 - .02); e.rotateX(rx); e.translate(x, y, z); G2.push(K(.3, () => paintC(e))); for (const f of [-.3, .1, .4]) { const q = new THREE.BoxGeometry(w * 1.05, h * 1.05, .14); q.translate(0, 0, l * f); q.rotateX(rx); q.translate(x, y, z); G2.push(K(.75, () => paintC(q))); } return G2; };
  let spin = null;
  let g, col = 0x4a4a36;
  if (kind == 'tank') { // دبابة: بدن مائل، جنازير، وبرج يلف ومدفع
    const Q = (pts, w, w2 = w) => { const s = [], n = pts.length, v = i => pts[i]; const T3 = (a, b, c) => s.push(...a, ...b, ...c), e = (i, m) => [m * (v(i)[2] ?? w) / 2, v(i)[0], v(i)[1]]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; T3(e(i, 1), e(j, 1), e(j, -1)); T3(e(i, 1), e(j, -1), e(i, -1)); } for (let i = 1; i < n - 1; i++) { T3(e(0, 1), e(i + 1, 1), e(i, 1)); T3(e(0, -1), e(i, -1), e(i + 1, -1)); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(s, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(s.length / 3 * 2).map((_, i) => (i & 1 ? s[(i >> 1) * 3 + 1] + s[(i >> 1) * 3 + 2] : s[(i >> 1) * 3] + s[(i >> 1) * 3 + 2]) * .22), 2)); q.computeVertexNormals(); return paintC(q); };
    const at = (q, x, y, z) => { q.translate(x, y, z); return q; };
    g = [Q([[.55, -2.9], [1.02, -3.5], [1.42, -2.3], [1.5, 3], [1.2, 3.35], [.55, 3.1]], 2.35), ...[1, -1].flatMap(m => [at(Q([[1.38, -3.35], [1.5, -3.2], [1.5, 3.3], [1.38, 3.4]], .72), m * 1.5, 0, 0), K(.72, () => at(Q([[.78, -3.0], [1.4, -3.1], [1.4, 3.1], [.8, 3.0]], .06), m * 1.84, 0, 0)), K(.2, () => at(Q([[0, -2.35], [.62, -3.3], [1.02, -3.3], [1.24, -2.9], [1.24, 2.9], [1.02, 3.35], [.6, 3.35], [0, 2.4]], .56), m * 1.5, 0, 0)), ...K(.4, () => [-2.1, -1.26, -.42, .42, 1.26, 2.1].map(z => C(.36, .6, m * 1.5, .38, z, 0, Math.PI / 2, 14))), ...K(.45, () => [-2.95, 3.0].map(z => C(.28, .6, m * 1.5, .82, z, 0, Math.PI / 2, 12))), ...K(.24, () => { const t = []; for (let i = 0; i < 22; i++) t.push(B(.6, .06, .16, m * 1.5, .0, -2.3 + i * .22)); return t; }), K(.6, () => B(.5, .28, .8, m * 1.5, 1.62, 2.2)), K(.6, () => B(.46, .24, 1.3, m * 1.52, 1.6, -.2)), K(1.6, () => C(.1, .08, m * .95, 1.36, -2.75, Math.PI / 2)), K(.35, () => B(.12, .2, .3, m * .8, 1.05, -3.42))]), ...K(.3, () => [-.6, -.2, .2, .6].map(x => B(.26, .05, 1.1, x, 1.5, 2.3))), K(.3, () => C(.14, .5, 1.15, 1.3, 3.2, 0, Math.PI / 2)), K(.5, () => C(.26, 1.5, 0, 1.42, 3.5, 0, Math.PI / 2, 14)), K(.22, () => B(2, .3, .12, 0, .8, -3.32, .5))];
    const y = 1.5, tz = .1; spin = [Q([[y, -1.55, 1.5], [y + .34, -1.95, 1.7], [y + .72, -1.0, 1.9], [y + .78, .9, 1.9], [y + .62, 1.75, 2.0], [y, 1.4, 2.0]], 2), ...[1, -1].flatMap(m => [at(Q([[y + .06, -1.3], [y + .5, -1.6], [y + .66, -.8], [y + .64, 1.2], [y + .06, 1.1]], .42), m * 1.16, 0, 0), ...K(.35, () => [0, 1, 2].map(i => C(.05, .3, m * 1.32, y + .5, -.75 + i * .2, 1.0))), K(.75, () => B(.5, .3, .02, m * 1.13, y + .3, -1.62, -.3))]), K(.7, () => C(.34, .3, .5, y + .86, .25, 0, 0, 16)), K(.4, () => C(.28, .06, .5, y + 1.03, .25, 0, 0, 16)), K(.65, () => C(.3, .14, -.5, y + .82, .3, 0, 0, 16)), K(.25, () => C(.035, 1.5, .5, y + 1.25, -.35, Math.PI / 2)), K(.3, () => B(.16, .2, .6, .5, y + 1.25, .3)), K(.15, () => B(.36, .3, .4, -.45, y + .95, -.6)), K(1, () => C(.24, .8, 0, y + .4, -2.1, Math.PI / 2, 0, 14)), K(.9, () => C(.095, 5, 0, y + .4, -4.6, Math.PI / 2, 0, 14)), K(.7, () => C(.15, .8, 0, y + .4, -4.5, Math.PI / 2, 0, 14)), K(.6, () => C(.125, .3, 0, y + .4, -7, Math.PI / 2, 0, 12)), K(.6, () => B(1.7, .4, .5, 0, y + .35, 1.95)), K(.4, () => C(.02, 2.6, -.8, y + 2, 1.3)), K(.4, () => C(.02, 2, .8, y + 1.7, 1.3))]; spin.at = [0, 0]; col = 0x5b5c42;
  } else if (kind == 'tank0') g = [B(3.4, .9, 7, 0, 1.15, 0), B(.7, 1, 7.2, 1.6, .7, 0), B(.7, 1, 7.2, -1.6, .7, 0), B(2.4, .8, 3.2, 0, 2, .3), C(.11, 5.4, 0, 2.05, -3.8, Math.PI / 2), B(.8, .4, .8, .5, 2.55, .5), ...wh(6, 1.6, 6, .42)];
  else if (kind == 'sam') g = [B(3, .8, 11, 0, 1.6, 0), B(2.8, 1.8, 2.4, 0, 2.6, -4.6), ...wh(4, 1.3, 9, .65), ...[[-.75, 2.9], [.75, 2.9], [-.75, 4.1], [.75, 4.1]].map(([x, y]) => C(.52, 7.4, x, y + 1.6, 1.4, Math.PI / 2 - .75))];
  else if (kind == 'lsam') g = [B(3.1, .9, 13, 0, 1.7, 0), B(2.9, 2, 2.6, 0, 2.9, -5.6), ...wh(5, 1.4, 11, .68), ...[[-.8, 0], [.8, 0], [-.8, 1.7], [.8, 1.7]].map(([x, z]) => C(.66, 8.6, x, 6.4, 3 + z)), B(2.8, .5, 3.6, 0, 2.3, 3.8)];
  else if (kind == 'manpad') g = [...[-.9, .9].map(x => C(.24, 1.1, x, 1, 0)), ...[-.9, .9].map(x => C(.15, .3, x, 1.75, 0)), C(.09, 1.7, .9, 1.75, -.2, Math.PI / 2 - .5), B(4, .8, .8, 0, .4, -1.3), B(.8, .8, 2, -2, .4, -.4), B(.8, .8, 2, 2, .4, -.4)];
  else if (kind == 'aaa') g = [B(3.2, 1.1, 6.6, 0, 1.2, 0), ...wh(6, 1.5, 5.6, .42), B(2.6, 1.2, 2.8, 0, 2.3, 0), ...[-1.1, -.8, .8, 1.1].map(x => C(.07, 3.6, x, 3.3, -2, Math.PI / 2 - .6)), B(1.6, 1, .2, 0, 3.6, 1.3)];
  else if (kind == 'art') g = [B(3.2, 1.1, 6.8, 0, 1.2, 0), ...wh(6, 1.5, 5.8, .42), B(2.9, 1.5, 3.6, 0, 2.5, 1), C(.17, 7.4, 0, 4.2, -3.2, Math.PI / 2 - .5)];
  else if (kind == 'radar') g = [B(3, .8, 9, 0, 1.6, 0), ...wh(4, 1.3, 7, .6), B(2.7, 1.7, 2.2, 0, 2.6, -3.6), C(.35, 5, 0, 4, 1)], spin = [B(7, 4.4, .3, 0, 7.4, 0, -.2), ...[-1.6, -.5, .6, 1.7].map(y => K(.45, () => B(6.8, .14, .5, 0, 7.4 + y, -.1, -.2))), K(.4, () => B(1.2, .8, 1.6, 0, 6.6, 1))];
  else { g = [B(34, 8, 24, 0, 4, 0), B(22, 5, 15, 0, 10.5, 0), C(.25, 22, 8, 18, 0), C(.25, 16, -7, 16, 3), B(8, 3, 26, 0, 1.5, 0)]; col = 0x57544c; }
  const m = new THREE.Mesh(mergeGeo(g), new THREE.MeshStandardMaterial({ color: col, map: gndTex(), vertexColors: true, roughness: .82, metalness: .12 })); m.userData.col = col; if (spin) { const s = m.userData.spin = new THREE.Mesh(mergeGeo(spin), m.material); s.position.set(spin.at?.[0] || 0, 0, spin.at?.[1] ?? 1); m.add(s); }
  if (spin) spin.at && (m.userData.spin.position.x = spin.at[0]); if (kind != 'hq') m.scale.setScalar(1.5); return m;
}
