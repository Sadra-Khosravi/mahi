/* ───────────────────────── 2. Service catalog ─────────────────────────
   Row: id | fa | en | category | colour | glyph | currency | plans | cancel difficulty 1–3 | fa description | en description
   Plan: [fa name, en name, price, cycle, source, before tax?], prices of 5 Dey 1405 (2026-12-26).
   source: 1 read on the provider's own page, 2 from a price report, none: an estimate.
   cycle: w weekly, m monthly, q every 3 months, h every 6 months, y yearly. A price of 0 means "type your own amount". */
import type { CatKey, Cur, Cycle } from './types';

export const PRICES_AT = '2026-12-26';
export interface Plan { fa: string; en: string; price: number; cycle: Cycle; src: 0 | 1 | 2; tax: boolean }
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
type RawPlan = [string, string, number, string, number?, boolean?];
type Raw = [string, string, string, string, string, string, string, RawPlan[], number, string, string];
const PM = (p: number, v?: number): RawPlan => ['ماهانه', 'Monthly', p, 'm', v];
const PQ = (p: number, v?: number): RawPlan => ['سه‌ماهه', '3 months', p, 'q', v];
const PH = (p: number, v?: number): RawPlan => ['شش‌ماهه', '6 months', p, 'h', v];
const PY = (p: number, v?: number): RawPlan => ['سالانه', 'Yearly', p, 'y', v];
const RAW: Raw[] = [
  // ── Iranian services
  ['filimo','فیلیمو','Filimo','fun','#f6b500','ف','IRT',[['با تبلیغ','With ads',248000,'m',2,true],['با تبلیغ سه‌ماهه','With ads, 3 months',698000,'q',2,true],['با تبلیغ شش‌ماهه','With ads, 6 months',1288000,'h',2,true],['با تبلیغ سالانه','With ads, yearly',2198000,'y',2,true],['بدون تبلیغ','Without ads',718000,'m',2,true],['بدون تبلیغ سه‌ماهه','Without ads, 3 months',1968000,'q',2,true],['بدون تبلیغ شش‌ماهه','Without ads, 6 months',3278000,'h',2,true],['بدون تبلیغ سالانه','Without ads, yearly',5738000,'y',2,true]],1,'فیلم، سریال و برنامه‌های اختصاصی','Iranian films, series and originals'],
  ['namava','نماوا','Namava','fun','#1b6cf2','ن','IRT',[PM(209000,2),PQ(627000,2),PH(1254000,2),PY(2508000,2)],1,'فیلم و سریال، با آرشیو دوبله','Films and series, with dubbed classics'],
  ['filmnet','فیلم‌نت','Filmnet','fun','#e5164a','ف','IRT',[PM(195000,2),PQ(574000,2)],1,'سریال‌های اختصاصی و پخش زنده','Original series and live TV'],
  ['aparat','آپارات','Aparat','fun','#ed145b','si:aparat','IRT',[['اشتراک کانال','Channel subscription',0,'m']],1,'تماشا رایگان است؛ مبلغ اشتراک کانالت را وارد کن','Free to watch; enter what a channel costs you'],
  ['rubika','روبیکا','Rubika','fun','#7a2fd0','ر','IRT',[['خرید داخل برنامه','In-app purchase',0,'m']],1,'پیام‌رسان رایگان؛ مبلغ خریدت را وارد کن','Free messenger; enter what you pay for extras'],
  ['eitaa','ایتا','Eitaa','fun','#f07f13','ا','IRT',[['خرید داخل برنامه','In-app purchase',0,'m']],1,'پیام‌رسان رایگان؛ مبلغ خریدت را وارد کن','Free messenger; enter what you pay for extras'],
  ['bale','بله','Bale','fun','#12b39a','ب','IRT',[['خرید داخل برنامه','In-app purchase',0,'m'],['هوش مصنوعی، اقتصادی','AI, Economy',347000,'m',2]],1,'پیام‌رسان با کیف پول و پرداخت','Messenger with a wallet and payments'],
  ['shad','شاد','Shad','learn','#17a2e0','ش','IRT',[['خدمات آموزشی','Learning extras',0,'m']],1,'شبکهٔ آموزشی دانش‌آموزان؛ پایه رایگان','School network; the basics are free'],
  ['gapgpt','گپ‌جی‌پی‌تی','GapGPT','ai','#0d9276','گ','IRT',[['اکو','Eco',219000,'m',2,true],['پلاس','Plus',539000,'m',2,true],['پرو','Pro',1699000,'m',2,true],['پرومکس','Pro Max',4499000,'m',2,true],['تیمی، هر نفر','Team, per person',1200000,'m',1,true]],1,'چت با مدل‌های روز، با اینترنت داخلی','Chat with current models from inside Iran'],
  ['zigap','زیگپ','Zigap','ai','#5b3df5','ز','IRT',[['پرو','Pro',397000,'m',2,true],['پایه سالانه','Basic, yearly',880000,'y',2,true]],1,'دستیار فارسی برای متن و تصویر','Persian assistant for text and images'],
  ['hoosha','هوشا','Hoosha','ai','#0b5cd6','ه','IRT',[['بستهٔ اعتباری','Credit pack',1180000,'m',1,true],['بستهٔ اعتباری بزرگ','Large credit pack',9290000,'m',1,true]],1,'بستهٔ اعتباری، نه اشتراک','Credit packs, not a subscription'],
  ['mci','همراه اول','Hamrah Aval','net','#00a7c7','ه','IRT',[['۱ گیگ، ۳۰ روزه','1 GB, 30 days',30657,'m',2],['۵ گیگ، ۳۰ روزه','5 GB, 30 days',68926,'m',2],['۳۰ گیگ، ۳۰ روزه','30 GB, 30 days',395010,'m',2],['۵۰ گیگ، ۳۰ روزه','50 GB, 30 days',590590,'m',2],['قبض ماهانه','Postpaid bill',180000,'m']],1,'بستهٔ اینترنت و قبض سیم‌کارت','Mobile data and SIM bill'],
  ['irancell','ایرانسل','Irancell','net','#f7c600','ا','IRT',[['۱ گیگ، ۳۰ روزه','1 GB, 30 days',30657,'m',1],['۵ گیگ، ۳۰ روزه','5 GB, 30 days',68926,'m',1],['۳۰ گیگ، ۳۰ روزه','30 GB, 30 days',395010,'m',1],['۵۰ گیگ، ۳۰ روزه','50 GB, 30 days',590590,'m',1],['TD-LTE، ۳۰ گیگ','TD-LTE, 30 GB',123190,'m',2]],1,'بستهٔ اینترنت همراه و خانگی','Mobile and home data'],
  ['rightel','رایتل','RighTel','net','#8d1b7e','ر','IRT',[['بستهٔ ۳۰ روزه','30-day data',75000,'m']],1,'بستهٔ اینترنت همراه','Mobile data'],
  ['shatel','شاتل','Shatel','net','#e4002b','ش','IRT',[['۴ مگ، ۴۱ گیگ','4 Mbps, 41 GB',412700,'m',2],['۱۶ مگ نقره‌ای','16 Mbps Silver',525280,'m',2],['۱۶ مگ پلاتین','16 Mbps Platinum',745040,'m',2],['۱۶ مگ، ۴۱۰ گیگ','16 Mbps, 410 GB',1043000,'m',2]],2,'اینترنت خانگی ADSL و فیبر','Home ADSL and fibre'],
  ['asiatech','آسیاتک','Asiatech','net','#0068b3','آ','IRT',[['۱۶ مگ، ۲۰ گیگ','16 Mbps, 20 GB',247500,'m',2],['۱۶ مگ، ۴۰۰ گیگ','16 Mbps, 400 GB',1100000,'m',2]],2,'اینترنت خانگی و TD-LTE','Home internet and TD-LTE'],
  ['mobinnet','مبین‌نت','MobinNet','net','#ee7203','م','IRT',[['۸۰ گیگ','80 GB',300000,'m',2],['۲۰۰ گیگ','200 GB',620000,'m',2]],2,'اینترنت بی‌سیم خانه، بدون خط تلفن','Wireless home internet, no phone line'],
  ['hiweb','های‌وب','HiWEB','net','#0a9b48','ه','IRT',[['۸ مگ زمرد','8 Mbps Emerald',530000,'m',2],['۱۶ مگ زمرد','16 Mbps Emerald',750000,'m',2]],2,'اینترنت خانگی شهری و روستایی','Home internet, city and village'],
  ['sabanet','صبانت','Sabanet','net','#d71f35','ص','IRT',[['۸ مگ، ۲۰۰ گیگ','8 Mbps, 200 GB',447000,'m',2],['۱۶ مگ، ۳۰۰ گیگ','16 Mbps, 300 GB',600000,'m',2]],2,'اینترنت پرسرعت خانه','High-speed home internet'],
  ['snappplus','اسنپ‌پرو','Snapp Pro','shop','#0fae5b','ا','IRT',[PM(65000,1),PQ(165000,1),PH(245000,1)],1,'تخفیف سفر و ارسال رایگان','Ride discounts and free delivery'],
  ['snappfood','اسنپ‌فود پرو','SnappFood Pro','shop','#ff00a6','ا','IRT',[['قیمت داخل اپ','Price shown in the app',0,'m']],1,'قیمتش فقط داخل اپ است؛ مبلغ خودت را وارد کن','Priced inside the app; enter what you pay'],
  ['digiplus','دیجی‌پلاس','DigiPlus','shop','#ef394e','د','IRT',[PM(330000,2),PQ(657800,2),PH(1207800,2),PY(2186800,2)],1,'ارسال رایگان و ضمانت بازگشت بیشتر','Free delivery and longer returns'],
  ['tapsi','تپسی','Tapsi','shop','#ff5722','ت','IRT',[PM(119000)],1,'تخفیف سفرهای شهری','City ride discounts'],
  ['divar','دیوار','Divar','shop','#a62626','د','IRT',[['نردبان و تمدید آگهی','Listing boost',0,'m']],1,'اشتراک ندارد؛ هزینهٔ نردبان را وارد کن','No subscription; enter what a boost costs'],
  ['sheypoor','شیپور','Sheypoor','shop','#1f7ae0','ش','IRT',[['ارتقای آگهی','Listing upgrade',85000,'m']],1,'آگهی و فروشگاه آنلاین','Listings and online shop'],
  ['zarinpal','زرین‌پال','Zarinpal','work','#f2b600','ز','IRT',[['خدمات درگاه','Gateway services',0,'m']],2,'درگاه پرداخت؛ کارمزد خودت را وارد کن','Payment gateway; enter your own fees'],
  ['idpay','آیدی‌پی','IDPay','work','#3ba7e0','آ','IRT',[['خدمات درگاه','Gateway services',0,'m']],2,'درگاه پرداخت؛ کارمزد خودت را وارد کن','Payment gateway; enter your own fees'],
  ['bazaar','کافه‌بازار','Cafe Bazaar','shop','#0ea960','ک','IRT',[['اشتراک برنامه‌ها','App subscription',0,'m'],['توسعه‌دهنده سالانه','Developer, yearly',40000,'y',2]],1,'اشتراک برنامه و بازی اندروید','Android app and game subscriptions'],
  ['myket','مایکت','Myket','shop','#1565d8','م','IRT',[['اشتراک برنامه‌ها','App subscription',0,'m']],1,'اشتراک برنامه و بازی اندروید','Android app and game subscriptions'],
  ['taaghche','طاقچه بی‌نهایت','Taaghche','learn','#1ba8a0','ط','IRT',[['ماهانه','Monthly',149000,'m'],['سالانه، کمپین','Yearly, on sale',312000,'y']],1,'بیش از ۶۰ هزار کتاب صوتی و متنی','Over 60,000 ebooks and audiobooks'],
  ['fidibo','فیدی‌پلاس','Fidibo Plus','learn','#ff6f1a','ف','IRT',[['ماهانه','Monthly',0,'m'],['سالانه، کمپین','Yearly, on sale',350000,'y']],1,'کتابخانهٔ صوتی و الکترونیک','Ebook and audiobook library'],
  ['ketabrah','کتابراه','Ketabrah','learn','#2e7d32','ک','IRT',[['خرید کتاب','Buying books',0,'m']],1,'اشتراک ندارد؛ خرید کتاب را وارد کن','No subscription; enter what you spend on books'],
  ['iraninsure','بیمهٔ ایران','Iran Insurance','home','#0c7a3e','ب','IRT',[['قسط بیمه','Instalment',1800000,'m'],['شخص ثالث','Car, third party',18000000,'y']],3,'بیمهٔ خودرو، عمر و درمان','Car, life and health cover'],
  ['asiainsure','بیمهٔ آسیا','Asia Insurance','home','#0a57a4','آ','IRT',[['قسط بیمه','Instalment',1700000,'m'],['شخص ثالث','Car, third party',17500000,'y']],3,'بیمهٔ خودرو، عمر و درمان','Car, life and health cover'],
  ['alborzinsure','بیمهٔ البرز','Alborz Insurance','home','#c8102e','ا','IRT',[['قسط بیمه','Instalment',1700000,'m'],['شخص ثالث','Car, third party',17500000,'y']],3,'بیمهٔ خودرو، عمر و درمان','Car, life and health cover'],
  ['gym','باشگاه ورزشی','Gym','learn','#ff3d57','ic:gym','IRT',[PM(1800000),PQ(4800000),PY(16000000)],2,'شهریهٔ باشگاه یا استخر','Gym or pool membership'],
  ['language','کلاس زبان','Language class','learn','#3d5afe','ic:chat','IRT',[['ترمی','Per term',4200000,'q'],PM(1600000)],2,'شهریهٔ ترم یا کلاس خصوصی','Term fees or private lessons'],
  ['rent','اجاره خانه','Rent','home','#37474f','ic:home','IRT',[PM(25000000)],3,'اجارهٔ ماهانهٔ خانه یا دفتر','Monthly rent for a home or office'],
  ['loan','قسط وام','Loan instalment','home','#00695c','ic:bank','IRT',[PM(6800000)],3,'قسط بانک یا وام','Bank or loan instalment'],
  ['building','شارژ ساختمان','Building charge','home','#8d6e3f','ic:building','IRT',[PM(1500000)],3,'شارژ ماهانهٔ ساختمان','Monthly building charge'],
  // ── Foreign services
  ['spotify','اسپاتیفای','Spotify','fun','#1ed760','si:spotify','USD',[['دانشجویی','Student',6.99,'m',1],['تکی','Individual',12.99,'m',1],['دونفره','Duo',18.99,'m',1],['خانواده','Family',21.99,'m',1]],1,'موسیقی و پادکست بدون تبلیغ','Music and podcasts without ads'],
  ['netflix','نتفلیکس','Netflix','fun','#e50914','si:netflix','USD',[['با تبلیغ','With ads',8.99,'m',2],['استاندارد','Standard',19.99,'m',2],['پرمیوم','Premium',26.99,'m',2]],1,'فیلم و سریال جهانی','Films and series from around the world'],
  ['youtube','یوتیوب پرمیوم','YouTube Premium','fun','#ff0033','si:youtube','USD',[['لایت','Lite',8.99,'m',2],['تکی','Individual',15.99,'m',2],['دانشجویی','Student',8.99,'m',2],['خانواده','Family',26.99,'m',2],['تکی سالانه','Individual, yearly',159.99,'y',2]],1,'ویدیو و موزیک بدون تبلیغ','Video and music without ads'],
  ['applemusic','اپل موزیک','Apple Music','fun','#fa2d48','si:applemusic','USD',[['دانشجویی','Student',6.99,'m',2],['تکی','Individual',11.99,'m',2],['خانواده','Family',19.99,'m',2]],1,'موسیقی با کیفیت لاسلس','Lossless music streaming'],
  ['icloud','آی‌کلاد','iCloud+','work','#3a8bfd','si:icloud','USD',[['۵۰ گیگ','50 GB',0.99,'m',1],['۲۰۰ گیگ','200 GB',2.99,'m',1],['۲ ترابایت','2 TB',9.99,'m',1],['۶ ترابایت','6 TB',29.99,'m',1],['۱۲ ترابایت','12 TB',59.99,'m',1]],1,'فضای ابری آیفون و مک','Storage for iPhone and Mac'],
  ['chatgpt','چت‌جی‌پی‌تی','ChatGPT','ai','#0f0f0f','si:openai','USD',[['گو','Go',8,'m',2],['پلاس','Plus',20,'m',2],['پرو','Pro',100,'m',2],['پرو','Pro',200,'m',2],['پرو','Pro',500,'m',2]],1,'دستیار هوش مصنوعی OpenAI','OpenAI’s AI assistant'],
  ['claude','کلاد','Claude','ai','#d97757','si:claude','USD',[['پرو','Pro',20,'m',1],['پرو سالانه','Pro, yearly',200,'y',1],['مکس','Max',100,'m',1],['اولترا','Ultra',200,'m',1]],1,'دستیار هوش مصنوعی Anthropic','Anthropic’s AI assistant'],
  ['gemini','گوگل AI، جمینای','Google AI, Gemini','ai','#4a7dff','si:googlegemini','USD',[['پلاس','AI Plus',4.99,'m',2],['پرو','AI Pro',19.99,'m',1],['پلاس','AI Plus',9.99,'m',2],['اولترا','AI Ultra',99.99,'m',2],['اولترا','AI Ultra',199.99,'m',2]],1,'هوش مصنوعی گوگل؛ حالا Google AI Pro','Google’s AI plan, now named Google AI Pro'],
  ['notion','نوشن','Notion','work','#191919','si:notion','USD',[['پلاس','Plus',12,'m',2],['پلاس سالانه','Plus, yearly',120,'y',2],['بیزنس','Business',24,'m',2],['بیزنس سالانه','Business, yearly',240,'y',2]],1,'یادداشت، پایگاه داده و همکاری','Notes, databases and teamwork'],
  ['figma','فیگما','Figma','work','#f24e1e','si:figma','USD',[['فول سالانه','Full seat, yearly',192,'y',2],['دِو سالانه','Dev seat, yearly',144,'y',2],['کولب سالانه','Collab seat, yearly',36,'y',2],['حرفه‌ای ماهانه','Professional, monthly',20,'m']],1,'طراحی رابط و پروتوتایپ','Interface design and prototyping'],
  ['googleone','گوگل وان','Google One','work','#4285f4','si:google','USD',[['۱۰۰ گیگ','100 GB',1.99,'m',2],['۲۰۰ گیگ','200 GB',2.99,'m',2],['۱۰۰ گیگ سالانه','100 GB, yearly',19.99,'y',2]],1,'فضای درایو، فوتوز و جیمیل','Drive, Photos and Gmail storage'],
  ['dropbox','دراپ‌باکس','Dropbox','work','#0061ff','si:dropbox','USD',[['پلاس','Plus',11.99,'m',2],['پلاس سالانه','Plus, yearly',119.88,'y',2]],1,'همگام‌سازی و اشتراک فایل','File sync and sharing'],
  ['telegram','تلگرام پرمیوم','Telegram Premium','fun','#26a5e4','si:telegram','USD',[['اپ‌استور','App Store',4.99,'m',2],['مستقیم','Direct',3.99,'m',2],['اپ‌استور سالانه','App Store, yearly',35.99,'y',2],['مستقیم سالانه','Direct, yearly',28.99,'y',2]],1,'سرعت دانلود و امکانات بیشتر','Faster downloads and extras'],
  ['discord','دیسکورد نیترو','Discord Nitro','fun','#5865f2','si:discord','USD',[['بیسیک','Basic',2.99,'m',1],['نیترو','Nitro',9.99,'m',1],['بیسیک سالانه','Basic, yearly',29.99,'y',1],['نیترو سالانه','Nitro, yearly',99.99,'y',1]],1,'ایموجی، آپلود و بوست سرور','Emoji, uploads and server boosts'],
  ['x','ایکس پرمیوم','X Premium','fun','#0f0f0f','si:x','USD',[['بیسیک','Basic',3,'m'],['پرمیوم','Premium',8,'m'],['پرمیوم پلاس','Premium+',40,'m']],1,'تیک آبی و تبلیغ کمتر','Blue tick and fewer ads'],
  ['adobe','ادوبی کریتیو کلاد','Adobe Creative Cloud','work','#eb1000','A','USD',[['عکاسی','Photography',19.99,'m',2],['استاندارد','Standard',54.99,'m',2],['پرو','Pro',69.99,'m',2],['تک برنامه','Single app',22.99,'m']],3,'فتوشاپ، ایلوستریتور و بقیه','Photoshop, Illustrator and the rest'],
  ['m365','مایکروسافت ۳۶۵','Microsoft 365','work','#d83b01','ic:ms','USD',[['شخصی','Personal',9.99,'m',1],['خانواده','Family',12.99,'m',1],['پرمیوم','Premium',19.99,'m',1],['شخصی سالانه','Personal, yearly',99.99,'y',2]],1,'ورد، اکسل و یک ترابایت فضا','Word, Excel and 1 TB of storage'],
  ['canva','کانوا پرو','Canva Pro','work','#00b7bd','C','USD',[PM(18,2),PY(144,2)],1,'طراحی سریع برای همه','Quick design for everyone'],
  ['duolingo','دولینگو سوپر','Super Duolingo','learn','#58cc02','si:duolingo','USD',[PM(12.99),PY(83.88,2)],1,'یادگیری زبان بدون تبلیغ','Language learning without ads'],
  ['psplus','پلی‌استیشن پلاس','PlayStation Plus','fun','#0070d1','si:playstation','USD',[['اسنشال','Essential',10.99,'m',2],['اسنشال سه‌ماهه','Essential, 3 months',27.99,'q',2],['اسنشال سالانه','Essential, yearly',79.99,'y',2],['اکسترا','Extra',16.99,'m',2],['اکسترا سه‌ماهه','Extra, 3 months',43.99,'q',2],['اکسترا سالانه','Extra, yearly',134.99,'y',2],['پرمیوم','Premium',19.99,'m',2],['پرمیوم سه‌ماهه','Premium, 3 months',54.99,'q',2],['پرمیوم سالانه','Premium, yearly',159.99,'y',2]],2,'بازی آنلاین و بازی‌های ماهانه','Online play and monthly games'],
  ['gamepass','ایکس‌باکس گیم‌پس','Xbox Game Pass','fun','#107c10','ic:xbox','USD',[['اسنشال','Essential',9.99,'m',2],['پرمیوم','Premium',14.99,'m',2],['پی‌سی','PC',13.99,'m',2],['آلتیمیت','Ultimate',22.99,'m',2]],1,'صدها بازی کنسول و پی‌سی','Hundreds of console and PC games'],
  ['vpn','وی‌پی‌ان','VPN','net','#4b5bd7','ic:shield','USD',[PM(14.99,2),PY(59.88)],2,'سرویس اتصال امن','Secure connection service'],
  ['domain','تمدید دامنه','Domain renewal','work','#00796b','ic:globe','USD',[PY(12)],1,'تمدید سالانهٔ دامنه','Yearly domain renewal'],
  ['hosting','هاست و سرور','Hosting','work','#5d4bd0','ic:server','EUR',[PM(4.99),PY(54)],2,'هاست، سرور مجازی یا ابری','Shared, VPS or cloud hosting']
];

export const CATALOG: Service[] = RAW.map(([id, fa, en, cat, color, glyph, cur, plans, hard, dfa, den]) => ({
  id, fa, en, cat: cat as CatKey, color, glyph, cur: cur as Cur, hard: hard as 1 | 2 | 3, dfa, den,
  plans: plans.map(([pf, pe, price, cycle, src = 0, tax = false]) => ({ fa: pf, en: pe, price, cycle: cycle as Cycle, src: src as 0 | 1 | 2, tax }))
}));
export const CAT_BY_ID: Record<string, Service> = Object.fromEntries(CATALOG.map(c => [c.id, c]));
/* Iranian services come first in the list; everything from Spotify on is foreign. */
const FIRST_FOREIGN = CATALOG.findIndex(c => c.id === 'spotify');
export const isIranian = (c: Service) => CATALOG.indexOf(c) < FIRST_FOREIGN;
