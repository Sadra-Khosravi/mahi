<div align="center"><img src="public/icon-192.png" width="96" alt="ماهی"><h1>ماهی · Mahi</h1><p>همهٔ اشتراک‌هایت روی یک تقویم شمسی<br>All your subscriptions on one calendar, in Persian and English</p></div>

## ماهی چیست؟

تقویم اشتراک‌ها: فیلیمو، اسپاتیفای، اینترنت، اجاره و هر چیز دیگری که تکرار می‌شود. می‌بینی بعدی کِی می‌رسد، این ماه چقدر مانده و پولت کجا می‌رود.

- تقویم شمسی و میلادی، با یک لمس از این به آن، نمای ماه، هفته، سال و فهرست
- افزودن با یک جمله: «نتفلیکس ۱۵ دلار ۲۵ هر ماه»
- تقسیم هزینه با بقیه؛ فقط سهم خودت حساب می‌شود و پیام درخواست سهم آماده است
- مرور هر ماه به شکل استوری: جمع، سنگین‌ترین، دسته‌ها و مقایسه با ماه قبل
- چند تمدید در یک روز، در حباب همان روز باز می‌شود
- ۶۴ سرویس ایرانی و خارجی با لوگو و قیمت حدودی که می‌توانی عوضش کنی
- تبدیل دلار و یورو به تومان با نرخی که خودت می‌گذاری
- یادآوری، بودجه، تاریخچهٔ قیمت، کارت ماه، خروجی تقویم گوشی و اکسل، پشتیبان
- بدون ثبت‌نام و بدون سرور؛ داده‌ها فقط روی دستگاه خودت می‌مانند و بدون اینترنت هم کار می‌کند

## How it is built

React 19, TypeScript, Vite, Tailwind CSS 4, Motion, Radix, Vaul, Sonner and Zustand. One source gives three builds:

| Build | Command | Result |
|---|---|---|
| Web: landing page at `/`, app at `/app/` | `npm run build` | `dist` |
| App alone, for Windows, Android and iOS | `npm run build:native` | `dist-native` |
| App alone in one HTML file | `npm run build:single` | `dist-single` |

`src/lib` holds everything without a screen (calendar maths, data, catalog, exports), `src/app` the app, `src/landing` the landing page.

```sh
npm ci            # Node 24, see .nvmrc
npm run dev       # http://localhost:5173 and http://localhost:5173/app/
npm test
```

### Windows (Tauri)

```sh
npx tauri build --bundles nsis
```

### Android (Capacitor)

```sh
npm run sync && cd android && ./gradlew assembleRelease
```

Without a key the APK is signed with your debug key, which is fine for trying it. For a real release set `MAHI_KEYSTORE` (path) and `MAHI_KEYSTORE_PASSWORD`. Keep that key: Android only updates an app signed with the same one.

### iPhone and iPad (Capacitor)

`npm run sync`, then open `ios/App/App.xcodeproj` in Xcode on a Mac. Installing on phones and the App Store need an Apple developer account. Without one, open the site in Safari and choose **Add to Home Screen**.

## The film on the landing page

The app in the phone is filmed from the app itself, once for each language and theme. It needs Playwright and ffmpeg:

```sh
node tools/film/film.mjs <url>/app/ <fa|en> <light|dark> out.mp4
```

## Publishing

- **Site:** Cloudflare builds and publishes every push to `main` (`wrangler.jsonc`): build command `npm run build`, deploy command `npx wrangler deploy`.
- **Installers:** run the **Release** workflow in the Actions tab. It builds Windows, Android and iOS, then puts the Windows and Android files in `public/download`, so the site offers them. It needs two repository secrets: `MAHI_KEYSTORE_BASE64` and `MAHI_KEYSTORE_PASSWORD`.

## Credits

Service names and logos belong to their owners and only identify the services. Logo sources: [persianlabs/icons](https://github.com/persianlabs/icons) (MIT, © 2026 Persian Labs contributors), persian-simple-icons, [homarr-labs/dashboard-icons](https://github.com/homarr-labs/dashboard-icons) (Apache-2.0), [gilbarbara/logos](https://github.com/gilbarbara/logos) and [Simple Icons](https://simpleicons.org) (CC0); a few were traced from the services’ own site icons. Fonts: Inter (OFL) and IRANSansX, © FontIran. IRANSansX is a commercial font with its own licence from [fontiran.com](https://fontiran.com); it is not covered by this repository, so get your own licence before using it elsewhere.

Powered by [Ensanic](https://github.com/Ensanic).
