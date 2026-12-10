src/app/page.tsx
"use client";

import React, { useMemo, useState } from "react";

type StudentCategory = "Murid Lama" | "Murid Baru";
type YearLevel = 1 | 2 | 3 | 4 | 5 | 6;

const GOOGLE_SHEET_WEB_APP_URL =
  "https://script.google.com/macros/s/AKfycbw1niOKlzSZlLQjgqweoMDkWYizO5Gws72S4W7LsaA3VDeriS30OT9TACpVZIMjLE2G/exec";

const CLASS_OPTIONS = ["1A", "1B", "2A", "2B", "3A", "3B", "4A", "4B", "5A", "5B", "6A", "6B"];

// Harga tetap item lain
const PRICES = {
  pendaftaran: 30,
  setahun: 143,
  enamBulan: 78,
  januari: 13,
  november:13,
  failMurid: 6,
  bukuPrestasi: 7,
  bukuPeraturan: 3,
  peperiksaanKoko: 35,
  yuranSrai: 10,
  notaUpkk: 100,
  latihTubiSrai: 40,
  bukuTulis: 6.40,
  tandaNamaSet: 5,
  lencanaUnit: 1,
};

// Harga mengikut tahun (Tahun 1 - Tahun 6)
const YEARLY_PRICES: Record<
  YearLevel,
  { bukuTeks: number; aktiviti: number; lughatiAmali: number }
> = {
  1: { bukuTeks: 39.9, aktiviti: 52.5, lughatiAmali: 5.2 },
  2: { bukuTeks: 40.0, aktiviti: 44.5, lughatiAmali: 7.0 },
  3: { bukuTeks: 45.2, aktiviti: 44.5, lughatiAmali: 7.0 },
  4: { bukuTeks: 45.5, aktiviti: 44.5, lughatiAmali: 7.0 },
  5: { bukuTeks: 54.2, aktiviti: 44.5, lughatiAmali: 7.0 },
  6: { bukuTeks: 61.3, aktiviti: 44.5, lughatiAmali: 7.0 },
};

function getYearFromClass(className: string): YearLevel {
  const firstChar = Number(className.trim().charAt(0));
  if (firstChar >= 1 && firstChar <= 6) {
    return firstChar as YearLevel;
  }
  return 1;
}

// Kecilkan & tukar gambar resit kepada Base64 JPEG supaya laju dihantar ke Google Drive
async function compressImageToBase64(
  file: File
): Promise<{ base64: string; mimeType: string; previewUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1000;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Gagal memproses gambar"));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.78);
        const base64 = dataUrl.split(",")[1];
        resolve({ base64, mimeType: "image/jpeg", previewUrl: dataUrl });
      };
      img.onerror = () => reject(new Error("Fail gambar tidak sah"));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error("Gagal membaca fail"));
    reader.readAsDataURL(file);
  });
}

export default function YuranSekolahPage() {
  // Maklumat murid
  const [studentName, setStudentName] = useState<string>("");
  const [studentCategory, setStudentCategory] = useState<StudentCategory>("Murid Lama");
  const [studentClass, setStudentClass] = useState<string>(CLASS_OPTIONS[0]);

  // Bahagian A
  const [tempohPlan, setTempohPlan] = useState<"none" | "setahun" | "enam_bulan">("none");

  // Bahagian C
  const [optBukuTeks, setOptBukuTeks] = useState<boolean>(false);

  // Bahagian D
  const [useTandaNama, setUseTandaNama] = useState<boolean>(false);
  const [tandaNamaQty, setTandaNamaQty] = useState<number>(1);
  const [useLencana, setUseLencana] = useState<boolean>(false);
  const [lencanaQty, setLencanaQty] = useState<number>(1);

  // Resit & status penghantaran
  const [receiptName, setReceiptName] = useState<string>("");
  const [receiptPreview, setReceiptPreview] = useState<string>("");
  const [receiptBase64, setReceiptBase64] = useState<string>("");
  const [receiptMimeType, setReceiptMimeType] = useState<string>("");
  const [copiedAccount, setCopiedAccount] = useState<boolean>(false);
  const [qrImgError, setQrImgError] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittedMsg, setSubmittedMsg] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");

  const yearLevel = getYearFromClass(studentClass);
  const currentYearPrices = YEARLY_PRICES[yearLevel];

  const isNewStudent = studentCategory === "Murid Baru";
  const isClassYear5 = studentClass === "5A" || studentClass === "5B";
  const isClassYear6 = studentClass === "6A" || studentClass === "6B";
  const isSetahunSelected = tempohPlan === "setahun";

  const countJanuari = !isSetahunSelected;
  const countNovember = !isSetahunSelected;

  const eligibleNotaUpkk = isClassYear5;
  const eligibleSrai = isClassYear6;

  const breakdown = useMemo(() => {
    const list: { label: string; amount: number; section: string }[] = [];

    // Bahagian A
    if (isNewStudent) {
      list.push({
        label: "Pendaftaran (Wajib Murid Baru)",
        amount: PRICES.pendaftaran,
        section: "Bahagian A",
      });
    }
    if (tempohPlan === "setahun") {
      list.push({
        label: "Setahun",
        amount: PRICES.setahun,
        section: "Bahagian A",
      });
    } else if (tempohPlan === "enam_bulan") {
      list.push({
        label: "6 Bulan",
        amount: PRICES.enamBulan,
        section: "Bahagian A",
      });
    }

    if (countJanuari) {
      list.push({
        label: "Januari (Wajib)",
        amount: PRICES.januari,
        section: "Bahagian A",
      });
    }
    if (countNovember) {
      list.push({
        label: "November (Wajib)",
        amount: PRICES.november,
        section: "Bahagian A",
      });
    }

    // Bahagian B
    if (isNewStudent) {
      list.push({
        label: "Fail Murid (Wajib Murid Baru)",
        amount: PRICES.failMurid,
        section: "Bahagian B",
      });
      list.push({
        label: "Buku Prestasi (Wajib Murid Baru)",
        amount: PRICES.bukuPrestasi,
        section: "Bahagian B",
      });
      list.push({
        label: "Buku Peraturan (Wajib Murid Baru)",
        amount: PRICES.bukuPeraturan,
        section: "Bahagian B",
      });
    }
    list.push({
      label: "Peperiksaan dan Kokurikulum (Wajib)",
      amount: PRICES.peperiksaanKoko,
      section: "Bahagian B",
    });
    if (eligibleSrai) {
      list.push({
        label: "Yuran SRAI (Wajib Kelas 6A/6B)",
        amount: PRICES.yuranSrai,
        section: "Bahagian B",
      });
    }

    // Bahagian C
    if (optBukuTeks) {
      list.push({
        label: `Buku Teks (Tahun ${yearLevel})`,
        amount: currentYearPrices.bukuTeks,
        section: "Bahagian C",
      });
    }
    list.push({
      label: `Aktiviti (Wajib - Tahun ${yearLevel})`,
      amount: currentYearPrices.aktiviti,
      section: "Bahagian C",
    });
    if (eligibleNotaUpkk) {
      list.push({
        label: "Nota UPKK (Wajib Kelas 5A/5B)",
        amount: PRICES.notaUpkk,
        section: "Bahagian C",
      });
    }
    if (eligibleSrai) {
      list.push({
        label: "Latih Tubi SRAI (Wajib Kelas 6A/6B)",
        amount: PRICES.latihTubiSrai,
        section: "Bahagian C",
      });
    }
    list.push({
      label: `Lughati dan Amali Solat (Wajib - Tahun ${yearLevel})`,
      amount: currentYearPrices.lughatiAmali,
      section: "Bahagian C",
    });
    list.push({
      label: "Buku Tulis (Wajib)",
      amount: PRICES.bukuTulis,
      section: "Bahagian C",
    });

    // Bahagian D
    if (useTandaNama && tandaNamaQty > 0) {
      list.push({
        label: `Tanda Nama (${tandaNamaQty} set / ${tandaNamaQty * 2} keping)`,
        amount: tandaNamaQty * PRICES.tandaNamaSet,
        section: "Bahagian D",
      });
    }
    if (useLencana && lencanaQty > 0) {
      list.push({
        label: `Lencana (${lencanaQty} unit)`,
        amount: lencanaQty * PRICES.lencanaUnit,
        section: "Bahagian D",
      });
    }

    const total = list.reduce((sum, item) => sum + item.amount, 0);
    return { list, total };
  }, [
    isNewStudent,
    tempohPlan,
    countJanuari,
    countNovember,
    eligibleSrai,
    optBukuTeks,
    yearLevel,
    currentYearPrices,
    eligibleNotaUpkk,
    useTandaNama,
    tandaNamaQty,
    useLencana,
    lencanaQty,
  ]);

  const handleCopyAccount = () => {
    navigator.clipboard?.writeText("558012345678");
    setCopiedAccount(true);
    setTimeout(() => setCopiedAccount(false), 2000);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setErrorMsg("");
    if (!file) {
      setReceiptName("");
      setReceiptPreview("");
      setReceiptBase64("");
      setReceiptMimeType("");
      return;
    }

    try {
      const processed = await compressImageToBase64(file);
      setReceiptName(file.name);
      setReceiptPreview(processed.previewUrl);
      setReceiptBase64(processed.base64);
      setReceiptMimeType(processed.mimeType);
    } catch {
      setErrorMsg("Gagal memproses gambar resit. Sila cuba gambar lain.");
    }
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSubmittedMsg("");

    if (!studentName.trim()) {
      setErrorMsg("Sila masukkan nama penuh anak terlebih dahulu.");
      return;
    }

    if (!receiptBase64) {
      setErrorMsg("Sila muat naik gambar resit pembayaran terlebih dahulu.");
      return;
    }

    if (!GOOGLE_SHEET_WEB_APP_URL || GOOGLE_SHEET_WEB_APP_URL.startsWith("MASUKKAN_")) {
      setErrorMsg(
        "Sila masukkan URL Web App Google Sheets pada pemboleh ubah GOOGLE_SHEET_WEB_APP_URL."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await fetch(GOOGLE_SHEET_WEB_APP_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          studentName: studentName.trim(),
          studentCategory,
          className: studentClass,
          items: breakdown.list.map((i) => `${i.label} (RM${i.amount.toFixed(2)})`),
          total: breakdown.total,
          receiptName,
          receiptBase64,
          receiptMimeType,
        }),
      });

      setSubmittedMsg(
        `Pendaftaran & gambar resit untuk ${studentName.trim()} (${studentCategory} • Kelas ${studentClass}) telah dihantar ke Google Sheet tab "${studentClass}".`
      );
      setStudentName("");
      setReceiptName("");
      setReceiptPreview("");
      setReceiptBase64("");
      setReceiptMimeType("");
    } catch {
      setErrorMsg(
        "Gagal menghantar data ke Google Sheets. Sila semak sambungan internet atau URL Web App."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] text-[#1E293B] text-[16px] leading-relaxed p-4 md:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <header className="bg-white border border-slate-200 rounded-2xl p-5">
          <h1 className="text-xl font-bold text-slate-900">Pendaftaran & Yuran Sekolah</h1>
          <p className="text-sm text-slate-600">
            Rekod pendaftaran & gambar resit disimpan terus ke Google Sheets mengikut kelas
          </p>
        </header>

        <form onSubmit={handleSubmitPayment} className="space-y-5">
          {/* Maklumat Murid */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h2 className="font-semibold text-lg">Maklumat Murid</h2>

            <div className="grid grid-cols-2 gap-3">
              {(["Murid Lama", "Murid Baru"] as StudentCategory[]).map((cat) => {
                const active = studentCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setStudentCategory(cat)}
                    className={`py-2.5 px-4 rounded-xl border font-medium text-sm ${
                      active
                        ? "bg-emerald-700 text-white border-emerald-700"
                        : "bg-[#F8FAFC] text-slate-700 border-slate-300"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Nama Penuh Anak
                </label>
                <input
                  type="text"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Contoh: Muhammad Adam Bin Abdullah"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Kelas</label>
                <select
                  value={studentClass}
                  onChange={(e) => setStudentClass(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-[#F8FAFC]"
                >
                  {CLASS_OPTIONS.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* BAHAGIAN A: YURAN */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h2 className="font-semibold text-lg">Bahagian A: Yuran</h2>

            {isNewStudent && (
              <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC]">
                <div>
                  <p className="font-medium">Pendaftaran</p>
                  <span className="text-xs px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    Wajib Dibayar (Murid Baru)
                  </span>
                </div>
                <span className="font-semibold">RM {PRICES.pendaftaran.toFixed(2)}</span>
              </div>
            )}

            <div className="p-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="font-medium">Tempoh Bayaran (Boleh pilih salah satu)</p>
                {tempohPlan !== "none" && (
                  <button
                    type="button"
                    onClick={() => setTempohPlan("none")}
                    className="text-xs text-slate-600 underline"
                  >
                    Kosongkan pilihan
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setTempohPlan((prev) => (prev === "setahun" ? "none" : "setahun"))
                  }
                  className={`p-3 rounded-xl border text-left transition ${
                    tempohPlan === "setahun"
                      ? "bg-emerald-700 text-white border-emerald-700"
                      : "bg-white text-slate-800 border-slate-300"
                  }`}
                >
                  <span className="font-semibold block">Setahun</span>
                  <span className="text-sm opacity-90">RM {PRICES.setahun.toFixed(2)}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setTempohPlan((prev) => (prev === "enam_bulan" ? "none" : "enam_bulan"))
                  }
                  className={`p-3 rounded-xl border text-left transition ${
                    tempohPlan === "enam_bulan"
                      ? "bg-emerald-700 text-white border-emerald-700"
                      : "bg-white text-slate-800 border-slate-300"
                  }`}
                >
                  <span className="font-semibold block">6 Bulan</span>
                  <span className="text-sm opacity-90">RM {PRICES.enamBulan.toFixed(2)}</span>
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {isSetahunSelected && (
                <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
                  Pilihan <strong>Setahun</strong> aktif: Januari dan November tidak dikira.
                </p>
              )}

              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-[#F8FAFC]">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={countJanuari}
                    disabled
                    onChange={() => {}}
                    className="w-5 h-5 accent-emerald-700"
                  />
                  <div>
                    <span className="font-medium block">Januari</span>
                    <span className="text-xs text-slate-600">
                      {isSetahunSelected
                        ? "Tidak dikira kerana pilih Setahun"
                        : "Wajib (Murid Baru & Lama)"}
                    </span>
                  </div>
                </div>
                <span className="font-semibold">
                  RM {countJanuari ? PRICES.januari.toFixed(2) : "0.00"}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-[#F8FAFC]">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={countNovember}
                    disabled
                    onChange={() => {}}
                    className="w-5 h-5 accent-emerald-700"
                  />
                  <div>
                    <span className="font-medium block">November</span>
                    <span className="text-xs text-slate-600">
                      {isSetahunSelected
                        ? "Tidak dikira kerana pilih Setahun"
                        : "Wajib (Murid Baru & Lama)"}
                    </span>
                  </div>
                </div>
                <span className="font-semibold">
                  RM {countNovember ? PRICES.november.toFixed(2) : "0.00"}
                </span>
              </div>
            </div>
          </section>

          {/* BAHAGIAN B: YURAN TAMBAHAN */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="font-semibold text-lg">Bahagian B: Yuran Tambahan</h2>

            {isNewStudent && (
              <>
                <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-[#F8FAFC]">
                  <span>
                    Fail Murid{" "}
                    <span className="text-xs px-2 py-0.5 rounded bg-slate-200 ml-1">
                      Wajib Murid Baru
                    </span>
                  </span>
                  <span className="font-semibold">RM {PRICES.failMurid.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-[#F8FAFC]">
                  <span>
                    Buku Prestasi{" "}
                    <span className="text-xs px-2 py-0.5 rounded bg-slate-200 ml-1">
                      Wajib Murid Baru
                    </span>
                  </span>
                  <span className="font-semibold">RM {PRICES.bukuPrestasi.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-[#F8FAFC]">
                  <span>
                    Buku Peraturan{" "}
                    <span className="text-xs px-2 py-0.5 rounded bg-slate-200 ml-1">
                      Wajib Murid Baru
                    </span>
                  </span>
                  <span className="font-semibold">RM {PRICES.bukuPeraturan.toFixed(2)}</span>
                </div>
              </>
            )}

            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-[#F8FAFC]">
              <span>
                Peperiksaan dan Kokurikulum{" "}
                <span className="text-xs px-2 py-0.5 rounded bg-slate-200 ml-1">Wajib</span>
              </span>
              <span className="font-semibold">RM {PRICES.peperiksaanKoko.toFixed(2)}</span>
            </div>

            <div
              className={`flex items-center justify-between p-3 rounded-xl border border-slate-200 ${
                eligibleSrai ? "bg-[#F8FAFC]" : "bg-slate-100/80 opacity-65"
              }`}
            >
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={eligibleSrai}
                  disabled
                  onChange={() => {}}
                  className="w-5 h-5 accent-emerald-700"
                />
                <div>
                  <span className="font-medium block">
                    Yuran SRAI{" "}
                    <span
                      className={`text-xs px-2 py-0.5 rounded ml-1 ${
                        eligibleSrai
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {eligibleSrai ? "Wajib Kelas 6A/6B" : "Khusus Kelas 6A & 6B Sahaja"}
                    </span>
                  </span>
                </div>
              </div>
              <span className="font-semibold">
                RM {eligibleSrai ? PRICES.yuranSrai.toFixed(2) : "0.00"}
              </span>
            </div>
          </section>

          {/* BAHAGIAN C: YURAN BUKU */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="font-semibold text-lg">Bahagian C: Yuran Buku (Tahun {yearLevel})</h2>

            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-[#F8FAFC] cursor-pointer">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={optBukuTeks}
                  onChange={(e) => setOptBukuTeks(e.target.checked)}
                  className="w-5 h-5 accent-emerald-700"
                />
                <span>Buku Teks (Boleh pilih • Tahun {yearLevel})</span>
              </div>
              <span className="font-semibold">RM {currentYearPrices.bukuTeks.toFixed(2)}</span>
            </label>

            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-[#F8FAFC]">
              <span>
                Aktiviti{" "}
                <span className="text-xs px-2 py-0.5 rounded bg-slate-200 ml-1">
                  Wajib Tahun {yearLevel}
                </span>
              </span>
              <span className="font-semibold">RM {currentYearPrices.aktiviti.toFixed(2)}</span>
            </div>

            <div
              className={`flex items-center justify-between p-3 rounded-xl border border-slate-200 ${
                eligibleNotaUpkk ? "bg-[#F8FAFC]" : "bg-slate-100/80 opacity-65"
              }`}
            >
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={eligibleNotaUpkk}
                  disabled
                  onChange={() => {}}
                  className="w-5 h-5 accent-emerald-700"
                />
                <div>
                  <span className="font-medium block">
                    Nota UPKK{" "}
                    <span
                      className={`text-xs px-2 py-0.5 rounded ml-1 ${
                        eligibleNotaUpkk
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {eligibleNotaUpkk ? "Wajib Kelas 5A/5B" : "Khusus Kelas 5A & 5B Sahaja"}
                    </span>
                  </span>
                </div>
              </div>
              <span className="font-semibold">
                RM {eligibleNotaUpkk ? PRICES.notaUpkk.toFixed(2) : "0.00"}
              </span>
            </div>

            <div
              className={`flex items-center justify-between p-3 rounded-xl border border-slate-200 ${
                eligibleSrai ? "bg-[#F8FAFC]" : "bg-slate-100/80 opacity-65"
              }`}
            >
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={eligibleSrai}
                  disabled
                  onChange={() => {}}
                  className="w-5 h-5 accent-emerald-700"
                />
                <div>
                  <span className="font-medium block">
                    Latih Tubi SRAI{" "}
                    <span
                      className={`text-xs px-2 py-0.5 rounded ml-1 ${
                        eligibleSrai
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {eligibleSrai ? "Wajib Kelas 6A/6B" : "Khusus Kelas 6A & 6B Sahaja"}
                    </span>
                  </span>
                </div>
              </div>
              <span className="font-semibold">
                RM {eligibleSrai ? PRICES.latihTubiSrai.toFixed(2) : "0.00"}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-[#F8FAFC]">
              <span>
                Lughati dan Amali Solat{" "}
                <span className="text-xs px-2 py-0.5 rounded bg-slate-200 ml-1">
                  Wajib Tahun {yearLevel}
                </span>
              </span>
              <span className="font-semibold">
                RM {currentYearPrices.lughatiAmali.toFixed(2)}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-[#F8FAFC]">
              <span>
                Buku Tulis{" "}
                <span className="text-xs px-2 py-0.5 rounded bg-slate-200 ml-1">Wajib</span>
              </span>
              <span className="font-semibold">RM {PRICES.bukuTulis.toFixed(2)}</span>
            </div>
          </section>

          {/* BAHAGIAN D: LAIN-LAIN */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h2 className="font-semibold text-lg">Bahagian D: Lain-lain</h2>

            <div className="p-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useTandaNama}
                  onChange={(e) => setUseTandaNama(e.target.checked)}
                  className="w-5 h-5 accent-emerald-700"
                />
                <div>
                  <span className="font-medium block">Tanda Nama</span>
                  <span className="text-xs text-slate-600">
                    1 set (2 keping) = RM {PRICES.tandaNamaSet.toFixed(2)}
                  </span>
                </div>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!useTandaNama || tandaNamaQty <= 1}
                  onClick={() => setTandaNamaQty((q) => Math.max(1, q - 1))}
                  className="w-8 h-8 rounded-lg bg-slate-200 font-bold disabled:opacity-40"
                >
                  -
                </button>
                <span className="min-w-[70px] text-center text-sm font-semibold">
                  {tandaNamaQty} set ({tandaNamaQty * 2}kpg)
                </span>
                <button
                  type="button"
                  disabled={!useTandaNama}
                  onClick={() => setTandaNamaQty((q) => q + 1)}
                  className="w-8 h-8 rounded-lg bg-slate-200 font-bold disabled:opacity-40"
                >
                  +
                </button>
                <span className="font-semibold ml-2">
                  RM {(useTandaNama ? tandaNamaQty * PRICES.tandaNamaSet : 0).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useLencana}
                  onChange={(e) => setUseLencana(e.target.checked)}
                  className="w-5 h-5 accent-emerald-700"
                />
                <div>
                  <span className="font-medium block">Lencana</span>
                  <span className="text-xs text-slate-600">
                    RM {PRICES.lencanaUnit.toFixed(2)} / unit
                  </span>
                </div>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!useLencana || lencanaQty <= 1}
                  onClick={() => setLencanaQty((q) => Math.max(1, q - 1))}
                  className="w-8 h-8 rounded-lg bg-slate-200 font-bold disabled:opacity-40"
                >
                  -
                </button>
                <span className="min-w-[55px] text-center text-sm font-semibold">
                  {lencanaQty} unit
                </span>
                <button
                  type="button"
                  disabled={!useLencana}
                  onClick={() => setLencanaQty((q) => q + 1)}
                  className="w-8 h-8 rounded-lg bg-slate-200 font-bold disabled:opacity-40"
                >
                  +
                </button>
                <span className="font-semibold ml-2">
                  RM {(useLencana ? lencanaQty * PRICES.lencanaUnit : 0).toFixed(2)}
                </span>
              </div>
            </div>
          </section>

          {/* Ringkasan Jumlah, Akaun PIBG, QR Kod & Muat Naik Resit */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
            <div className="space-y-1.5 border-b border-slate-200 pb-4">
              <h2 className="font-semibold text-lg mb-2">Ringkasan Bayaran</h2>
              {breakdown.list.map((b, idx) => (
                <div key={idx} className="flex justify-between text-sm text-slate-700">
                  <span>
                    [{b.section}] {b.label}
                  </span>
                  <span className="font-medium">RM {b.amount.toFixed(2)}</span>
                </div>
              ))}
              <div className="flex items-center justify-between text-lg font-bold pt-3 border-t border-slate-200">
                <span>Jumlah Perlu Dibayar</span>
                <span className="text-emerald-800 text-xl">RM {breakdown.total.toFixed(2)}</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              <div className="md:col-span-2 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                  Akaun Rasmi SRAR AL-ULUM
                </p>
                <p className="font-bold text-slate-900">BANK RAKYAT SRAR AL-ULUM</p>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm bg-white px-3 py-1.5 rounded-lg border border-slate-200 font-mono">
                    BANK RAKYAT: <strong>1102114374</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyAccount}
                    className="text-xs px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 font-medium"
                  >
                    {copiedAccount ? "Disalin!" : "Salin No. Akaun"}
                  </button>
                </div>
                <p className="text-xs text-slate-600">
                  Imbas Kod QR DuitNow atau pindahkan ke Akaun Rasmi SRAR AL-ULUM{" "}
                  <strong>
                    Nama, {studentCategory} & Kelas {studentClass}
                  </strong>{" "}
                  pada rujukan.
                </p>
              </div>

              <div className="flex flex-col items-center justify-center bg-white p-3 rounded-xl border border-slate-200">
                {!qrImgError ? (
                  <img
                    src="/qr-srar-al-ulum.png"
                    alt="Kod QR SRAR AL-ULUM Sekolah"
                    onError={() => setQrImgError(true)}
                    className="w-32 h-32 object-contain"
                  />
                ) : (
                  <div className="w-32 h-32 flex flex-col items-center justify-center bg-slate-100 rounded-lg border border-dashed border-slate-300 text-center p-2">
                    <span className="text-xs font-semibold text-slate-700">
                      QR DuitNow Sekolah
                    </span>
                    <span className="text-[11px] text-slate-500 mt-1">
                      Letak fail <code>public/qr-pibg.png</code>
                    </span>
                  </div>
                )}
                <span className="text-[11px] font-medium text-slate-600 mt-1.5">
                  Imbas Untuk Bayar
                </span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Muat Naik Gambar Resit Pembayaran
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="block w-full text-sm text-slate-700 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-slate-200 file:text-slate-800"
              />
              {receiptName && (
                <p className="text-sm text-emerald-700 mt-2">Fail dipilih: {receiptName}</p>
              )}
              {receiptPreview && (
                <div className="mt-3 p-2 border border-slate-200 rounded-xl bg-[#F8FAFC] inline-block">
                  <img
                    src={receiptPreview}
                    alt="Pratonton Resit"
                    className="max-h-48 rounded-lg object-contain"
                  />
                </div>
              )}
            </div>

            {errorMsg && (
              <p className="text-sm font-medium text-red-700 bg-red-50 border border-red-200 p-3 rounded-xl">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-semibold"
            >
              {isSubmitting ? "Menghantar ke Google Sheet..." : "Hantar Bukti Bayaran"}
            </button>

            {submittedMsg && (
              <p className="text-sm font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 p-3 rounded-xl">
                {submittedMsg}
              </p>
            )}
          </section>
        </form>
      </div>
    </main>
  );
}
