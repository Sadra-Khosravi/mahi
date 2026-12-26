/* ───────────────────────── 2. Service catalog ─────────────────────────
   Row: id | fa | en | category | colour | glyph | currency | plans | cancel difficulty 1–3 | fa description | en description
   Plan: [fa name, en name, price, cycle, checked?]. `1` in the last slot means the price was
   read from the provider or a price report in autumn 1405 / late 2026; every other price is an estimate.
   cycle: w weekly, m monthly, q every 3 months, y yearly. A price of 0 means "type your own amount". */
import type { CatKey, Cur, Cycle } from './types';

export interface Plan { fa: string; en: string; price: number; cycle: Cycle; ok: boolean }
export interface Service { id: string; fa: string; en: string; cat: CatKey; color: string; glyph: string; cur: Cur; plans: Plan[]; hard: 1 | 2 | 3; dfa: string; den: string }

export const CATS: Record<CatKey, { fa: string; en: string; l: string; d: string }> = {
  fun:   { fa: 'فیلم، موسیقی، بازی', en: 'Film, music, games', l: '#f2552c', d: '#ee5a33' },
  ai:    { fa: 'هوش مصنوعی',         en: 'AI',                 l: '#00918f', d: '#00a39f' },
  work:  { fa: 'کار و ابزار',        en: 'Work and tools',     l: '#8a5cd1', d: '#8f66d6' },
  shop:  { fa: 'خرید و رفت‌وآمد',     en: 'Shopping and rides', l: '#c98500', d: '#b98000' },
  net:   { fa: 'اینترنت و سیم‌کارت',  en: 'Internet and SIM',   l: '#2f7de0', d: '#3f86e0' },
  learn: { fa: 'کتاب، کلاس، ورزش',   en: 'Books, classes, gym', l: '#d1437f', d: '#d1508a' },
  home:  { fa: 'خانه، بیمه، قسط',    en: 'Home, insurance, loans', l: '#5b8f1f', d: '#6a9a32' },
  other: { fa: 'متفرقه',             en: 'Other',              l: '#7b8287', d: '#8b9297' }
};
type RawPlan = [string, string, number, string, number?];
type Raw = [string, string, string, string, string, string, string, RawPlan[], number, string, string];
const PM = (p: number, v?: number): RawPlan => ['ماهانه', 'Monthly', p, 'm', v];
const PQ = (p: number, v?: number): RawPlan => ['سه‌ماهه', '3 months', p, 'q', v];
const PY = (p: number, v?: number): RawPlan => ['سالانه', 'Yearly', p, 'y', v];
const RAW: Raw[] = [
  // ── Iranian services
  ['filimo','فیلیمو','Filimo','fun','#f6b500','ف','IRT',[PM(218000,1),PQ(590000),PY(1990000)],1,'فیلم، سریال و برنامه‌های اختصاصی','Iranian films, series and originals'],
  ['namava','نماوا','Namava','fun','#1b6cf2','ن','IRT',[PM(160000,1),PQ(430000),PY(1450000)],1,'فیلم و سریال، با آرشیو دوبله','Films and series, with dubbed classics'],
  ['filmnet','فیلم‌نت','Filmnet','fun','#e5164a','ف','IRT',[PM(195000,1),PQ(530000),PY(1790000)],1,'سریال‌های اختصاصی و پخش زنده','Original series and live TV'],
  ['aparat','آپارات','Aparat','fun','#ed145b','si:aparat','IRT',[PM(99000),PY(890000)],1,'ویدیوی ایرانی، بدون تبلیغ','Iranian video, without ads'],
  ['rubika','روبیکا','Rubika','fun','#7a2fd0','ر','IRT',[['خرید داخل برنامه','In-app purchase',0,'m']],1,'پیام‌رسان رایگان؛ مبلغ خریدت را وارد کن','Free messenger; enter what you pay for extras'],
  ['eitaa','ایتا','Eitaa','fun','#f07f13','ا','IRT',[['خرید داخل برنامه','In-app purchase',0,'m']],1,'پیام‌رسان رایگان؛ مبلغ خریدت را وارد کن','Free messenger; enter what you pay for extras'],
  ['bale','بله','Bale','fun','#12b39a','ب','IRT',[['خرید داخل برنامه','In-app purchase',0,'m']],1,'پیام‌رسان با کیف پول و پرداخت','Messenger with a wallet and payments'],
  ['shad','شاد','Shad','learn','#17a2e0','ش','IRT',[['خدمات آموزشی','Learning extras',0,'m']],1,'شبکهٔ آموزشی دانش‌آموزان؛ پایه رایگان','School network; the basics are free'],
  ['gapgpt','گپ‌جی‌پی‌تی','GapGPT','ai','#0d9276','گ','IRT',[['اکو','Eco',219000,'m',1],['پلاس','Plus',539000,'m',1],['پرو','Pro',1699000,'m',1]],1,'چت با مدل‌های روز، با اینترنت داخلی','Chat with current models from inside Iran'],
  ['zigap','زیگپ','Zigap','ai','#5b3df5','ز','IRT',[PM(290000),PQ(780000)],1,'دستیار فارسی برای متن و تصویر','Persian assistant for text and images'],
  ['hoosha','هوشا','Hoosha','ai','#0b5cd6','ه','IRT',[PM(250000),PY(2400000)],1,'ابزارهای هوش مصنوعی فارسی','Persian AI tools'],
  ['mci','همراه اول','Hamrah Aval','net','#00a7c7','ه','IRT',[['بستهٔ ۳۰ روزه','30-day data',89000,'m'],['قبض ماهانه','Postpaid bill',180000,'m']],1,'بستهٔ اینترنت و قبض سیم‌کارت','Mobile data and SIM bill'],
  ['irancell','ایرانسل','Irancell','net','#f7c600','ا','IRT',[['۷ گیگ، ۳۰ روزه','7 GB, 30 days',45600,'m'],['TD-LTE، ۳۰ گیگ','TD-LTE, 30 GB',123190,'m',1]],1,'بستهٔ اینترنت همراه و خانگی','Mobile and home data'],
  ['rightel','رایتل','RighTel','net','#8d1b7e','ر','IRT',[['بستهٔ ۳۰ روزه','30-day data',75000,'m']],1,'بستهٔ اینترنت همراه','Mobile data'],
  ['shatel','شاتل','Shatel','net','#e4002b','ش','IRT',[['۱۶ مگ نقره‌ای','16 Mbps Silver',525280,'m',1],['۱۶ مگ پلاتین','16 Mbps Platinum',745040,'m',1]],2,'اینترنت خانگی ADSL و فیبر','Home ADSL and fibre'],
  ['asiatech','آسیاتک','Asiatech','net','#0068b3','آ','IRT',[['۸ مگ پرحجم','8 Mbps, large',500000,'m',1],['۱۶ مگ پرحجم','16 Mbps, large',725000,'m',1]],2,'اینترنت خانگی و TD-LTE','Home internet and TD-LTE'],
  ['mobinnet','مبین‌نت','MobinNet','net','#ee7203','م','IRT',[['۸۰ گیگ','80 GB',300000,'m',1],['۲۰۰ گیگ','200 GB',620000,'m',1]],2,'اینترنت بی‌سیم خانه، بدون خط تلفن','Wireless home internet, no phone line'],
  ['hiweb','های‌وب','HiWEB','net','#0a9b48','ه','IRT',[['۸ مگ زمرد','8 Mbps Emerald',530000,'m',1],['۱۶ مگ زمرد','16 Mbps Emerald',750000,'m',1]],2,'اینترنت خانگی شهری و روستایی','Home internet, city and village'],
  ['sabanet','صبانت','Sabanet','net','#d71f35','ص','IRT',[['۸ مگ، ۲۰۰ گیگ','8 Mbps, 200 GB',447000,'m',1],['۱۶ مگ، ۳۰۰ گیگ','16 Mbps, 300 GB',600000,'m',1]],2,'اینترنت پرسرعت خانه','High-speed home internet'],
  ['snappplus','اسنپ‌پلاس','Snapp Plus','shop','#0fae5b','ا','IRT',[PM(149000),PQ(390000)],1,'تخفیف سفر و ارسال رایگان','Ride discounts and free delivery'],
  ['snappfood','اسنپ‌فود پرو','SnappFood Pro','shop','#ff00a6','ا','IRT',[PM(129000),PQ(340000)],1,'ارسال رایگان از رستوران‌های منتخب','Free delivery from selected restaurants'],
  ['digiplus','دیجی‌پلاس','DigiPlus','shop','#ef394e','د','IRT',[PM(179000),PQ(470000),PY(1650000)],1,'ارسال رایگان و ضمانت بازگشت بیشتر','Free delivery and longer returns'],
  ['tapsi','تپسی','Tapsi','shop','#ff5722','ت','IRT',[PM(119000)],1,'تخفیف سفرهای شهری','City ride discounts'],
  ['divar','دیوار','Divar','shop','#a62626','د','IRT',[['نردبان و تمدید آگهی','Listing boost',95000,'m'],['پنل کسب‌وکار','Business panel',690000,'m']],1,'آگهی، نردبان و پنل کسب‌وکار','Listings, boosts and business panel'],
  ['sheypoor','شیپور','Sheypoor','shop','#1f7ae0','ش','IRT',[['ارتقای آگهی','Listing upgrade',85000,'m']],1,'آگهی و فروشگاه آنلاین','Listings and online shop'],
  ['zarinpal','زرین‌پال','Zarinpal','work','#f2b600','ز','IRT',[['خدمات درگاه','Gateway services',0,'m']],2,'درگاه پرداخت؛ کارمزد خودت را وارد کن','Payment gateway; enter your own fees'],
  ['idpay','آیدی‌پی','IDPay','work','#3ba7e0','آ','IRT',[['خدمات درگاه','Gateway services',0,'m']],2,'درگاه پرداخت؛ کارمزد خودت را وارد کن','Payment gateway; enter your own fees'],
  ['bazaar','کافه‌بازار','Cafe Bazaar','shop','#0ea960','ک','IRT',[['اشتراک برنامه‌ها','App subscription',99000,'m']],1,'اشتراک برنامه و بازی اندروید','Android app and game subscriptions'],
  ['myket','مایکت','Myket','shop','#1565d8','م','IRT',[['اشتراک برنامه‌ها','App subscription',89000,'m']],1,'اشتراک برنامه و بازی اندروید','Android app and game subscriptions'],
  ['taaghche','طاقچه بی‌نهایت','Taaghche','learn','#1ba8a0','ط','IRT',[PM(149000),PQ(390000),PY(1290000)],1,'بیش از ۶۰ هزار کتاب صوتی و متنی','Over 60,000 ebooks and audiobooks'],
  ['fidibo','فیدی‌پلاس','Fidibo Plus','learn','#ff6f1a','ف','IRT',[PM(129000),PQ(340000),PY(1150000)],1,'کتابخانهٔ صوتی و الکترونیک','Ebook and audiobook library'],
  ['ketabrah','کتابراه','Ketabrah','learn','#2e7d32','ک','IRT',[PM(99000),PY(890000)],1,'کتاب الکترونیکی و صوتی','Ebooks and audiobooks'],
  ['iraninsure','بیمهٔ ایران','Iran Insurance','home','#0c7a3e','ب','IRT',[['قسط بیمه','Instalment',1800000,'m'],['شخص ثالث','Car, third party',18000000,'y']],3,'بیمهٔ خودرو، عمر و درمان','Car, life and health cover'],
  ['asiainsure','بیمهٔ آسیا','Asia Insurance','home','#0a57a4','آ','IRT',[['قسط بیمه','Instalment',1700000,'m'],['شخص ثالث','Car, third party',17500000,'y']],3,'بیمهٔ خودرو، عمر و درمان','Car, life and health cover'],
  ['alborzinsure','بیمهٔ البرز','Alborz Insurance','home','#c8102e','ا','IRT',[['قسط بیمه','Instalment',1700000,'m'],['شخص ثالث','Car, third party',17500000,'y']],3,'بیمهٔ خودرو، عمر و درمان','Car, life and health cover'],
  ['gym','باشگاه ورزشی','Gym','learn','#ff3d57','ic:gym','IRT',[PM(1800000),PQ(4800000),PY(16000000)],2,'شهریهٔ باشگاه یا استخر','Gym or pool membership'],
  ['language','کلاس زبان','Language class','learn','#3d5afe','ic:chat','IRT',[['ترمی','Per term',4200000,'q'],PM(1600000)],2,'شهریهٔ ترم یا کلاس خصوصی','Term fees or private lessons'],
  ['rent','اجاره خانه','Rent','home','#37474f','ic:home','IRT',[PM(25000000)],3,'اجارهٔ ماهانهٔ خانه یا دفتر','Monthly rent for a home or office'],
  ['loan','قسط وام','Loan instalment','home','#00695c','ic:bank','IRT',[PM(6800000)],3,'قسط بانک یا وام','Bank or loan instalment'],
  ['building','شارژ ساختمان','Building charge','home','#8d6e3f','ic:building','IRT',[PM(1500000)],3,'شارژ ماهانهٔ ساختمان','Monthly building charge'],
  // ── Foreign services
  ['spotify','اسپاتیفای','Spotify','fun','#1ed760','si:spotify','USD',[PM(12.99,1)],1,'موسیقی و پادکست بدون تبلیغ','Music and podcasts without ads'],
  ['netflix','نتفلیکس','Netflix','fun','#e50914','si:netflix','USD',[['با تبلیغ','With ads',8.99,'m',1],['استاندارد','Standard',19.99,'m',1],['پرمیوم','Premium',26.99,'m',1]],1,'فیلم و سریال جهانی','Films and series from around the world'],
  ['youtube','یوتیوب پرمیوم','YouTube Premium','fun','#ff0033','si:youtube','USD',[['لایت','Lite',8.99,'m',1],PM(15.99,1),PY(159.99,1)],1,'ویدیو و موزیک بدون تبلیغ','Video and music without ads'],
  ['applemusic','اپل موزیک','Apple Music','fun','#fa2d48','si:applemusic','USD',[['دانشجویی','Student',6.99,'m',1],PM(11.99,1),['خانواده','Family',19.99,'m',1]],1,'موسیقی با کیفیت لاسلس','Lossless music streaming'],
  ['icloud','آی‌کلاد','iCloud+','work','#3a8bfd','si:icloud','USD',[['۵۰ گیگ','50 GB',0.99,'m',1],['۲۰۰ گیگ','200 GB',2.99,'m'],['۲ ترابایت','2 TB',9.99,'m']],1,'فضای ابری آیفون و مک','Storage for iPhone and Mac'],
  ['chatgpt','چت‌جی‌پی‌تی','ChatGPT Plus','ai','#0f0f0f','si:openai','USD',[['گو','Go',8,'m',1],['پلاس','Plus',20,'m',1],['پرو','Pro',100,'m',1]],1,'دستیار هوش مصنوعی OpenAI','OpenAI’s AI assistant'],
  ['claude','کلاد پرو','Claude Pro','ai','#d97757','si:claude','USD',[['پرو','Pro',20,'m',1],['پرو سالانه','Pro, yearly',204,'y',1],['مکس','Max',100,'m',1]],1,'دستیار هوش مصنوعی Anthropic','Anthropic’s AI assistant'],
  ['gemini','جمینای ادونسد','Gemini Advanced','ai','#4a7dff','si:googlegemini','USD',[['پلاس','AI Plus',4.99,'m',1],['پرو','AI Pro',19.99,'m',1]],1,'هوش مصنوعی گوگل؛ حالا Google AI Pro','Google’s AI plan, now named Google AI Pro'],
  ['notion','نوشن','Notion','work','#191919','si:notion','USD',[['پلاس','Plus',12,'m'],['پلاس سالانه','Plus, yearly',120,'y',1]],1,'یادداشت، پایگاه داده و همکاری','Notes, databases and teamwork'],
  ['figma','فیگما','Figma','work','#f24e1e','si:figma','USD',[['حرفه‌ای','Professional',20,'m'],['حرفه‌ای سالانه','Professional, yearly',180,'y',1]],1,'طراحی رابط و پروتوتایپ','Interface design and prototyping'],
  ['googleone','گوگل وان','Google One','work','#4285f4','si:google','USD',[['۱۰۰ گیگ','100 GB',1.99,'m'],['۱۰۰ گیگ سالانه','100 GB, yearly',19.99,'y',1],['۲ ترابایت','2 TB',9.99,'m']],1,'فضای درایو، فوتوز و جیمیل','Drive, Photos and Gmail storage'],
  ['dropbox','دراپ‌باکس','Dropbox','work','#0061ff','si:dropbox','USD',[['پلاس','Plus',11.99,'m'],['پلاس سالانه','Plus, yearly',119.88,'y',1]],1,'همگام‌سازی و اشتراک فایل','File sync and sharing'],
  ['telegram','تلگرام پرمیوم','Telegram Premium','fun','#26a5e4','si:telegram','USD',[PM(4.99),PY(39.99)],1,'سرعت دانلود و امکانات بیشتر','Faster downloads and extras'],
  ['discord','دیسکورد نیترو','Discord Nitro','fun','#5865f2','si:discord','USD',[['بیسیک','Basic',2.99,'m'],['نیترو','Nitro',9.99,'m',1]],1,'ایموجی، آپلود و بوست سرور','Emoji, uploads and server boosts'],
  ['x','ایکس پرمیوم','X Premium','fun','#0f0f0f','si:x','USD',[['بیسیک','Basic',3,'m'],['پرمیوم','Premium',8,'m'],['پرمیوم پلاس','Premium+',40,'m',1]],1,'تیک آبی و تبلیغ کمتر','Blue tick and fewer ads'],
  ['adobe','ادوبی کریتیو کلاد','Adobe Creative Cloud','work','#eb1000','A','USD',[['همهٔ برنامه‌ها','All apps',69.99,'m'],['تک برنامه','Single app',22.99,'m']],3,'فتوشاپ، ایلوستریتور و بقیه','Photoshop, Illustrator and the rest'],
  ['m365','مایکروسافت ۳۶۵','Microsoft 365','work','#d83b01','ic:ms','USD',[PM(9.99),PY(99.99,1)],1,'ورد، اکسل و یک ترابایت فضا','Word, Excel and 1 TB of storage'],
  ['canva','کانوا پرو','Canva Pro','work','#00b7bd','C','USD',[PM(15),PY(144,1)],1,'طراحی سریع برای همه','Quick design for everyone'],
  ['duolingo','دولینگو سوپر','Super Duolingo','learn','#58cc02','si:duolingo','USD',[PM(13.99,1),PY(83.88,1)],1,'یادگیری زبان بدون تبلیغ','Language learning without ads'],
  ['psplus','پلی‌استیشن پلاس','PlayStation Plus','fun','#0070d1','si:playstation','USD',[['اسنشال','Essential',10.99,'m',1],['اسنشال سه‌ماهه','Essential, 3 months',27.99,'q',1],['اسنشال سالانه','Essential, yearly',79.99,'y',1],['اکسترا','Extra',16.99,'m',1]],2,'بازی آنلاین و بازی‌های ماهانه','Online play and monthly games'],
  ['gamepass','ایکس‌باکس گیم‌پس','Xbox Game Pass','fun','#107c10','ic:xbox','USD',[['پی‌سی','PC',13.99,'m',1],['آلتیمیت','Ultimate',22.99,'m',1]],1,'صدها بازی کنسول و پی‌سی','Hundreds of console and PC games'],
  ['vpn','وی‌پی‌ان','VPN','net','#4b5bd7','ic:shield','USD',[PM(14.99,1),PY(59.88)],2,'سرویس اتصال امن','Secure connection service'],
  ['domain','تمدید دامنه','Domain renewal','work','#00796b','ic:globe','USD',[PY(12)],1,'تمدید سالانهٔ دامنه','Yearly domain renewal'],
  ['hosting','هاست و سرور','Hosting','work','#5d4bd0','ic:server','EUR',[PM(4.99),PY(54)],2,'هاست، سرور مجازی یا ابری','Shared, VPS or cloud hosting']
];

export const CATALOG: Service[] = RAW.map(([id, fa, en, cat, color, glyph, cur, plans, hard, dfa, den]) => ({
  id, fa, en, cat: cat as CatKey, color, glyph, cur: cur as Cur, hard: hard as 1 | 2 | 3, dfa, den,
  plans: plans.map(([pf, pe, price, cycle, ok]) => ({ fa: pf, en: pe, price, cycle: cycle as Cycle, ok: !!ok }))
}));
export const CAT_BY_ID: Record<string, Service> = Object.fromEntries(CATALOG.map(c => [c.id, c]));
/* Iranian services come first in the list; everything from Spotify on is foreign. */
const FIRST_FOREIGN = CATALOG.findIndex(c => c.id === 'spotify');
export const isIranian = (c: Service) => CATALOG.indexOf(c) < FIRST_FOREIGN;
