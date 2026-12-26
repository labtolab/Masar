"""AAHL Lab Python Bridge — Interactive Control Center (CLI)."""
import sys

from .analyzer_bridge import run_simulator, start_tcp_listener
from .backup_sync import get_sqlite_summary, run_cloud_backup
from .qc_westgard import evaluate_westgard, format_qc_report
from .clinical_lookup import get_kb_stats, list_reagents, lookup_pt_inr, search_reference_ranges, update_reagent_stock


def print_banner() -> None:
    print("=" * 60)
    print("   AAHL LAB — Python Bridge & Clinical Toolkit v1.0")
    print("   Powered & Supervised by Dr. Ahmed Saleh")
    print("=" * 60)


def menu_qc() -> None:
    print("\n--- فحص الجودة السريرية (Westgard QC) ---")
    analyte = input("اسم التحليل (مثلاً Glucose أو Hb) [افتراضي: Glucose]: ").strip() or "Glucose"
    try:
        mean = float(input("المتوسط المستهدف Target Mean [افتراضي: 100]: ").strip() or "100")
        sd = float(input("الانحراف المعياري Target SD [افتراضي: 2.5]: ").strip() or "2.5")
        raw_vals = input("أدخل القراءات مفصولة بفاصلة [افتراضي: 99, 101.2, 105.4, 106.1]: ").strip()
        vals = [float(x.strip()) for x in raw_vals.split(",") if x.strip()] if raw_vals else [99.0, 101.2, 105.4, 106.1]
    except ValueError:
        print("[!] يرجى إدخال أرقام صحيحة.")
        return
    res = evaluate_westgard(analyte, mean, sd, vals)
    print("\n" + format_qc_report(res))


def main() -> None:
    print_banner()
    while True:
        print(
            "\nاختر العملية المطلوبة:\n"
            "  1) سحب نسخة احتياطية كاملة من السحابة + تحديث SQLite\n"
            "  2) فحص الجودة السريرية (Westgard QC Engine)\n"
            "  3) تشغيل محاكي ربط أجهزة التحاليل (ASTM / HL7 Simulator)\n"
            "  4) فتح استقبال مباشر لجهاز تحاليل عبر الشبكة (TCP/IP Port 5000)\n"
            "  5) عرض ملخص قاعدة البيانات المحلية (SQLite)\n"
            "  6) موسوعة القيم الطبيعية (17,493 Reference Range) + حاسبة PT/INR\n"
            "  7) مخزون الخامات والـ Reagents (90 كيت بدون أسعار)\n"
            "  0) خروج"
        )
        choice = input("\nاختيارك: ").strip()
        if choice == "1":
            print("جاري الاتصال بـ Firebase وسحب النسخة الاحتياطية...")
            try:
                out = run_cloud_backup()
                auth_lbl = "🔒 Firebase Auth" if out.get("authenticated") else "🔓 وضع مفتوح (بدون متغيرات Auth)"
                print(f"[OK] وضع الاتصال: {auth_lbl}")
                print(f"[OK] تم حفظ النسخة الاحتياطية: {out['backup_file']}")
                print(f"[OK] تم تحديث SQLite: {out['sqlite_db']}")
                print(f"الإحصاءات: {out['stats']}")
            except Exception as exc:
                print(f"[!] خطأ أثناء النسخ الاحتياطي: {exc}")
        elif choice == "2":
            menu_qc()
        elif choice == "3":
            sim = run_simulator()
            print(f"\n[OK] ASTM Sample ({sim['astm']['sample_id']}): {len(sim['astm']['results'])} tests -> {sim['astm_file']}")
            print(f"[OK] HL7  Sample ({sim['hl7']['sample_id']}): {len(sim['hl7']['results'])} tests -> {sim['hl7_file']}")
        elif choice == "4":
            port_str = input("رقم المنفذ TCP Port [افتراضي: 5000]: ").strip() or "5000"
            try:
                port = int(port_str)
                if not (1 <= port <= 65535):
                    raise ValueError("out of range")
                start_tcp_listener(port=port)
            except ValueError:
                print("[!] رقم المنفذ غير صحيح (يرجى إدخال رقم بين 1 و 65535).")
            except KeyboardInterrupt:
                print("\nتم إيقاف الاستماع.")
        elif choice == "5":
            info = get_sqlite_summary()
            if not info.get("exists"):
                print("لا توجد قاعدة بيانات محلية بعد — شغّل الخيار (1) أولاً.")
            else:
                print(f"\nالمرضى: {info['patients']} | الزيارات: {info['visits']} | وارد الأجهزة: {info['analyzer_imports']}")
                print(f"مطالبات بلوكتشين — الإجمالي: {info['blockchain_total']:,.0f} | المسدد: {info['blockchain_paid']:,.0f} | المتبقي: {info['blockchain_due']:,.0f} ج.م")
                print(f"آخر مزامنة: {info['last_sync']} ({info['last_file']})")
        elif choice == "6":
            q = input("اكتب اسم التحليل أو اختصاره (أو اكتب PT لحاسبة التجلط): ").strip()
            if q.upper() == "PT":
                try:
                    pt_t = float(input("زمن PT بالثانية (مثلاً 14.5): ").strip())
                    pt_c = float(input("زمن Control [افتراضي 12.5]: ").strip() or "12.5")
                    hit = lookup_pt_inr(pt_t, pt_c)
                    if not hit:
                        print("[!] لا توجد قيمة مطابقة في جدول PT/INR.")
                    else:
                        print(f"[OK] PT={hit['pt_time']}s (Ctrl {hit['pt_control']}s) -> Conc={hit['pt_conc']}% | INR={hit['inr']} | ISI={hit['isi']}")
                except Exception as exc:
                    print(f"[!] خطأ: {exc}")
            elif q:
                sex = input("النوع (male/female/all) [all]: ").strip() or "all"
                age_s = input("السن بالسنوات (اتركه فارغاً للكل): ").strip()
                try:
                    age = float(age_s) if age_s else None
                except ValueError:
                    print("[!] يرجى إدخال رقم صحيح للسن.")
                    continue
                hits = search_reference_ranges(q, sex=sex, age_years=age)
                if not hits:
                    print("لا توجد نتائج مطابقة.")
                for h in hits:
                    rng = h["normal_text"] or f"{h['low_val']} - {h['high_val']}"
                    print(f" - {h['test_name']} ({h['abre'] or '-'}) | {rng} {h['unit'] or ''} | Sex:{h['sex']} Age:{h['age_from']}-{h['age_to']} | Tube:{h['tube'] or '-'}")
        elif choice == "7":
            q = input("بحث في الخامات (اضغط Enter لعرض أول 25 خامة): ").strip()
            items = list_reagents(q)
            if not items:
                print("[!] قاعدة بيانات الخامات الاختيارية (biogenius_knowledge.db) غير مثبتة حالياً في مجلد aahl_bridge/.")
                continue
            for it in items[:25]:
                print(f" [{it['id']:2d}] {it['material']} ({it['submaterial'] or '-'}) | سعة الكيت: {it['tests_per_kit']} | الرصيد: {it['packs_in_stock']}")
            upd = input("لتحديث رصيد خامة اكتب رقمها (أو Enter للرجوع): ").strip()
            if upd.isdigit():
                cnt = input("الرصيد الجديد (عدد العبوات): ").strip()
                if cnt.isdigit() and update_reagent_stock(int(upd), int(cnt)):
                    print("[OK] تم تحديث الرصيد.")
        elif choice == "0":
            print("بالتوفيق يا دكتور!")
            sys.exit(0)
        else:
            print("اختيار غير صحيح.")


if __name__ == "__main__":
    main()
