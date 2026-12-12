// إعدادات الموقع (كلها اختيارية)
window.SHK = {
  // 1) رابط سكريبت الطلبات من Google (راجعي SETUP.md). لو فاضي الطلب بيتبعت على واتساب بس.
  ORDERS_URL: '',   // مثال: 'https://script.google.com/macros/s/XXXXXXXX/exec'

  // 2) كود بيكسل فيسبوك (أرقام فقط) من Meta Events Manager. لو فاضي البيكسل مش بيشتغل.
  FB_PIXEL_ID: '',  // مثال: '123456789012345'

  // 3) آراء العملاء: اكتبي آراء عملائك الحقيقية فقط (بموافقتهم). لو القائمة فاضية القسم مش بيظهر.
  // كل رأي: name (الاسم)، text (النص)، city (اختياري)، rating (من 1 لـ 5، اختياري)، en (ترجمة إنجليزي، اختياري)
  // لقطات شاشة لآراء عملائك (من واتساب مثلًا): حطي الصور في مجلد reviews/ في الريبو واكتبي مساراتها في REVIEW_IMAGES.
  REVIEW_IMAGES: [
    // 'reviews/1.jpg', 'reviews/2.jpg'
  ],
  TESTIMONIALS: [
    // { name: 'اسم العميلة', city: 'القاهرة', rating: 5, text: 'نص رأيها زي ما كتبته', en: 'English version' },
  ],

  // 4) اقتراحات "غالبًا بتتشرى معاها": رقم المنتج: [أرقام منتجات مقترحة]. لو فاضي الموقع بيقترح تلقائيًا من نفس القسم أو الأقسام المكمّلة.
  PAIRS: {
    // 1069: [1010, 1037],
  },

  // 5) الفروع: اكتبي فروعك الحقيقية فقط. لو فاضية بيظهر كارت "بنخدمك أونلاين" بدل العناوين.
  BRANCHES: [
    // { name: 'فرع القاهرة', en: 'Cairo branch', address: 'العنوان بالتفصيل', phone: '01000000000', hours: 'يوميًا 10ص - 10م', map: 'https://maps.google.com/?q=...' },
  ],

  // 6) الباقات: الموقع فيه 5 باقات جاهزة (مناعة، شعر وبشرة، مطبخ، دايت، مكسرات). لتغييرها اكتبي قائمتك هنا (ids = أرقام المنتجات).
  PACKAGES: [
    // { ar: 'اسم الباقة', en: 'Bundle name', d: 'وصف قصير', den: 'Short description', ids: [1689, 1029] },
  ],

  // 7) روابط التواصل (فاضي = مخفي). متحطة بالفعل لحسابات شيتاكي.
  SOCIAL: {
    facebook: 'https://www.facebook.com/share/1JWvBzuPMq/',
    instagram: 'https://www.instagram.com/shiitakeffshiitake',
    tiktok: 'https://www.tiktok.com/@.shiitake0',
    whatsapp: 'https://wa.me/201026269640',
    phone: '01026269640'
  },

  // 8) فيديوهات فيسبوك بتظهر جوه الموقع. الأفضل رابط الريل الكامل (facebook.com/reel/...) وللفيديو لازم يكون عام.
  VIDEOS: [
    'https://www.facebook.com/share/r/1JSxCtmChs/',
    { url: 'https://www.facebook.com/share/r/1VFyhwGTqh/', embed: false },   // embed:false = زر مشاهدة بدل عرض الفيديو جوه الموقع
    'https://www.facebook.com/share/v/1PENEYPrpX/',
    'https://www.facebook.com/share/r/1A9J178LiP/',
    'https://www.facebook.com/share/r/1EGC4DZJoH/',
    'https://www.facebook.com/share/r/1KRxxDtnAD/'
  ]
};
