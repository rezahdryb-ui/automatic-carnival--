# راه‌اندازی سامانه خرجی پرسنل با Supabase

این نسخه از Supabase برای پایگاه داده مشترک و ورود Google استفاده می‌کند.

## ۱) ساخت پروژه
1. وارد https://supabase.com شوید و یک پروژه جدید بسازید.
2. Region نزدیک کاربران را انتخاب کنید و برای Database Password یک رمز قوی تعیین کنید.
3. از Project Settings → API این دو مقدار را بردارید: Project URL و anon / publishable public key.
4. فقط همین دو مقدار را در تنظیمات سایت وارد کنید. هرگز service_role key را در سایت یا GitHub قرار ندهید.

## ۲) ساخت جدول‌ها و سیاست‌های امنیتی
1. در Supabase وارد SQL Editor → New query شوید.
2. تمام محتوای فایل supabase/schema.sql را کپی و اجرا کنید.
3. این اسکریپت جدول‌ها، trigger ایجاد پروفایل، نقش مدیر و سیاست‌های RLS را ایجاد می‌کند.

## ۳) فعال‌کردن ورود Google
1. در Google Cloud Console یک پروژه انتخاب/ایجاد کنید.
2. از APIs & Services → OAuth consent screen صفحه رضایت OAuth را تنظیم کنید.
3. در Credentials → Create Credentials → OAuth client ID نوع Web application را انتخاب کنید.
4. آدرس callback نمایش‌داده‌شده در Supabase → Authentication → Providers → Google را عیناً در Authorized redirect URIs وارد کنید.
5. Client ID و Client Secret گوگل را در همان بخش Google provider در Supabase ثبت و Provider را فعال کنید.
6. در Supabase → Authentication → URL Configuration آدرس زیر را در Site URL و Redirect URLs قرار دهید:
https://rezahdryb-ui.github.io/automatic-carnival--/Kharji%20App.html
7. اگر Google OAuth در حالت Testing است، حساب مدیر و تمام کاربران آزمایشی را در فهرست Test users گوگل اضافه کنید.

## ۴) ورود مدیر و افزودن کاربران
1. صفحه برنامه را باز کنید: https://rezahdryb-ui.github.io/automatic-carnival--/Kharji%20App.html
2. در تنظیمات، Project URL و anon/public key را وارد و ذخیره کنید.
3. با حساب rezahdryb@gmail.com وارد Google شوید. پایگاه داده این حساب را مدیر اصلی می‌شناسد.
4. از بخش پرسنل، ایمیل Gmail سایر کاربران را به فهرست کاربران مجاز اضافه کنید.
5. هر کاربر پس از اضافه‌شدن باید با همان حساب Google وارد شود. ورود اول، پروفایل او را ایجاد می‌کند.

## نکات امنیتی و عملیاتی
- فقط مدیر اصلی می‌تواند کاربران و فهرست پرسنل را مدیریت کند.
- کاربران مجاز می‌توانند فاکتور و خرجی ثبت کنند و گزارش‌های مشترک را ببینند.
- حذف ایمیل از فهرست مجاز، دسترسی دیتابیس او را فوراً لغو می‌کند.
- سیاست‌های RLS در خود PostgreSQL اعمال می‌شوند؛ پنهان‌کردن دکمه در رابط کاربری به‌تنهایی کنترل امنیتی نیست.
- قبل از استفاده مالی واقعی، با یک حساب مدیر و دو حساب کاربر، ورود، ثبت، گزارش‌گیری و لغو دسترسی را آزمایش کنید.
- نسخه فعلی شناسه کاربر ثبت‌کننده را در گزارش نمایش می‌دهد؛ برای نمایش نام افراد باید فیلد نام نمایشی نیز افزوده شود.