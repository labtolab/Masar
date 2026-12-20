"""Clinical Laboratory Quality Control — Westgard Multi-Rule Engine.

Evaluates daily IQC control runs (Mean, SD, CV%, Z-Score) against standard Westgard rules:
- 1-2s (Warning)
- 1-3s (Reject — Random Error)
- 2-2s (Reject — Systematic Error)
- R-4s (Reject — Random Error)
- 4-1s (Reject — Systematic Shift)
- 10x  (Reject — Trend / Bias)
"""
import statistics
from dataclasses import dataclass, field
from typing import List


@dataclass
class QCResult:
    analyte: str
    target_mean: float
    target_sd: float
    values: List[float]
    obs_mean: float = 0.0
    obs_sd: float = 0.0
    cv_percent: float = 0.0
    z_scores: List[float] = field(default_factory=list)
    status: str = "PASS"
    violations: List[str] = field(default_factory=list)
    warnings: List[str] = field(default_factory=list)


def evaluate_westgard(analyte: str, target_mean: float, target_sd: float, values: List[float]) -> QCResult:
    """Run Westgard multi-rule checks on a chronological list of QC control measurements."""
    if target_sd <= 0:
        raise ValueError("Target SD must be > 0")
    if not values:
        raise ValueError("At least 1 QC value is required")

    res = QCResult(analyte=analyte, target_mean=target_mean, target_sd=target_sd, values=list(values))
    res.obs_mean = round(statistics.mean(values), 3)
    res.obs_sd = round(statistics.stdev(values), 3) if len(values) > 1 else 0.0
    res.cv_percent = round((res.obs_sd / res.obs_mean) * 100.0, 2) if res.obs_mean else 0.0
    res.z_scores = [round((v - target_mean) / target_sd, 2) for v in values]

    z = res.z_scores
    n = len(z)

    # 1-2s (Warning on latest point)
    if abs(z[-1]) > 2.0 and abs(z[-1]) <= 3.0:
        res.warnings.append(f"1-2s Warning: آخر قراءة ({values[-1]}) تجاوزت ±2SD (Z={z[-1]:+.2f})")

    # 1-3s (Reject — Random Error)
    if abs(z[-1]) > 3.0:
        res.violations.append(f"1-3s REJECT: آخر قراءة ({values[-1]}) تجاوزت ±3SD (Z={z[-1]:+.2f}) — خطأ عشوائي حرج")

    # 2-2s (Reject — 2 consecutive > +2SD or < -2SD)
    if n >= 2:
        if (z[-1] > 2.0 and z[-2] > 2.0) or (z[-1] < -2.0 and z[-2] < -2.0):
            res.violations.append(f"2-2s REJECT: قراءتان متتاليتان في نفس الاتجاه > 2SD ({z[-2]:+.2f}, {z[-1]:+.2f}) — خطأ منهجي")

    # R-4s (Reject — range between last 2 runs > 4SD, opposite sides)
    if n >= 2:
        if abs(z[-1] - z[-2]) > 4.0 and (z[-1] * z[-2] < 0):
            res.violations.append(f"R-4s REJECT: فرق بين آخر قراءتين > 4SD ({z[-2]:+.2f} إلى {z[-1]:+.2f}) — خطأ عشوائي")

    # 4-1s (Reject — 4 consecutive on same side > 1SD)
    if n >= 4:
        last4 = z[-4:]
        if all(x > 1.0 for x in last4) or all(x < -1.0 for x in last4):
            res.violations.append("4-1s REJECT: 4 قراءات متتالية في نفس الاتجاه > 1SD — انحراف معايرة (Calibration Shift)")

    # 10x (Reject — 10 consecutive on same side of mean)
    if n >= 10:
        last10 = z[-10:]
        if all(x > 0 for x in last10) or all(x < 0 for x in last10):
            res.violations.append("10x REJECT: 10 قراءات متتالية في جانب واحد من المتوسط — انحراف مستمر (Bias)")

    if res.violations:
        res.status = "REJECT"
    elif res.warnings:
        res.status = "WARNING"
    else:
        res.status = "PASS"
    return res


def format_qc_report(res: QCResult) -> str:
    """Format a clean CLI report for a Westgard evaluation."""
    badge = {"PASS": "[PASS - مقبول]", "WARNING": "[WARNING - تحذير]", "REJECT": "[REJECT - مرفوض]"}[res.status]
    lines = [
        f"=== AAHL Lab Westgard QC Report: {res.analyte} ===",
        f"الحالة: {badge}",
        f"الهدف (Target): Mean = {res.target_mean} | SD = {res.target_sd}",
        f"الفعلي (Observed): Mean = {res.obs_mean} | SD = {res.obs_sd} | CV% = {res.cv_percent}%",
        f"آخر Z-Score: {res.z_scores[-1]:+.2f} (إجمالي القراءات: {len(res.values)})",
    ]
    for v in res.violations:
        lines.append(f"  [!] {v}")
    for w in res.warnings:
        lines.append(f"  [*] {w}")
    if not res.violations and not res.warnings:
        lines.append("  [OK] جميع قواعد Westgard سليمة — الجهاز جاهز لتشغيل عينات المرضى.")
    return "\n".join(lines)
