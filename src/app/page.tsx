"use client";

import React, { useMemo, useState } from "react";

type StudentCategory = "Murid Lama" | "Murid Baru";
type YearLevel = 1 | 2 | 3 | 4 | 5 | 6;

const GOOGLE_SHEET_WEB_APP_URL =
  "https://script.google.com/macros/s/AKfycbw1niOKlzSZlLQjgqweoMDkWYizO5Gws72S4W7LsaA3VDeriS30OT9TACpVZIMjLE2G/exec";

const CLASS_OPTIONS = ["1A", "1B", "2A", "2B", "3A", "3B", "4A", "4B", "5A", "5B", "6A", "6B"];

// Harga tetap item lain
const PRICES = {
  pendaftaran: 10,
  setahun: 143,
  enamBulan: 78,
  januari: 13,
  november: 13,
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
  const [optLughatiAmali, setOptLughatiAmali] = useState<boolean>(false);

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

  const eligibleLughatiAmali = yearLevel === 1;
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
    if (eligibleLughatiAmali) {
      list.push({
        label: "Lughati dan Amali Solat (Wajib - Tahun 1)",
        amount: currentYearPrices.lughatiAmali,
        section: "Bahagian C",
      });
    } else if (optLughatiAmali) {
      list.push({
        label: `Lughati dan Amali Solat (Pilihan - Tahun ${yearLevel})`,
        amount: currentYearPrices.lughatiAmali,
        section: "Bahagian C",
      });
    }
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
    optLughatiAmali,
    yearLevel,
    currentYearPrices,
    eligibleLughatiAmali,
    eligibleNotaUpkk,
    useTandaNama,
    tandaNamaQty,
    useLencana,
    lencanaQty,
  ]);

  const handleCopyAccount = () => {
    navigator.clipboard?.writeText("1102114374");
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
          action: "submit",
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

