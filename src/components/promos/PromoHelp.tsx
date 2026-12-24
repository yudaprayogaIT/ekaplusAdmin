"use client";

import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import { benefitNumbers, conditionNumbers, promoTypes } from "@/types/promo";
import { promoImageCrops } from "./PromoPreview";
import { promoButton } from "./promoStyles";

type HelpTopic = {
  title: string;
  intro?: string;
  fields: { label: string; detail: string; example?: string }[];
};

const topics: HelpTopic[] = [
  {
    title: "Informasi Promo",
    fields: [
      {
        label: "Nama Promo",
        detail: "Judul yang tampil pada kartu promo. Wajib diisi dan harus berbeda dari nama promo lain.",
        example: "Diskon 10% Akhir Tahun Bogor",
      },
      {
        label: "Kode Promo",
        detail: "Nomor referensi yang dibuat otomatis saat promo disimpan. Gunakan kode ini untuk mencari promo di daftar.",
      },
      {
        label: "Jenis Promo",
        detail: "Wajib dipilih. Jenis yang dipilih menentukan kolom Benefit Promo yang muncul. Kalau jenisnya diganti, isian benefit yang sudah tidak sesuai akan dikosongkan.",
        example: "Pilih Diskon Persentase untuk potongan 10% atau Diskon Nominal untuk potongan Rp50.000.",
      },
      {
        label: "Deskripsi",
        detail: "Ringkasan singkat penawaran untuk customer. Wajib diisi. Tulis manfaat utama dengan bahasa yang mudah dibaca.",
        example: "Dapatkan diskon 10% untuk pembelian mulai Rp500.000.",
      },
      {
        label: "Syarat & Ketentuan",
        detail: "Wajib diisi. Ini tempat menjelaskan aturan lengkap untuk customer, seperti minimum belanja, cabang, pengecualian, dan cara mendapatkan promo. Masukkan nilai minimum dan batas diskon juga pada kolom yang tersedia.",
        example: "Berlaku di cabang Bogor dengan minimum belanja Rp500.000. Potongan maksimal Rp100.000. Promo tidak dapat digabung.",
      },
      {
        label: "Mulai (WIB)",
        detail: "Tanggal dan jam promo mulai berlaku. Keduanya wajib diisi dalam WIB.",
        example: "1 Desember pukul 00.00 WIB untuk memulai promo sejak awal hari.",
      },
      {
        label: "Berakhir (WIB)",
        detail: "Tanggal dan jam promo selesai. Waktu berakhir harus sama dengan atau setelah waktu mulai.",
        example: "31 Desember pukul 23.59.59 WIB jika promo berlaku sampai akhir hari.",
      },
      {
        label: "Urutan",
        detail: "Posisi promo saat daftar diurutkan dari angka terkecil. Isi bilangan bulat. Nilai awalnya 0.",
        example: "Promo dengan Urutan 1 muncul sebelum promo dengan Urutan 5 pada pengurutan naik.",
      },
      {
        label: "Aktif",
        detail: "Biarkan kosong saat menyiapkan promo. Jika dicentang, statusnya Terjadwal sebelum waktu mulai, Berlangsung selama periode, dan Berakhir setelahnya. Lepas centang untuk menonaktifkan promo kapan saja.",
      },
      {
        label: "Promo Unggulan",
        detail: "Centang untuk memberi penanda Unggulan pada promo yang ingin disorot. Status aktif dan jadwal tetap diatur lewat kolomnya masing-masing.",
      },
    ],
  },
  {
    title: "Benefit Promo",
    intro: "Isi angka uang tanpa Rp atau pemisah ribuan. Untuk Rp50.000, ketik 50000.",
    fields: [
      {
        label: `${promoTypes["Percentage Discount"]} · ${benefitNumbers.discount_percentage} dan ${benefitNumbers.max_discount_amount}`,
        detail: "Persentase adalah besar potongan dalam persen. Isi lebih dari 0 sampai 100. Maksimum diskon membatasi nominal potongannya dalam rupiah. Form menerima nilai 0 untuk maksimum diskon dan pratinjau menyembunyikan batas saat nilainya 0.",
        example: "Isi 10 dan 100000. Pada belanja Rp1.500.000, potongan 10% bernilai Rp150.000 dan dibatasi menjadi Rp100.000.",
      },
      {
        label: `${promoTypes["Fixed Discount"]} · ${benefitNumbers.discount_amount}`,
        detail: "Jumlah rupiah yang dipotong. Isi angka lebih dari 0.",
        example: "Isi 50000 untuk potongan Rp50.000.",
      },
      {
        label: `${promoTypes["Special Price"]} · ${benefitNumbers.special_price}`,
        detail: "Harga jual selama promo dalam rupiah. Isi angka lebih dari 0.",
        example: "Produk seharga Rp250.000 dijual Rp199.000 selama promo. Isi 199000.",
      },
      {
        label: `${promoTypes["Bonus Item"]} · Item Bonus dan ${benefitNumbers.bonus_qty}`,
        detail: "Cari produk hadiah di kolom Item Bonus, pilih dari hasil pencarian, lalu isi jumlah hadiah yang diberikan. Kuantitas harus lebih dari 0.",
        example: "Pilih Kuas 2 Inci dan isi 1 untuk memberikan satu kuas.",
      },
      {
        label: promoTypes["Free Shipping"],
        detail: "Gunakan untuk penawaran gratis ongkir. Tulis batas wilayah, minimum belanja, atau batas ongkir di Syarat & Ketentuan. Jenis ini tidak memiliki kolom nominal ongkir di form.",
      },
      {
        label: promoTypes.Other,
        detail: "Gunakan untuk penawaran yang tidak cocok dengan jenis lain. Jelaskan apa yang didapat di Deskripsi dan cara mendapatkannya di Syarat & Ketentuan.",
      },
    ],
  },
  {
    title: "Ketentuan Promo",
    intro: "Kolom angka di bagian ini berawal dari 0. Penerapan nilai 0 dan batas penggunaan mengikuti aturan sistem transaksi.",
    fields: [
      {
        label: conditionNumbers.minimum_purchase_amount,
        detail: "Ambang belanja dalam rupiah yang harus dicapai agar memenuhi syarat promo.",
        example: "Isi 500000 untuk minimum belanja Rp500.000.",
      },
      {
        label: conditionNumbers.minimum_purchase_qty,
        detail: "Jumlah barang minimum yang harus dibeli. Gunakan satuan yang sesuai dengan transaksi.",
        example: "Isi 3 untuk syarat beli minimal tiga unit.",
      },
      {
        label: conditionNumbers.usage_limit,
        detail: "Batas penggunaan yang dikonfigurasi untuk seluruh customer. Isi bilangan bulat 0 atau lebih.",
        example: "Isi 100 jika promo direncanakan untuk paling banyak 100 penggunaan secara total.",
      },
      {
        label: conditionNumbers.usage_limit_per_customer,
        detail: "Batas penggunaan yang dikonfigurasi untuk masing-masing customer. Isi bilangan bulat 0 atau lebih.",
        example: "Isi 1 jika setiap customer direncanakan hanya bisa memakai promo sekali.",
      },
      {
        label: "Dapat Digabung dengan Promo Lain",
        detail: "Centang jika aturan promo mengizinkan penggunaan bersama promo lain dalam transaksi yang sama. Penerapannya mengikuti aturan sistem transaksi.",
      },
    ],
  },
  {
    title: "Cakupan Cabang dan Customer",
    intro: "Isi cakupan cabang dan customer secara terpisah. Periksa keduanya sebelum menyimpan promo.",
    fields: [
      {
        label: "Cabang yang berlaku",
        detail: "Pilih Semua Cabang untuk cakupan tanpa pilihan cabang. Untuk cabang tertentu, pilih Cabang Terpilih, cari nama atau kode cabang, lalu centang minimal satu hasil. Kamu bisa mencari lagi dan menambah pilihan tanpa kehilangan centang sebelumnya.",
        example: "Pilih Cabang Terpilih lalu centang Bogor dan Medan untuk menargetkan dua cabang tersebut.",
      },
      {
        label: "Customer yang berlaku",
        detail: "Pilih Semua Customer untuk cakupan tanpa pilihan customer. Untuk target tertentu, pilih Customer Terpilih, pilih level, lalu cari dan centang minimal satu hasil. Nama, ID, dan cabang yang tersedia terisi dari master customer. Pilihan dari level sebelumnya tetap ada saat kamu berganti level.",
      },
      {
        label: "Level Customer",
        detail: "Pilih level sesuai data customer yang ingin kamu cari. Satu promo bisa memuat pilihan dari beberapa level sekaligus.",
      },
      {
        label: "NBID · National Brand",
        detail: "Pilih level ini untuk mencari merek atau jaringan nasional di master National Brand.",
        example: "Cari nama jaringan toko yang tercatat sebagai satu National Brand.",
      },
      {
        label: "GPID · Group Parent",
        detail: "Pilih level ini untuk mencari grup induk di master Group Parent.",
        example: "Cari nama grup induk yang menaungi beberapa perusahaan customer.",
      },
      {
        label: "GCID · Group Customer",
        detail: "Pilih level ini untuk mencari grup atau perusahaan customer di master Group Customer.",
        example: "Cari nama PT yang tercatat sebagai Group Customer.",
      },
      {
        label: "BCID · Branch Customer",
        detail: "Pilih level ini untuk mencari akun customer pada cabang tertentu. Cocokkan nama customer dan cabangnya sebelum mencentang.",
        example: "Jika satu toko terdaftar di Bogor dan Medan, pilih hasil dengan cabang Bogor untuk menargetkan akun Bogor.",
      },
      {
        label: "Daftar yang sudah dipilih",
        detail: "Cek daftar di bawah pencarian untuk melihat semua pilihan. Lepas centang pada pilihan atau tekan Hapus di daftar untuk mengeluarkannya. Jika kembali ke Semua Cabang atau Semua Customer, daftar yang bersangkutan dikosongkan saat promo disimpan.",
      },
      {
        label: "Cakupan Produk",
        detail: "Promo baru dibuat dengan cakupan Semua Produk. Form ini belum menyediakan pemilihan produk tertentu. Item Bonus digunakan untuk memilih hadiah promo.",
      },
    ],
  },
  {
    title: "Media Promo",
    intro: "Kedua gambar opsional. Gunakan JPG, PNG, atau WebP. Pilih file sumber sampai 20 MB, sesuaikan potongan di editor, lalu terapkan hasilnya. Hasil potongan maksimal 5 MB per gambar.",
    fields: [
      {
        label: "Banner",
        detail: `Gambar horizontal untuk area banner. Editor menyiapkan ukuran ${promoImageCrops.banner.width} × ${promoImageCrops.banner.height} piksel. Letakkan tulisan dan logo agak ke tengah supaya tidak terpotong.`,
      },
      {
        label: "Gambar Promo",
        detail: `Gambar persegi untuk kartu dan detail promo. Editor menyiapkan ukuran ${promoImageCrops.promo_image.width} × ${promoImageCrops.promo_image.height} piksel. Pilih gambar yang masih jelas saat ditampilkan kecil.`,
      },
      {
        label: "Lihat Pratinjau dan Simpan Promo",
        detail: "Gunakan Lihat Pratinjau untuk memeriksa tampilan Detail Promo, termasuk banner, benefit, periode, dan ketentuan. Tekan Simpan Promo agar perubahan form dan gambar tersimpan.",
      },
    ],
  },
];

export default function PromoHelp({ onClose }: { onClose: () => void }) {
  const topicClass = "rounded-xl border border-gray-200 bg-white";
  const summaryClass = "cursor-pointer rounded-xl px-4 py-3 font-semibold focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-red-500";

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md" aria-labelledby="promo-help-title"
      slotProps={{ paper: { sx: {
        borderRadius: "1rem",
        m: { xs: 2, sm: 4 },
        width: { xs: "calc(100% - 2rem)", sm: "calc(100% - 4rem)" },
        maxHeight: { xs: "calc(100% - 2rem)", sm: "calc(100% - 4rem)" },
      } } }}>
      <DialogTitle className="flex items-center justify-between gap-4 bg-gray-50 text-gray-900">
        <span id="promo-help-title">Panduan Pengisian Promo</span>
        <button type="button" autoFocus className={promoButton} onClick={onClose}>Tutup</button>
      </DialogTitle>
      <DialogContent dividers>
        <div className="space-y-3 text-sm text-gray-900">
          <p className="leading-relaxed text-gray-700">Buka bagian sesuai nama kolom yang sedang kamu isi, atau ikuti contoh pengisian dari awal.</p>
          <details className={topicClass}>
            <summary className={summaryClass}>Contoh pengisian dari awal</summary>
            <ol className="list-decimal space-y-2 px-4 pb-4 pl-9 leading-relaxed text-gray-700">
              <li>Isi <strong>Nama Promo</strong> dengan “Diskon 10% Akhir Tahun Bogor”. Tulis ringkasan penawaran di <strong>Deskripsi</strong> dan tulis batas belanja, potongan, serta lokasi promo di <strong>Syarat & Ketentuan</strong>.</li>
              <li>Pilih <strong>Diskon Persentase</strong>. Isi <strong>Diskon Persentase (%)</strong> dengan 10, <strong>Maksimum Diskon (Rp)</strong> dengan 100000, dan <strong>Minimal Pembelian (Rp)</strong> dengan 500000.</li>
              <li>Isi jadwal <strong>Mulai</strong> 1 Desember pukul 00.00 WIB dan <strong>Berakhir</strong> 31 Desember pukul 23.59.59 WIB di tahun yang sama.</li>
              <li>Pilih <strong>Cabang Terpilih</strong>, cari Bogor, dan centang cabangnya. Pilih <strong>Semua Customer</strong> jika tidak ada target customer khusus.</li>
              <li>Buka <strong>Lihat Pratinjau</strong> dan cek periode, benefit, serta gambar jika digunakan. Centang <strong>Aktif</strong> saat promo siap berjalan sesuai jadwal, lalu tekan <strong>Simpan Promo</strong>.</li>
            </ol>
          </details>
          {topics.map(({ title, intro, fields }) => (
            <details key={title} className={topicClass}>
              <summary className={summaryClass}>{title}</summary>
              <div className="px-4 pb-2">
                {intro && <p className="mb-2 rounded-lg bg-gray-50 p-3 leading-relaxed text-gray-700">{intro}</p>}
                <dl className="divide-y divide-gray-100">
                  {fields.map(({ label, detail, example }) => (
                    <div key={label} className="py-3">
                      <dt className="font-semibold">{label}</dt>
                      <dd className="mt-1 space-y-1 leading-relaxed text-gray-700">
                        <p>{detail}</p>
                        {example && <p><span className="font-semibold">Contoh</span> · {example}</p>}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </details>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
