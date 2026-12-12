# تشغيل موقع Smart Plant Health Inspection على Windows

هذا المجلد يجمع **واجهة Next.js الحديثة** مع **FastAPI**، ويستخدم كودَي `classification.py` و`color_analysis.py` الموجودين في الملف الذي أرفقتِه **بدون تعديل**. لا يحتوي ZIP على وزن النموذج المدرّب؛ يجب إضافته من مجلد المشروع الأصلي.

## 1 — نموذج الذكاء الاصطناعي

انسخي `basil_health_model.keras` من:

`Smart-Plant-Health-Inspection\models\basil_health_model.keras`

إلى:

`Smart-Plant-Integrated\backend\models\basil_health_model.keras`

> يمكنك تشغيل `./setup-integration.ps1` من PowerShell (استخدمي `.\setup-integration.ps1`) ليحاول العثور عليه تلقائيًا إذا كان مجلد المشروع الأصلي بجانب هذا المجلد، وسيُنشئ إعدادات `.env` و`.env.local` دون الكتابة فوق إعدادات موجودة. إذا منع Windows تشغيل السكربت يمكنك نسخ الملفين `.env.example` يدويًا.

## 2 — نافذة Terminal الأولى: Backend

افتحي المجلد `Smart-Plant-Integrated` في VS Code واكتبي:

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env -ErrorAction SilentlyContinue
python -m uvicorn app.main:app --reload --env-file .env
```

إذا ظهر خطأ تفعيل PowerShell، افتحي Terminal واكتبي `Set-ExecutionPolicy -Scope Process Bypass` ثم أعيدي التفعيل. لا تعيدي تحميل النموذج أو تدريبه.

افتحي: http://localhost:8000/api/health . **يجب أن تكون `model.loaded` مساوية `true`**. إذا كانت `false` تأكدي من وجود ملف `backend/models/basil_health_model.keras` وأعيدي تشغيل الخادم.

## 3 — نافذة Terminal ثانية: Frontend

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local -ErrorAction SilentlyContinue
npm run dev
```

افتحي http://localhost:3000/analyze . ارفعي صورة ريحان، وشغلي Analyze. ستظهر نتيجة Healthy/Unhealthy وتحليل الألوان مع الصور المعالجة إذا عمل الخادم والنموذج بنجاح.

## 4 — التحقق السريع

- `http://localhost:8000/api/health` يعرض `model.loaded: true`.
- صفحة Analyze ترسل الصور إلى `POST /api/analyze/stream`.
- التصنيف يستخدم TensorFlow MobileNetV2 والأوزان المدربة، بلا تنبؤات وهمية.
- تحليل الألوان يستخدم كود OpenCV الموجود في مشروعك المرفق، بلا تغيير.
- صفحة النتائج تعرض الصور المعالجة والنسب الفعلية، أو رسالة خطأ عندما يتعذر التحليل.

## ملاحظة عن HSV

الكود المرفق `src/color_analysis.py` يستخدم عتبات HSV مختلفة قليلًا عن كود التجربة الأولى `leaf_color_analysis.py` الذي شغّلناه سابقًا. احتفظتُ **بالنسخة التي أرفقتِها** بدون تعديل حتى لا تتغير خوارزمية موقعك بصمت. إذا أردتِ تطابق نتائج اللون حرفيًا مع التجربة الأولى، يمكن تعديل العتبات لاحقًا وإعادة اختبار الصور.

## حدود التحقق

تم التأكد من وجود الربط في الشفرة وتطابق وحدتي Python مع المرفق، لكن **لم يجر اختبار تنبؤ فعلي** لأن وزن النموذج `.keras` غير موجود ضمن الملفات المرفقة. التشغيل الكامل يعتمد على إضافته إلى `backend/models/`.
