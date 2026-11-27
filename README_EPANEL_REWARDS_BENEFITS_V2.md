# ePanel — Rewards & Benefits Admin Management

**Dokumen implementasi Codex | Frontend admin Ekaplus | Revisi 2 — Workflow-Based Administration**

Revisi ini menggantikan rancangan navigasi datar 17 menu. Berdasarkan screenshot ePanel terbaru, 17 halaman telah mulai ditampilkan dalam mode Local Mock, namun seluruh menu terlihat sejajar dan pengguna kesulitan menentukan urutan kerja serta memahami konten yang tampil di mobile. Pertahankan implementasi yang sudah ada; lakukan refactor navigasi dan pengalaman pengguna, bukan rebuild modul. Source terbaru setelah ZIP belum diaudit; Codex wajib memeriksa kondisi aktual sebelum mengubah file.

## 1. Tujuan dan scope

Tambahkan modul pengelolaan Program, Promo, Loyalty Point, Penukaran Poin dan Voucher ke web ePanel existing. Web digunakan Marketing, Finance, Sales/cabang, administrator dan petugas berwenang untuk konfigurasi, approval, monitoring operasional dan penyelesaian manfaat. Bukan aplikasi customer dan bukan backend baru.

Acuan bisnis: konsep Rewards & Benefits yang disetujui pengguna dan `README_EKAPLUS_REWARDS_BENEFITS.md` (spesifikasi backend sebelumnya). Acuan loyalty existing: `README_LOYALTY_POINT.md` tanggal 7 November 2026. Kontrak backend aktual setelah implementasi merupakan sumber kebenaran field, enum, permission, endpoint dan response. Jangan menganggap seluruh endpoint usulan sudah tersedia. Tidak termasuk simulasi transaksi gabungan (slide 13), Executive Dashboard (slide 17), perubahan source mobile, atau Master Benefit generik. Dashboard ePanel existing tidak diubah. Ringkasan operasional baru hanya berfungsi sebagai entry point, panduan setup dan antrean pekerjaan, bukan dashboard eksekutif.

| Fitur | Aturan final |
|---|---|
| Program | Pencapaian target, verifikasi, hadiah langsung. Tidak menerbitkan voucher. |
| Promo | Diskon/harga khusus/bonus langsung pada transaksi. Tidak menerbitkan voucher. |
| Loyalty Point | Periode, rule, kalkulasi dan saldo existing milik GP. |
| Penukaran Poin | Seluruh penukaran baru menghasilkan voucher. Redemption selesai = voucher diterbitkan, bukan hadiah diterima. |
| Voucher | Template, distribusi, klaim publik, kepemilikan GP, reservasi, penggunaan dan realisasi. |

## 2. Hasil audit ZIP ePanel yang diberikan

Sumber: `ekaplusAdmin-2.0.0(1).zip`, root `ekaplusAdmin-2.0.0/`. Audit statis terhadap struktur file dan source terkait; belum menjalankan aplikasi atau menghubungi API produksi.

| Temuan terverifikasi | Implikasi |
|---|---|
| `package.json`: Next.js ^16.0.5, React ^19.2.0, TypeScript ^5, Tailwind CSS ^4; Framer Motion, react-icons, MUI, ExcelJS, react-qr-code tersedia | Gunakan stack existing; jangan install UI framework atau state library baru tanpa kebutuhan. |
| `next.config.ts`: `output: "export"`, `trailingSlash: true`, `images.unoptimized: true` | Route statis, detail pakai query `?id=...`; jangan tambah server actions, API route atau dynamic segment ID yang memerlukan runtime Next server. |
| `src/components/layout/AdminLayout.tsx`: AuthProvider, Header, Sidebar dan area main scroll | Gunakan layout existing, jangan menambahkan provider/layout admin kedua. |
| `src/components/layout/Sidebar.tsx`: MenuItem, `canSeeMenu`, `getAllMenuItems`, submenu master/catalog/customer/system; sudah ada referensi path `/loyalty` dalam active-path logic | Tambahkan menu Rewards & Benefits dan sambungkan menu search, collapse, mobile, active path. Referensi path loyalty belum berarti halaman sudah ada. |
| Tidak ada route loyalty/program/promo/voucher di `src/app/` pada ZIP | Bangun halaman baru; tidak mengklaim halaman loyalty existing. |
| `src/config/api.ts`: endpoint loyalty period/rule/reward/calculation/ledger/redemption/history, `apiFetch`, `getApiUrl`, `getResourceUrl`, `getQueryUrl`, `getFileUrl`, auth headers | Gunakan konfigurasi existing dan JWT; tambahkan endpoint baru hanya di config. |
| `src/services/loyaltyService.ts`: `listLoyaltyResource`, `getLoyaltyResource`, `saveLoyaltyResource`, `callLoyaltyMethod`, `getLoyaltyBalance`; `readJson` membaca nested `data.error_code` | Reuse dan perkuat error normalization, jangan membuat HTTP client yang berbeda. |
| `src/types/loyalty.ts`: `LoyaltyRow`, `LoyaltyListResult`, `LoyaltyBalance`, `LoyaltyActionResult` | Tambah tipe domain eksplisit; generic row hanya boundary API. |
| `src/contexts/AuthContext.tsx`, `src/lib/authz.ts`, `RequireAuth.tsx`, `PermissionGate.tsx`: permission slug, alias action, allow/deny, all/branch/own | Gate halaman, menu, action, scope cabang. Backend tetap memverifikasi. |
| `src/components/entity-management/`: EntityPageHeader, EntityTable, EntityCard, EntityFormModal, EntityDetailModal | Reuse komponen yang cocok, buat form domain untuk child array dan lifecycle. |
| `src/components/customers/credit-policy/`, `src/components/banners/` | Referensi list/form, lookup GP/cabang, attachment, modal. |
| `useDetailRoute`, `useFilters`, `useUnsavedChanges`, `useFormKeyboard`, `useResourceStatusOptions`, `src/components/filters/`, `src/components/ui/` | Pertahankan filter URL, dirty form guard, dialog, pagination, toast dan keyboard behavior. |
| `src/components/customers/ResourceHistory.tsx`, `src/services/workflowActionService.ts`, `WorkflowActionBar.tsx` | Reuse history UI dan pattern approval jika kontrak cocok. Jangan memaksakan generic workflow untuk state machine loyalty/voucher. |

Catatan audit: config API berisi URL produksi. Jangan jalankan mutasi/fixture terhadap URL tersebut. Folder `public/data` berisi data statis lama; jangan gunakan sebagai data nyata, jangan menambah data pelanggan atau voucher ke static assets. Audit kebocoran data public secara terpisah sebelum deployment.

## 3. Instruksi Codex

1. Baca `AGENTS.md` jika tersedia, README repo, file audit di atas dan dokumentasi backend final. Cek `git status`; jangan overwrite perubahan pengguna.
2. Inventory endpoint, tipe, permission, metadata resource dan API error aktual di staging/contract yang disediakan. Dokumentasikan mapping dari usulan berikut ke kontrak aktual.
3. Implementasikan di repository existing; bukan membuat project baru. Jangan mengubah auth, layout global, dashboard, customer, credit policy atau banner kecuali perubahan minimal yang dibutuhkan dan teruji.
4. Gunakan pola static export. Semua request API authenticated via browser `apiFetch` dan token existing. Jangan menaruh internal key, ERP token atau secret di frontend, NEXT_PUBLIC env, fixtures, log, bundle atau localStorage tambahan.
5. Jika backend belum tersedia, pertahankan mode demo yang sudah ada dan gunakan satu shared dataset `rewards-demo.json` dari `Ekaplus_Shared_Demo_Data.zip`. Semua aksi demo yang didukung harus berfungsi melalui mock repository, dengan label Demo Mode. Mode API tidak boleh fallback ke mock; tampilkan pesan fitur belum tersedia atau error nyata. Jangan aktifkan tindakan produksi sebelum endpoint dan permission valid.
6. Implementasikan bertahap, jalankan lint/typecheck/build dan test tiap fase. Jangan berhenti di desain atau TODO pada fitur yang kontraknya sudah tersedia.

## 4. Navigasi dan rancangan route — final revisi

### 4.1 Sidebar: hanya lima entri

```text
Rewards & Benefits
  Ringkasan
  Program
  Promo
  Loyalty Point
  Voucher
```

Jangan menampilkan 17 halaman secara datar atau menaruh seluruh tab sebagai submenu bertingkat di sidebar. Semua 17 halaman lama tetap ada sebagai route/tab. Ringkasan adalah satu halaman tambahan, sehingga ada 18 halaman fungsional utama, bukan 18 menu sidebar. Pengaturan Loyalty adalah tab induk yang mengelompokkan empat halaman existing, bukan resource baru. Pertahankan sidebar global, menu lain, collapse, mobile drawer, header, auth dan layout.

### 4.2 Mapping route dan tab

| Menu sidebar | Tab / halaman | Route target | Resource utama |
|---|---|---|---|
| Ringkasan | Pusat pekerjaan | `/rewards-benefits` | Read-only status dari service existing/mock |
| Program | Daftar Program (default) | `/programs` | program |
| Program | Peserta & Pencapaian | `/programs/participants` | program_participant, program_progress_source |
| Program | Hadiah Program | `/programs/awards` | program_award |
| Promo | Daftar Promo (default) | `/promos` | promo |
| Promo | Penggunaan Promo | `/promos/applications` | promo_application |
| Loyalty Point | Katalog Penukaran (default) | `/loyalty/rewards` | loyalty_reward |
| Loyalty Point | Penukaran Poin | `/loyalty/redemptions` | loyalty_redemption |
| Loyalty Point | Saldo Pelanggan | `/loyalty/balances` | get_balance, ledger read-only |
| Loyalty Point | Kalkulasi Poin | `/loyalty/calculations` | calculation_batch, calculation, detail/source/error |
| Loyalty Point | Pengaturan → Periode Poin (default pengaturan) | `/loyalty/periods` | loyalty_period |
| Loyalty Point | Pengaturan → Aturan Poin | `/loyalty/rules` | loyalty_rule + detail |
| Loyalty Point | Pengaturan → Level Membership | `/loyalty/levels` | loyalty_level |
| Loyalty Point | Pengaturan → Master Reward | `/loyalty/reward-masters` | category, type, partner (tabs) |
| Voucher | Master Voucher (default) | `/vouchers` | voucher_template |
| Voucher | Distribusi | `/vouchers/distributions` | voucher_distribution_batch |
| Voucher | Voucher Pelanggan | `/vouchers/customers` | customer_voucher |
| Voucher | Penggunaan | `/vouchers/usages` | voucher_usage |

Route di atas adalah target dari README sebelumnya. Jika implementasi aktual sudah memakai path lain, pertahankan path dan mapping aktual (termasuk bookmark) daripada rename tanpa alasan. Gunakan satu shared module shell dan tab navigation per modul yang membungkus halaman existing. Tab berupa Link ke route statis, bukan tab yang hanya mengganti label tanpa menampilkan fitur. Jangan render seluruh page sekaligus. Active parent berdasarkan segment boundary; tab aktif berdasarkan path tepat, Pengaturan aktif pada keempat route anaknya. Jika `/loyalty` tersedia, arahkan ke tab pertama yang berizin. Default tab per role adalah tab pertama dengan read permission; pengguna Finance yang hanya memiliki akses approval harus dapat masuk langsung ke Penukaran Poin, bukan 403 karena tidak punya akses katalog. Hide parent jika tidak ada child yang berizin. Direct URL tetap harus melewati gate existing. Tab tidak berizin disembunyikan; tidak sekadar disabled. Global menu search tetap mengindeks seluruh halaman yang berizin dan deep-link ke tab yang tepat, walaupun tidak tampil di sidebar. Jangan bocorkan hasil search yang tidak berizin.

Breadcrumb contoh `Rewards & Benefits / Loyalty Point / Pengaturan / Aturan Poin`. Pertahankan filter, query `?id=...`, back/forward, detail, refresh dan static export. Gunakan Suspense untuk search params jika diperlukan. Tab horizontal dapat scroll atau wrap pada layar kecil, bukan menambah sidebar kedua. Jangan membuat route dinamis ID yang membutuhkan Next server.

### 4.3 Ringkasan: pusat pekerjaan, bukan executive dashboard

Heading: **Rewards & Benefits — Apa yang ingin Anda kelola hari ini?**

Empat kartu modul (Program, Promo, Loyalty Point, Voucher) dengan deskripsi satu kalimat dan tautan **Kelola**. Tampilkan hanya modul berizin. Sediakan quick action sesuai create/issue permission: Buat Program, Buat Promo, Tambah Katalog Penukaran, Buat Voucher. Jangan membuat kartu yang membuka tab tanpa akses.

Bagian **Perlu ditindaklanjuti** menampilkan antrean operasional: penukaran menunggu approval, award menunggu verifikasi/penyerahan, penggunaan voucher sedang diproses. Opsional promo akan berakhir jika sumber tanggal tersedia. Klik baris membuka tab terkait dengan filter status yang tepat. Hitung dari mock state atau API aggregate terotorisasi; jangan menjumlahkan page pertama sebagai total, jangan membuat endpoint dashboard baru hanya untuk angka. Jika count tidak tersedia, tampilkan link antrean tanpa angka. Loading, kosong, error dan tidak berizin dibedakan. Tidak ada grafik omzet, KPI direksi, simulasi transaksi atau laporan analitik baru.

### 4.4 Panduan mulai dan dependency nyata

Tampilkan checklist kontekstual (bukan checklist yang dicentang manual). Status dihitung dari data dan capability aktual; jika tidak bisa membaca dependency, tampilkan “Belum dapat diperiksa”, bukan “Belum diatur”. Link ke pengaturan hanya jika berizin, jika tidak tampilkan pesan hubungi petugas yang berwenang. Jangan menghalangi pekerjaan yang independen.

| Tujuan pengguna | Urutan tindakan | Dependency |
|---|---|---|
| Buat Program | Program → Buat Program → Review/Publikasi → Peserta & Pencapaian → Hadiah Program | Scope, periode, target/hadiah dan policy sesuai tipe; tidak perlu Voucher/Loyalty kecuali targeting level memang dipilih |
| Buat Promo | Promo → Buat Promo → Review/Publikasi → Penggunaan Promo | Produk/UOM/cabang bila dibutuhkan, ketentuan dan budget/margin; tidak perlu Master Voucher |
| Aktifkan loyalty | Aturan Poin → Periode Poin → Level Membership → Kalkulasi Poin | Rule wajib untuk periode, level dinamis existing; status berdasarkan backend, bukan checklist global wajib |
| Siapkan penukaran | Master Voucher channel POINT_REDEMPTION → Katalog Penukaran → Publikasi → Penukaran Poin → Penggunaan Voucher | Template aktif kompatibel, data reward pendukung bila diwajibkan, saldo/kuota/approval; jangan otomatis membuat master palsu |
| Berikan voucher | Master Voucher channel DIRECT → Distribusi → Voucher Pelanggan → Penggunaan | Template aktif, penerima dan stok/budget; tidak wajib mengatur poin |
| Voucher publik | Master Voucher channel PUBLIC_CLAIM → Publikasi → Voucher Pelanggan → Penggunaan | Claim window, validity, scope, stok/kuota |

Di tab Katalog Penukaran tampilkan dependency card jika template POINT_REDEMPTION belum tersedia. Tombol “Buat Master Voucher” membuka wizard voucher dengan channel preselected jika berizin. Setelah template tersimpan/aktif, tampilkan “Tambahkan ke Katalog Penukaran” dengan template ID preselected (jangan otomatis publish reward). Untuk DIRECT: “Distribusikan ke Pelanggan” dengan template terpilih. Untuk PUBLIC_CLAIM: “Preview Voucher Tersedia”. Setelah Program aktif: “Kelola Peserta” atau “Pantau Pencapaian”; setelah Promo aktif: “Lihat Penggunaan”. Setelah approve redemption: “Lihat Voucher Hasil Penukaran”, bukan “Hadiah sudah diterima”. Semua CTA mengambil ID yang benar, mematuhi permission, tidak melakukan mutasi otomatis.

## 5. UI/UX standar seluruh halaman

Pertahankan AdminLayout, header, putih/abu terang, aksen brand merah/maroon, radius, typography dan spacing existing. Tidak merombak tema global atau memaksakan dark mode pada ZIP yang belum memiliki sistem tema terpusat. Gunakan react-icons existing, bukan emoji sebagai icon utama. Fokus admin: tabel desktop dengan informasi padat, filter di atas, card/scroll terkontrol pada viewport kecil. Tidak ada dashboard eksekutif; counter operasional boleh tampil jika berasal dari API aggregate yang benar, bukan jumlah row halaman pertama.

Layout list:

```text
Rewards & Benefits / Program
Program                                      [ + Buat Program ]
Kelola program pelanggan dan ketentuan hadiah.
[ Cari nama/kode ] [ Status ] [ Periode ] [ Cabang ] [ Filter ] [ Refresh ]
-----------------------------------------------------------------------
Kode | Nama | Tipe | Periode | Cakupan | Status | Tindakan
-----------------------------------------------------------------------
... data real API ...
25 per halaman                          < 1  2  3 >
```

- Gunakan EntityPageHeader/EntityTable/Pagination/PerPageSelector jika sesuai props actual. Search debounce, filter server-side, reset page ketika filter berubah. Sorting deterministik dan page/per_page. Jangan fetch seluruh pelanggan untuk dropdown; cari secara server-side dengan pagination.
- Detail master: modal/drawer lebar atau detail view statis dengan tab Informasi, Ketentuan, Histori; master kompleks memakai form section (bukan raw JSON textarea). Header selalu kode, nama, status, action yang diizinkan. Sticky action footer, tombol Batal/Simpan Draft, Aktivasi terpisah. Gunakan modal konfirmasi untuk irreversible actions.
- Field bersyarat: ALL vs SPECIFIC, tipe program/promo/voucher, stock mode, validity mode. Tampilkan label relasi (nama + kode), simpan ID numerik sesuai API. Child rows editable dari parent; counter sistem read-only. Validasi duplicate, tanggal, nilai positif, required dan kondisi bisnis sebelum submit, backend tetap otoritatif.
- Gunakan attachment upload existing yang sesuai kontrak resource. Audit `AddBannerModal.tsx` untuk FormData; jangan menganggap semua endpoint menerima multipart. Jika backend mensyaratkan path attachment, upload melalui API file resmi lalu simpan path, bukan data URI. Preview, remove dan replacement jelas. Tidak membocorkan URL private tanpa auth.
- Loading skeleton, empty state, error + retry, permission denied dan backend unavailable harus berbeda. Jangan ubah gagal fetch jadi zero/empty sukses. UI status badge konsisten: draft abu, aktif hijau, pending amber, failed/rejected merah, expired abu. Unknown enum tampil label netral dan disable action berisiko.
- Semua tanggal format lokal, date-only jangan bergeser karena UTC; timestamp tampil zona yang jelas. Nilai IDR dengan Intl.NumberFormat, poin bilangan bulat, quantity sesuai UOM. Jangan membulatkan ID atau monetary precision secara diam-diam; ikuti representasi backend untuk BIGINT/decimal.
- Dirty guard (`useUnsavedChanges`), focus trap/keyboard, Escape dengan konfirmasi bila perlu, label aksesibel, loading button, disable double click. Setelah mutation, refresh detail dan list, pertahankan filter dan scroll.

### 5.1 Wizard form — wajib untuk Program, Promo, Master Voucher dan Katalog Penukaran

Gunakan shared WizardShell untuk stepper, draft state, validasi, footer, dirty guard dan review; field/domain tetap terpisah. Desktop: form utama dan preview mobile di panel kanan yang sticky dalam area scroll; pada viewport kecil gunakan tombol/tab Preview Mobile yang membuka panel, jangan squeeze form. Gunakan bahasa Indonesia yang dipahami Marketing. Tampilkan helper text seperti “Siapa yang dapat melihat promo ini?” dan “Berapa potongan maksimal yang diterima pelanggan?”, bukan `branch_scope` atau `discount_percent`. Istilah GP dijelaskan sebagai kelompok pelanggan pemilik poin/voucher saat memilih penerima. Form dinamis hanya menampilkan field relevan. Field lanjutan/internal dikelompokkan, tetapi tidak boleh menyembunyikan required field, error, atau ketentuan yang wajib diperiksa.

| Wizard | Langkah 1 | Langkah 2 | Langkah 3 | Langkah 4 | Langkah 5 |
|---|---|---|---|---|---|
| Program | Informasi & jenis | Target & hadiah | Peserta, cabang, produk | Periode, anggaran, verifikasi | Review & publikasi |
| Promo | Informasi | Manfaat & produk | Target pelanggan & cabang | Periode, minimum, kuota, margin/budget | Review & publikasi |
| Master Voucher | Informasi & jenis manfaat | Nilai/manfaat & channel | Kelayakan dan cakupan | Masa klaim/pakai, stok, limit & budget | Review & aktivasi |
| Katalog Penukaran | Pilih master voucher | Informasi katalog & gambar | Harga poin | Eligibility, limit & approval | Review & publikasi |

Mapping field per domain tetap mengacu §6–9 dan schema backend aktual. Stepper menunjukkan posisi, completed/error states, tombol Kembali/Lanjut, Simpan Draft dan Batal. Validasi step sebelum maju, step review memvalidasi semua field termasuk backend blockers. Boleh kembali ke step sebelumnya tanpa kehilangan nilai; jangan mengizinkan lompatan ke publish melewati field wajib. Save draft menggunakan kontrak draft yang didukung, jangan mengklaim tersimpan server jika masih lokal. Jika draft belum memenuhi syarat CRUD, simpan state sementara hanya sesuai policy penyimpanan existing; jelaskan status. Edit draft menggunakan wizard yang sama dengan prefill. Master aktif/terpakai mengikuti aturan read-only/revisi existing, tidak memaksa edit bebas. Simpan Draft ≠ Publikasikan. Publish/activate melalui method backend sesuai permission; review modal harus menyebut audience, jadwal, manfaat dan konsekuensi. Setelah berhasil, tampilkan detail dan CTA lanjutan (§4.4). Jika timeout, cek status; jangan tampilkan sukses palsu atau duplikasi. Unsupported type tetap disabled dengan alasan.

### 5.2 Live Mobile Preview dan informasi publik/internal

Preview adalah komponen read-only yang mengambil nilai draft/form atau snapshot detail yang sedang dibuka, bukan data hardcode per halaman. Gunakan shared fixture dan mapper yang konsisten dengan mobile. Preview mengikuti bahasa, warna maroon dan format konten Ekaplus Mobile; source mobile aktual belum tersedia sehingga ini adalah simulasi konten, bukan klaim pixel-perfect. Jangan menambah screenshot statis sebagai pengganti preview. Tampilkan label **Preview Mobile • belum dipublikasikan** untuk draft. Form edit harus menampilkan draft preview dan menjelaskan apakah versi lama masih live. Preview tidak membuat mutasi atau memanggil API publikasi.

Wajib: toggle Kartu / Detail; pilih konteks customer demo dan cabang yang berizin (default PT ABC, Bogor di mock); tampilkan lokasi di mobile, status eligibility dan alasan jika tidak tampil. Di mode API gunakan data eligible/visibility dari endpoint aktual bila tersedia; bila tidak, beri label “Estimasi preview, visibilitas belum diverifikasi” dan jangan mengklaim publikasi berhasil. Audience eligibility dan stock tidak boleh diterjemahkan sekadar is_public. Gunakan clock demo dari fixture; API gunakan waktu aktual. Untuk preview voucher pakai SAMPLE, jangan menampilkan kode/token nyata. Field internal diberi label “Khusus internal” dan dikelompokkan dengan ikon eye-off; field customer diberi label “Ditampilkan kepada pelanggan”. Jangan mengirim field internal ke mobile public DTO. Jangan menampilkan nama pelanggan lain atau budget/cost di preview.

| Halaman / data | Lokasi di mobile | Isi preview / hubungan | Khusus internal |
|---|---|---|---|
| Program | Home → Program; Detail Program | Nama, banner, periode, target, hadiah, syarat, cara ikut | Budget, margin, verifikasi internal |
| Peserta & Pencapaian | Program Saya → Pencapaian | Target, progress GP, as-of, status sementara | Sumber transaksi rinci, error teknis |
| Hadiah Program | Detail Program → Hadiah Saya (jika tersedia) | Hadiah dan status penyerahan langsung | Biaya, petugas, bukti private |
| Promo | Home → Promo Spesial; Detail Promo | Nama, gambar, manfaat, syarat minimum, periode, CTA Hubungi Sales | Budget, margin, audit dan approval |
| Penggunaan Promo | Detail transaksi (jika didukung mobile) | Manfaat yang benar-benar diterapkan | Reservasi, audit ERP |
| Periode Poin | Rincian Poin | Masa berlaku/ready bucket | Setting periode |
| Aturan Poin | Rincian Perolehan (jika didukung) | Divider dan hasil yang boleh ditampilkan | Form konfigurasi rule |
| Level Membership | Kartu Poin | Nama, ikon, progres level | Setting threshold/internal metadata |
| Kalkulasi Poin | Rincian Perolehan | Hasil dan periode yang eligible | Batch/job/error/rekonsiliasi |
| Saldo Pelanggan | Home → Saldo Poin | Saldo GP dan rincian kantong | Operasi internal ledger |
| Katalog Penukaran | Tukar Poin; Detail Reward | Gambar, nama, poin, ketentuan, availability | Budget/cost, approval internal |
| Master Reward | Filter/label katalog | Kategori, tipe, partner public | Pengaturan master |
| Penukaran Poin | Riwayat Penukaran | Status, poin, voucher yang sudah diterbitkan | Trail FEFO, audit petugas |
| Master Voucher | Voucher → Tersedia hanya PUBLIC_CLAIM eligible; DIRECT/POINT_REDEMPTION tidak otomatis tampil | Manfaat, masa klaim/pakai, syarat | Anggaran, stok internal |
| Distribusi | Voucher Saya setelah issue | Sumber pemberian dan manfaat | Batch, daftar penerima lain |
| Voucher Pelanggan | Voucher Saya; Detail Voucher | Voucher milik GP, masa berlaku, status | Data pelanggan lain, audit |
| Penggunaan Voucher | Detail/Riwayat Voucher | Status penggunaan, referensi yang aman | Bukti private, biaya, petugas |

Lokasi di atas adalah mapping target desain, bukan verifikasi route Flutter aktual. Gunakan label “Tidak tampil langsung di mobile” untuk halaman internal; tidak perlu membuat preview ponsel penuh pada halaman operasional. Cukup customer-impact card dengan status dan tautan ke sumber master.

### 5.3 Status publikasi dan dampak perubahan

Status bisnis backend tetap dipertahankan. Tambahkan label visibility terpisah, diturunkan dari master status, publish flag (jika didukung), periode, channel dan customer context. Jangan menambah enum database hanya untuk tampilan. Urutan evaluasi: draft/nonaktif, periode berakhir, jadwal belum mulai, lalu audience/channel/availability. Jika semua syarat tampil dipenuhi, “Tampil di mobile”; jika tidak, alasan konkret. Jangan menyamakan eligible untuk melihat dengan eligible untuk menggunakan (kuota/limit/saldo mungkin berbeda). Label “Terjadwal” hanya jika backend mendukung scheduled publication atau master aktif memiliki future start date yang memang dihormati katalog. Jika data kurang, tampilkan “Visibilitas belum terverifikasi”. `is_public=0` jangan diasumsikan pasti hidden dari customer authenticated bila kontrak restricted catalog berbeda. Jangan menyembunyikan voucher terbit, histori redemption atau hak award hanya karena template/master dinonaktifkan.

### 5.4 Contoh layout detail

```text
Rewards & Benefits / Promo / Daftar Promo / Diskon HDP 10%
Diskon HDP 10%               [Aktif] [Tampil di mobile: PT ABC]
[Informasi] [Ketentuan] [Riwayat]                  [Edit / tindakan berizin]
------------------------------------------------+----------------------
Field yang terlihat oleh pelanggan              | Preview Mobile
Nama, gambar, manfaat, periode, syarat          | [Kartu] [Detail]
                                                | Promo Spesial
Khusus internal                                 | Diskon HDP 10%
Budget, margin, approval, audit                 | Minimum 100 roll
                                                | Hubungi Sales
------------------------------------------------+----------------------
[Lihat Penggunaan Promo]   [Simpan Draft] [Review & Publikasikan]
```

Jangan tampilkan tombol edit/publish jika state/permission tidak mengizinkan. Footer di atas contoh komposisi, bukan semua tombol selalu tampil bersamaan.

## 6. Program Management

### 6.1 List Program `/programs`

Kolom: kode/nama, tipe, mulai–akhir, cabang, participation mode, status, budget (hanya role berizin), tindakan. Filter search, status, tipe, periode, cabang. Aksi: detail, buat, edit draft, activate, deactivate, delete draft yang belum dipakai. Program aktif yang sudah digunakan tidak dapat mengubah aturan ekonomi tanpa revisi yang didukung backend.

### 6.2 Form Buat/Edit Program

| Section | Field / UI | Mapping backend target |
|---|---|---|
| Informasi | Nama*, deskripsi singkat*, deskripsi lengkap, syarat, gambar/thumbnail/banner | program_name, short_description, description, terms, image, thumbnail_image, banner_image |
| Jenis & periode | Tipe*, tanggal mulai/akhir*, cara ikut | program_type, start_date, end_date, participation_mode |
| Cakupan | Semua/cabang tertentu, semua/GP tertentu, semua/level tertentu | branch_scope/branches, customer_scope/customers, level_scope/levels |
| Produk | Semua/produk tertentu jika engine mendukung; branch + item + UOM | products[] |
| Target dan hadiah | Child table tier, metric, threshold, nama hadiah, jenis, jumlah, nilai, estimasi biaya, instruksi | targets[] |
| Kebijakan | Highest only/cumulative, verifikasi pembayaran, budget | reward_policy, payment_policy, budget_amount |
| Publikasi | Public, featured, urutan, preview kartu customer | is_public, featured, sort_order |

MVP SALES_TARGET (NET_SALES) dan EVENT sesuai backend spec. QUANTITY_TARGET/GROWTH_TARGET/CONSISTENCY hanya ditampilkan sebagai belum tersedia sampai capability nyata. Untuk EVENT tidak memaksa target omzet; pastikan aturan award tanpa target disepakati API. Mode AUTO, OPT_IN, INVITE_ONLY. Default highest-only. Jika INVITE_ONLY, tampilkan kelola peserta terpisah. Tier harus unik, berurutan, threshold meningkat, hadiah valid. Tidak ada field voucher_template atau tombol terbitkan voucher di Program.

Aktivasi: review nama, tanggal, scope, target, hadiah, budget, verifikasi pembayaran; panggil method activate, bukan PUT status manual. Tampilkan blocker backend bila budget/aturan belum lengkap. Deactivate tidak menghapus histori atau hadiah yang sudah menjadi hak.

### 6.3 Peserta & Pencapaian `/programs/participants`

Filter program, GP, cabang kontribusi, status, freshness. Kolom GP (nama/kode), program, joined_at, progress/target, persentase, last sync, completeness, status. Progress berasal dari API; tidak menjumlahkan SO dari browser. PARTIAL/STALE ditandai jelas; jangan menganggap data cabang gagal = 0. Tampilkan persentase di atas 100% secara teks bila backend mengizinkan, bar maksimal 100%.

Detail: profil GP dan BC terkait, snapshot kelayakan, tier, kontribusi per cabang/sumber transaksi, koreksi retur, data as-of, alasan blocker, history. `source_id` selalu bersama branch + document type. Enroll manual bagi admin yang berwenang; verify bagi Finance hanya jika backend menyatakan lengkap, periode/target dan kondisi pembayaran memenuhi syarat. Tidak ada input edit progres. Review akhir periode untuk highest-only; tidak boleh double award.

### 6.4 Hadiah Program `/programs/awards`

Kolom: kode award, program, GP, tier/hadiah, estimasi biaya, realisasi (role Finance), status, petugas. Tab filter Pending Verification, Approved, Processing, Fulfilled, Rejected/Cancelled.

Detail: snapshot target/hadiah, hasil verifikasi, referensi peserta dan sumber, biaya, timeline. Flow approve → process → fulfill sesuai backend; reject dengan alasan. Fulfill meminta bukti/referensi penerimaan, catatan, actual cost hanya bila backend mengizinkan petugas terkait. Tidak ada QR/voucher. Koreksi setelah fulfilled berupa review berizin, bukan delete atau reset status manual.

## 7. Promo Management

### 7.1 List dan form `/promos`

Kolom kode, nama, tipe, periode, produk/cabang ringkas, kuota, status. Filter nama, status, tipe, cabang, tanggal. Buat/edit draft/activate/deactivate mengikuti pola Program.

| Section | Field |
|---|---|
| Informasi | promo_name, short_description, description, terms, image, thumbnail_image, banner_image |
| Tipe & periode | promo_type, start_date, end_date |
| Benefit | discount_percent/max_discount_amount atau discount_amount atau special_price/UOM atau bonus item/quantity |
| Produk | items[] dengan branch, item_ref, uom, role QUALIFYING/BONUS, quantity |
| Eligibility | branch_scope/branches, customer_scope/customers, level_scope/levels, min_purchase_amount, min_quantity |
| Kontrol | quota, per_gp_limit, budget_amount, margin_policy, priority, allow_voucher_stack (default false) |
| Publikasi | is_public, featured, sort_order |

MVP: PERCENT_DISCOUNT, FIXED_DISCOUNT, SPECIAL_PRICE, BONUS_ITEM. BUNDLE/BONUS_POINT disabled sampai handler backend tersedia. Clearance adalah tujuan kampanye, bukan tipe engine tersendiri. Percent >0 hingga 100, harga dan jumlah valid sesuai backend. Produk lookup per cabang dan UOM; jangan menganggap item code sama lintas ERP. Pengecualian stacking hanya jika backend mengizinkan kedua sisi dan margin/budget lolos. Tidak ada input voucher template atau aksi klaim voucher pada Promo.

### 7.2 Penggunaan Promo `/promos/applications`

Kolom promo, GP/BC, cabang, referensi dokumen ERP, manfaat, status RESERVED/APPLIED/RELEASED/REVERSED (enum aktual), waktu. Detail snapshot, item, validasi margin, realisasi, referensi ERP, audit. Aksi sesuai permission: Validate, Reserve, Finalize, Release, Reverse. Validate read-only; finalize hanya setelah bukti ERP terverifikasi. Jika ERP belum terintegrasi, gunakan manual verified flow yang disediakan backend, bukan browser menghitung potongan lalu menyimpan transaksi final. Tidak ada tombol memaksa berhasil.

Form konteks: pilih cabang, BC valid, dokumen ERP (tipe + ID), promo, catatan/referensi. Hasil preview tampilkan alasan eligible/ineligible dan manfaat estimasi, bukan janji final. Jika data margin unavailable, tampilkan membutuhkan verifikasi. Timeout setelah reserve/finalize harus memunculkan status belum pasti dan tindakan cek ulang, bukan submit dengan key baru.

## 8. Loyalty Management — pertahankan sistem existing

### 8.1 Periode `/loyalty/periods`

List periode, rule terkait, tanggal, expiry mode, point_ready, status. Form mengikuti metadata aktual `loyalty_period` (rule_id wajib), date_from/date_to, expiry_mode NEVER/DURATION/PERIOD_END, expiry_months jika DURATION, point_ready IMMEDIATE/AFTER_PERIOD_END. Tampilkan preview teks masa berlaku, bukan mengubah perhitungan. Close/reopen hanya jika method/permission aktual mendukung. Periode terpakai tidak dapat delete bebas.

### 8.2 Rule `/loyalty/rules`

List nama, status, rule detail count. Form rule + child detail standard_divider per sales account sesuai metadata; lookup account yang benar, unique dan divider positif. Rule immutable setelah digunakan sebagaimana backend; jangan ubah dengan generic PUT. Tampilkan relasi periode dan pesan jika perlu membuat rule baru.

### 8.3 Membership `/loyalty/levels`

Master level dinamis: level_name, min_point, color, icon, description, sort_order, disabled. Tidak hardcode Member/Silver/Gold/Platinum. Tampilkan urutan threshold, warna kontras, konflik min_point dari backend. Basis level total earned kumulatif (termasuk expired dan belum ready), bukan available point.

### 8.4 Kalkulasi `/loyalty/calculations`

Tab Batch, Hasil, Error/Review. List batch status, jenis trigger, periode, progress, waktu, error. Detail kalkulasi per GP: total omzet, point, source per GC/branch/account, error, timestamp dan history. Gunakan resource calculation_batch/calculation/detail/source/error existing. `run_calculation` satu GP menggunakan payload existing (`gpid`, optional period/rule/from_date/to_date) dan role khusus; run massal dan recalculate hanya melalui method aktual yang didokumentasikan. Jangan hardcode scheduler ID. Warning sebelum recalculate, tampilkan NEED_REVIEW/INCOMPLETE sebagai belum sukses. Polling terbatas untuk job berjalan dengan cleanup, tidak membuat duplikasi job saat refresh. Jangan memberi tombol edit hasil kalkulasi atau ledger.

### 8.5 Saldo GP `/loyalty/balances`

Search GP/BC menggunakan lookup existing. Gunakan `getLoyaltyBalance` dan perluas typed response agar tidak membuang gpid/gp_name, level fields, next-level fields dan bucket flags yang tersedia. Detail earned/used/reserved/available, level progress, bucket valid_from/valid_to/ready/expired, sumber periode. Saldo read-only. GP adalah owner; BC dan GC konteks saja. Tidak ada fitur tambah/potong poin manual.

### 8.6 Katalog Penukaran `/loyalty/rewards`

List nama reward, kategori/tipe/partner, harga poin/jenis konversi, template voucher terkait, status, approval, stok/limit ringkas. Filter status, level, kategori, mapping template, keyword. Form menggunakan resource `loyalty_reward` existing.

- Informasi: reward_name, short_description, description, terms, fulfillment_instructions, image, thumbnail_image, banner_image, images[] (caption/sort_order/is_primary).
- Relasi: reward_type, reward_category, reward_partner numeric ID; tambah `voucher_template_id` setelah backend tersedia, cari template aktif dengan channel POINT_REDEMPTION. Tampilkan benefit dan validity template sebagai read-only preview; jangan membuat definisi benefit duplikat.
- Konversi existing: FIXED point_required, VALUE_BASED/PER_POINT conversion_rate/value_amount, min/max point bila sesuai kontrak. Tampilkan conditional fields.
- Untuk reward baru voucher-managed, fulfillment_type VOUCHER_CODE, auto_complete sesuai backend dan approval. Sembunyikan input prefix/valid_days lama bila template menjadi sumber kebenaran; legacy fields tetap terlihat read-only atau edit hanya melalui alur legacy yang diizinkan. Jangan ubah semua reward lama diam-diam.
- Limit redeem existing: per_user_limit, daily_limit, monthly_limit, max_per_redemption, pending_expiry_hours, requires_approval. Stok fisik template adalah otoritas pada flow baru; bila reward masih punya limit kampanye, beri label berbeda. Jangan menduplikasi kuota fisik. used_quota/reserved_quota tidak boleh diedit.
- Level_scope ALL/SPECIFIC, levels[] numeric ID unik, public/featured/sort_order dan status. Publish hanya setelah template valid/aktif, budget/stok/aturan lolos. Legacy belum mapped tampil warning, bukan otomatis create template dari nama.

### 8.7 Master Reward `/loyalty/reward-masters`

Tabs Tipe, Kategori, Partner. Gunakan resource existing `loyalty_reward_type`, `loyalty_reward_category`, `loyalty_reward_partner`; CRUD sesuai metadata. Tipe: type_name/code/description/fulfillment_type/default_conversion_type/default_requires_approval/icon/sort_order/disabled. Kategori: category_name/slug/description/image/parent_category/sort_order/disabled. Partner: partner_name/code/description/logo/contact/terms/disabled. Jangan hapus master direferensikan. Perubahan default tipe tidak boleh mengganti flow reward historis.

### 8.8 Penukaran Poin `/loyalty/redemptions`

List kode redemption, GP/BC, reward snapshot, qty, point_used, flow legacy/baru, status, waktu, approval. Filter PENDING/APPROVED/PROCESSING/COMPLETED/REJECTED/CANCELLED/EXPIRED/FAILED, cabang, GP, reward, date range. Detail snapshot reward/level, allocation trail FEFO read-only, history status, alasan, daftar voucher hasil issuance (masked jika role tidak berwenang melihat kode).

Aksi PENDING: approve/reject sesuai permission. Reject wajib alasan bila backend mendukung/mewajibkan. Untuk flow baru, approve/auto redeem berhasil berarti voucher diterbitkan; label COMPLETED = “Voucher diterbitkan”, bukan “Hadiah diterima”. PENDING = poin/kapasitas reserved, belum memiliki voucher aktif. Untuk flow legacy, ikuti lifecycle dan label historis; jangan paksa status COMPLETED lama menjadi voucher. Process/complete legacy hanya jika diizinkan. Cancel/fail/refund setelah issue hanya dari method backend dengan guard voucher USED/RESERVED dan policy refund; tampilkan alasan dan konfirmasi dampak poin, jangan hitung refund sendiri. Tidak menyediakan tombol redeem atas nama GP kecuali backend secara eksplisit memberi permission dan audit impersonation.

## 9. Voucher Management

### 9.1 Master Voucher `/vouchers`

List kode/nama, tipe, channel distribusi, validity, stok/kuota, issued/available allocation bila tersedia, budget berizin, status. Filter keyword, tipe, status, channel, cabang. Buat, edit draft, activate/deactivate; tidak delete setelah diterbitkan. Detail tabs Informasi, Ketentuan, Stok & Budget, Voucher Terbit, Histori. Gunakan data aggregate backend atau beri label data tidak tersedia; jangan menjumlahkan satu halaman dan menyebut total.

| Section | Field dan perilaku |
|---|---|
| Informasi | voucher_name, voucher_type, description, terms, image, instructions |
| Manfaat | FIXED_DISCOUNT: face_value; PERCENT_DISCOUNT: discount_percent/max_discount_amount; PHYSICAL_GIFT/PRODUCT: item_ref, UOM, benefit_quantity; currency, estimated_cost |
| Distribusi | distribution_mode PUBLIC_CLAIM / DIRECT / POINT_REDEMPTION; bila backend mendukung multi channel, gunakan daftar aktual, jangan invent enum |
| Masa klaim | claim_start_at/claim_end_at khusus channel PUBLIC_CLAIM sesuai kontrak |
| Masa pakai | validity_mode FIXED_DATE (fixed_valid_to) atau DAYS_FROM_ISSUE (valid_days); bedakan masa klaim vs pemakaian |
| Cakupan | branch_scope/branches, customer_scope/customers, level_scope/levels, template items jika berlaku, min_purchase_amount |
| Stok/limit | stock_mode GLOBAL/BRANCH/UNLIMITED, quota, branch_stocks[], per_gp_limit; allocation branch terpisah dari usage scope |
| Kontrol | budget_amount, allow_promo_stack default false, requires_approval sesuai kontrak; sekali pakai dan tidak transferable read-only policy |

MVP FIXED_DISCOUNT, PERCENT_DISCOUNT, PHYSICAL_GIFT, PRODUCT; CASHBACK/SHIPPING/PARTNER disable sampai handler backend tersedia. Physical gift wajib stock allocation; jangan default unlimited. Quota/counter system-owned. Untuk template aktif yang sudah issue, manfaat/masa berlaku snapshot tidak dapat diubah pada voucher terbit. Preview voucher dengan teks SAMPLE (tanpa kode asli). Tampilkan review sebelum activate, termasuk channel dan terms expiry/refund yang sudah disahkan.

### 9.2 Distribusi Voucher `/vouchers/distributions`

Bukan promo dan bukan redeem manual. Marketing/authorized user memilih template DIRECT, penerima GP individual/multiple, qty per GP, alasan WELCOME/RETENTION/APPRECIATION/COMPENSATION atau nilai yang didukung API. Lookup server-side nama/kode GP; preview penerima, eligible/skipped bila API menyediakan preview, estimasi biaya dan batas stok. Jangan menyebarkan ke semua pelanggan tanpa pemilihan dan confirmation eksplisit. Submit satu batch dengan idempotency key; tampilkan batch ID dan per-GP result, sukses sebagian tidak dianggap sukses seluruhnya. Retry hanya item gagal sesuai kontrak, key stabil. Riwayat batch: creator, tanggal, template, jumlah diminta/berhasil/gagal, status; detail error per recipient. Tidak membuat voucher atau kode di browser. Jika kontrak distribusi tidak punya endpoint preview, tampilkan ringkasan input saja dan sebut validasi final oleh server.

### 9.3 Voucher Pelanggan `/vouchers/customers`

Kolom nama voucher, kode masked, GP owner, sumber LOYALTY_REDEMPTION/PUBLIC_CLAIM/DIRECT_DISTRIBUTION/LEGACY_REDEMPTION, issued_at, valid_to, status, cabang alokasi (jika ada). Filter template, source, GP, branch, status AVAILABLE/RESERVED/USED/EXPIRED/REVOKED, periode. Detail benefit/eligibility snapshot, source reference (link ke redemption/batch), validitas, stock allocation, riwayat penggunaan dan status. Tampilkan kode penuh hanya jika API/permission khusus mengizinkan dan diperlukan untuk tugas; tidak menaruh kode di URL, toast, telemetry atau export default. QR hanya untuk petugas yang berwenang, gunakan react-qr-code existing jika kontrak token mendukung. Revoke hanya method terotorisasi dengan alasan; jangan edit status/kode/owner/expiry langsung. Refund poin hanya alur loyalty yang ditentukan backend.

### 9.4 Penggunaan Voucher `/vouchers/usages`

Halaman operasional untuk Sales/cabang/Finance, bukan sekadar tabel. Bagian atas tombol **Validasi Voucher** (modal kode/QR input manual; camera scanning bukan MVP). Form: kode voucher, cabang yang dapat diakses, BC, jenis dokumen dan referensi transaksi ERP atau klaim barang. Validasi server menampilkan masked identity, manfaat, owner match, tanggal, scope, status, eligibility dan pesan blocker. Jangan mengekspos identitas pelanggan lain dari kode yang salah.

```text
Validasi → Reservasi → Penyelesaian manfaat → Finalisasi
          ↘ batal/release (jika aman) ↗
```

- Validate read-only, bukan penggunaan. Reserve menggunakan idempotency key dan hasil backend; tampilkan reservation ID dan deadline. Voucher yang sama tidak boleh dipakai cabang lain.
- Finalize transaksi setelah dokumen ERP yang sesuai (SO/SI linkage) atau bukti penyerahan barang disahkan. Input referensi/bukti dan catatan, bukan nilai final bebas. Role Finance jika benefit tertentu memerlukan approval. Status USED hanya jika backend benar-benar menyatakan manfaat selesai.
- Release bila batal aman, alasan wajib sesuai kontrak. Timeout/hasil belum pasti: cek detail/reconciliation; jangan otomatis melepas reservasi atau menerbitkan voucher baru. REVERSED tidak otomatis mengaktifkan voucher kembali. Revoke/refund mengikuti service backend.
- List usage: voucher masked, GP/BC, cabang, dokumen, status, waktu reserve/finalize, actual benefit/cost sesuai izin, petugas. Detail audit timeline dan evidence. Tidak ada CRUD transaksi bebas.

## 10. Permission dan akses cabang

Gunakan `RequireAuth`, `PermissionGate`, `useAuth`, `buildPermissionSlug` dan permission metadata backend. Nama role di bawah adalah konsep bisnis, bukan nama role hardcoded. Gate per resource/action, jangan hanya gate parent menu. Scope all/branch/own dan deny dari backend wajib dihormati. Periksa implementasi `hasPermission` dan `canAccessBranch`; izin read dan cabang harus dievaluasi untuk action yang sama, jangan menganggap semua izin cabang berlaku untuk semua resource. Backend menjadi otoritas final; frontend gating hanya UX.

| Peran | Hak yang disarankan |
|---|---|
| Marketing | Buat/edit draft Program/Promo/Voucher/Reward, publikasi sesuai approval, lihat peserta/hasil sesuai scope |
| Finance/Approver | Verifikasi pembayaran & target, approve/reject, budget, refund/reverse sesuai kewenangan |
| Sales / Cabang | Read program/promo yang relevan, validasi/reserve/finalize penggunaan sesuai cabang dan izin |
| Petugas fulfillment | Process/fulfill award dan voucher hadiah sesuai cabang |
| Auditor | Read history, laporan operasional, export jika diizinkan; tidak mutate |
| Administrator | Konfigurasi akses existing, bukan bypass seluruh aturan lifecycle |

Permission slug contoh target (verifikasi/seed di backend terlebih dahulu): `program.read/create/update/activate/deactivate/delete`, `program_participant.read/enroll/verify`, `program_award.read/approve/process/fulfill/reject`, `promo.read/create/update/activate/deactivate`, `promo_application.read/validate/reserve/finalize/release/reverse`, `voucher_template.read/create/update/activate/deactivate`, `customer_voucher.read/distribute/revoke`, `voucher_usage.read/validate/reserve/finalize/release/reverse`, `loyalty_redemption.read/approve/reject/process/complete/cancel/fail`. Notasi slash di sini adalah beberapa action terpisah, bukan slug literal. Existing loyalty resources masing-masing read/create/update/delete sesuai kontrak, kalkulasi action tersendiri. Tambah permission kode penuh, biaya dan export hanya jika backend mendukung field/action authorization. Jangan menyembunyikan data sensitif dengan CSS saja; minta backend tidak mengirimnya kepada role tak berhak.

## 11. API integration dan TypeScript

### 11.1 Pola existing

```ts
// Pola source existing; bukan endpoint baru yang sudah teruji.
const url = getQueryUrl(API_CONFIG.ENDPOINTS.LOYALTY_REWARD, {
  fields: ["id", "name", "reward_name", "status"],
  page: 1,
  per_page: 25,
});
const response = await apiFetch(url, { method: "GET", cache: "no-store" }, token);
```

`getQueryUrl` serialisasi query `?spec=<encoded JSON>`; gunakan `fields`, `filters`, `order_by`, `search`, `page`, `per_page` sesuai API. `listLoyaltyResource` sudah menangani array data/nested data/rows serta meta. Jangan mencampur `limit` dan `per_page` tanpa contract. Detail memakai `getResourceUrl` dengan identifier aktual; custom method POST `/api/resource/{resource}/method/{method}`. Child arrays melalui parent. Tambah `LOYALTY_LEVEL` di config (tidak terlihat pada bagian loyalty existing) dan resource target baru setelah diverifikasi.

### 11.2 Mapping endpoint baru (usulan backend README)

| UI | Resource / action |
|---|---|
| Program list/detail/form | `/api/resource/program` GET/POST/PUT, DELETE draft |
| Aktivasi Program | `program/method/activate`, `deactivate` |
| Peserta | `program_participant` read; `enroll`, `get_progress`, `verify` |
| Award | `program_award` read; `approve`, `process`, `fulfill`, `reject` |
| Promo | `promo` CRUD + `activate`, `deactivate` |
| Realisasi Promo | `promo_application` read + `validate`, `reserve`, `finalize`, `release`, `reverse` |
| Template Voucher | `voucher_template` CRUD + `activate`, `deactivate` |
| Distribusi & Voucher Pelanggan | `voucher_distribution_batch`, `customer_voucher` read + `distribute`, `revoke`, authorized detail |
| Penggunaan Voucher | `voucher_usage` read + `validate`, `reserve`, `finalize`, `release`, `reverse` |
| Saldo | existing `loyalty_redemption/method/get_balance` |
| Approval redeem | existing `loyalty_redemption/method/approve`, `reject` |
| Kalkulasi | existing `loyalty_calculation/method/run_calculation`; method lain verifikasi dokumen aktual |

Prefix resource custom method `/api/resource/`. Semua endpoint baru adalah target, bukan bukti deployed. Backend customer catalog API berbeda dari admin CRUD; jangan memakai public catalog sebagai list admin karena draft/private tidak tampil. Admin list/detail private membutuhkan read contract yang benar; jika backend tidak menyediakan list usage/batch/progress, laporkan kebutuhan endpoint, jangan membuka database lewat frontend.

### 11.3 Contoh payload draft master (dummy, bukan data produksi)

Program:
```json
{"program_name":"Belanja Berhadiah 2027","program_type":"SALES_TARGET","short_description":"Capai target pembelian","start_date":"2027-01-01","end_date":"2027-03-31","participation_mode":"OPT_IN","branch_scope":"SPECIFIC","branches":[{"branch":56}],"customer_scope":"ALL","level_scope":"ALL","budget_amount":50000000,"payment_policy":"FINANCE_VERIFICATION","reward_policy":"HIGHEST_ONLY","targets":[{"sequence":1,"metric":"NET_SALES","threshold":500000000,"reward_name":"Smart TV","reward_type":"PHYSICAL","reward_quantity":1,"estimated_cost":5000000}],"status":"DRAFT"}
```
Promo:
```json
{"promo_name":"Diskon HDP","promo_type":"PERCENT_DISCOUNT","short_description":"Diskon langsung","start_date":"2026-12-01","end_date":"2026-12-31","discount_percent":10,"max_discount_amount":1000000,"min_quantity":100,"branch_scope":"SPECIFIC","branches":[{"branch":56}],"items":[{"branch":56,"item_ref":"HDP-EXAMPLE","uom":"Roll","role":"QUALIFYING"}],"customer_scope":"ALL","level_scope":"ALL","budget_amount":20000000,"quota":100,"allow_voucher_stack":0,"status":"DRAFT"}
```
Voucher:
```json
{"voucher_name":"Voucher Klaim Smart TV","voucher_type":"PHYSICAL_GIFT","description":"Hak klaim hadiah","distribution_mode":"POINT_REDEMPTION","benefit_quantity":1,"item_ref":"TV-EXAMPLE","uom":"Unit","estimated_cost":5000000,"budget_amount":50000000,"validity_mode":"DAYS_FROM_ISSUE","valid_days":90,"stock_mode":"BRANCH","branch_stocks":[{"branch":56,"quota":10}],"branch_scope":"SPECIFIC","branches":[{"branch":56}],"customer_scope":"ALL","level_scope":"ALL","per_gp_limit":1,"allow_promo_stack":0,"status":"DRAFT"}
```
Reward mapping:
```json
{"reward_name":"Smart TV","reward_type":1,"conversion_type":"FIXED","point_required":50000,"fulfillment_type":"VOUCHER_CODE","voucher_template_id":101,"requires_approval":1,"auto_complete":1,"level_scope":"ALL","status":"DRAFT"}
```
Distribusi:
```json
{"voucher_template_id":101,"recipients":[{"gpid":1625,"quantity":1}],"reason":"APPRECIATION","idempotency_key":"test-distribution-001"}
```
Contoh di atas distribusi harus memakai template DIRECT atau channel yang kompatibel; template POINT_REDEMPTION pada contoh sebelumnya tidak boleh dipakai distribusi DIRECT tanpa konfigurasi channel yang sah. ID contoh semata, lookup actual wajib.

Reserve/finalize voucher:
```json
{"voucher_code":"SAMPLE-NOT-REAL","bcid":"BC-EXAMPLE","branch_id":56,"source_doc_type":"Sales Order","source_doc_id":"SO-EXAMPLE","idempotency_key":"test-reserve-001"}
```
```json
{"usage_id":901,"source_doc_type":"Sales Invoice","source_doc_id":"SI-EXAMPLE","evidence_ref":"verified-reference","idempotency_key":"test-finalize-001"}
```

### 11.4 Adapter dan error handling

Perkuat `loyaltyService.ts` tanpa merusak caller: preserve error_code, error_message, HTTP status dan structured field errors; cek top-level status failed/error dan nested business error meskipun HTTP 200. `readJson` existing sudah cek error_code tapi perlu review kasus status gagal tanpa error_code dan invalid envelope. Jangan default response invalid menjadi list kosong sukses. Jika endpoint memang boleh empty body, tangani eksplisit. Jangan fallback meta total ke page rows untuk total lintas halaman tanpa label yang tepat. Gunakan AbortSignal/stale response guard saat search, filter dan modal ditutup. Handle 401 melalui existing session callback, 403 dengan pesan akses, 409 state/idempotency conflict dengan refresh, 404 unavailable/deleted sesuai konteks, 5xx dan network timeout dengan retry aman.

Untuk mutation: simpan idempotency key per logical request dengan `crypto.randomUUID()` atau helper existing. Retry payload sama pakai key sama; edit payload setelah kegagalan definitif merupakan request baru; timeout unknown harus rekonsiliasi sebelum key baru. Jangan generic automatic retry mutation tanpa contract. Tidak menyimpan kode voucher atau data pelanggan sensitif dalam persisted state. Jangan log token/payload rahasia.

Tipe domain: Program, ProgramTarget, ProgramParticipant, ProgramAward, Promo, PromoItem, PromoApplication, VoucherTemplate, CustomerVoucher, VoucherUsage, VoucherDistributionBatch, LoyaltyRewardVoucherLink, RedemptionFlowVersion. Definisikan enum dan DTO input/output sesuai schema actual; mapper normalisasi nullable, boolean 0/1, Link numeric/object, decimals, error envelope. Jangan menggunakan `any` luas atau melakukan casting data tak tervalidasi sebagai sukses. Pisahkan payload builder master dari row response; whitelist field writable, child arrays hanya field input, jangan spread seluruh row ke PUT.

## 12. Rekomendasi struktur file

```text
src/
  app/
    rewards-benefits/page.tsx
    programs/page.tsx
    programs/participants/page.tsx
    programs/awards/page.tsx
    promos/page.tsx
    promos/applications/page.tsx
    loyalty/{periods,rules,levels,calculations,balances,rewards,reward-masters,redemptions}/page.tsx
    vouchers/page.tsx
    vouchers/{distributions,customers,usages}/page.tsx
  components/
    rewards-benefits/shared/       # ModuleShell, ModuleTabs, WizardShell, SetupChecklist, MobilePreview, VisibilityStatus, NextAction, ScopePicker, StatusBadge, HistoryTimeline
    programs/                     # List, Form, Detail, ParticipantList, AwardList
    promos/                       # List, Form, Detail, ApplicationList
    loyalty/                      # Period/Rule/Level/Calculation/Balance/Reward/Redemption
    vouchers/                     # TemplateList/Form, Distribution, CustomerVoucher, Usage
  mocks/rewards/                  # demo-only shared fixture + mock adapter, reuse existing
  services/
    loyaltyService.ts             # extend existing
    programService.ts
    promoService.ts
    voucherService.ts
  types/
    loyalty.ts                    # extend existing
    program.ts
    promo.ts
    voucher.ts
  config/api.ts                   # extend constants
  config/filterFields.ts          # add supported filters
  components/layout/Sidebar.tsx   # register routes/search
```

Nama file baru adalah rekomendasi; jangan memecah satu file menjadi puluhan abstractions tanpa kebutuhan. Shared form pieces digunakan oleh tiga domain, namun payload/lifecycle tetap terpisah. Tidak menambah package bila native/komponen existing cukup. Update helpTopics/feature tour hanya bila diperlukan untuk navigasi baru, bukan wajib menambah tour setiap halaman.

## 13. Skenario pengujian dan acceptance criteria

| Area | Harus lulus |
|---|---|
| Navigasi | Tepat 5 sidebar entries (atau lebih sedikit sesuai izin), seluruh 17 route tetap bisa diakses melalui tab/search, direct URL, collapse, mobile, back/forward dan refresh static route; fallback tab pertama berizin |
| Wizard | Keempat wizard berjalan dari draft ke review; conditional fields, draft persist, step validation, back tanpa kehilangan data, publish confirmation dan next-action link |
| Preview | Perubahan nama/gambar/manfaat/ketentuan langsung terlihat; konteks PT ABC/BC, visibility reason, no internal cost/token leakage; draft tidak live |
| Setup | Checklist berbasis data; promo independen dari loyalty/voucher; template channel tepat; link permission-aware; loading/unknown bukan false |
| Demo | Shared fixture, approval/reject konsisten, local vs shared mock jelas, reset, production bundle tidak berisi fixture |
| Authz | Marketing bukan admin bisa masuk sesuai izin; Finance/branch scope; read-only tidak melihat mutation; direct URL forbidden; deny rule; session expired; logout membersihkan data private |
| Master form | Draft create/update, required dan conditional fields, ALL/SPECIFIC, numeric link, child duplicates, tanggal, upload, cancel dirty, no accidental status/counter updates |
| Program | Join/enroll/verify sesuai role, stale progress warning, tier highest/cumulative, award direct fulfillment tanpa voucher, no edit progress |
| Promo | Rule UI conditional, unsupported types disabled, realisasi dengan bukti, no voucher issuance, margin/stacking error |
| Loyalty | Existing balance/period/rule/level, reward mapping, approval PENDING, legacy vs new COMPLETED, no double debit, no direct ledger edit |
| Voucher | Channel eligibility, validity window, stock allocation, batch partial result, masked code, validate vs reserve, finalize/release/revoke, no manual status or duplicate issue |
| Async | HTTP 200 business error, invalid envelope, 401/403/404/409/5xx, timeout unknown, stale search response, double click, idempotent retry |
| Responsive | Desktop 1366px, tablet, mobile; modal scroll, table scroll, keyboard/focus, accessible inputs |
| Regression | Existing customer, banner, credit policy, files, roles, auth, dashboard dan static export tetap berjalan |

Gunakan test framework existing jika ada. ZIP `package.json` belum menunjukkan script test; bila belum ada, tambah test ringan untuk mapper/payload/permission/action state menggunakan tooling yang disetujui, serta checklist integrasi staging dengan test GP/branch sintetis. Jangan klaim integration test API live jika belum tersedia. Jalankan `npm run lint`, `npx tsc --noEmit`, `npm run build` setelah dependencies sesuai lockfile tersedia; laporkan baseline error existing terpisah dari regression baru. Verifikasi output `out/` berisi route statis, tidak membutuhkan Next server, refresh deep link berhasil di hosting existing. Jangan upgrade Next/React/Node hanya untuk fitur ini. Gunakan staging, bukan API production hardcoded.

## 14. Tahapan implementasi dan Definition of Done

1. Audit branch aktual dan implementasi mock existing. Refactor sidebar menjadi 5 menu, shared module shell, tab, Ringkasan dan route/permission mapping tanpa menghapus halaman lama. Pertahankan mock data dan API adapter existing.
2. Buat WizardShell, Preview Mobile, VisibilityStatus, SetupChecklist dan contextual CTA. Terapkan pertama pada Promo sebagai alur Marketing paling sederhana, lalu Program, Voucher dan Katalog Penukaran.
3. Tata ulang Loyalty menjadi lima tab dengan Pengaturan berisi empat halaman; integrasikan CTA Master Voucher → Katalog → Penukaran → Voucher Pelanggan. Pertahankan lifecycle dan histori.
4. Selesaikan workflow Program, Promo, Voucher dan semua 17 halaman operasional dalam mode mock.
5. Verifikasi API actual, sambungkan endpoint yang siap melalui adapter; catat capability yang masih belum tersedia.
6. Hardening: permission, static export, concurrency UX/idempotency, accessibility, regression dan staging validation.

Deliverable Codex: source perubahan nyata, route/menu lengkap, service/type, permission mapping, dokumentasi request/response per halaman, screenshot staging jika tersedia, test/checklist dan hasil command aktual, daftar endpoint yang belum tersedia, langkah deployment static export. Jangan mengubah backend dari repo frontend secara diam-diam. Jika endpoint/policy belum ada, catat blocker yang spesifik dan disable tindakan terkait. Bedakan selesai demo (UI/UX dan mock workflow lulus) dari siap produksi (API nyata, permission, lifecycle, validation dan test lulus). Fixture UI saja tidak cukup untuk menyatakan siap produksi.

## 15. Asumsi dan batasan

Audit berdasarkan snapshot ZIP, bukan branch Git terbaru atau runtime production. Spesifikasi backend sebelumnya adalah target rancangan, belum diverifikasi terhadap backend yang sudah dikerjakan Codex. Nama route, grouping menu, field UI, permission slug, tipe MVP dan fallback capability adalah usulan teknis untuk disesuaikan dengan contract aktual. Konsep bisnis final tidak berubah. Jangan memasukkan Executive Dashboard dan simulasi transaksi gabungan; angka pada payload hanyalah contoh untuk developer/testing. Kebijakan Finance (margin, anggaran, expiry/refund, pembayaran dan stacking) harus disahkan sebelum activation produksi. Jangan menebak atau meng-hardcode kebijakan tersebut di UI.


## 16. Shared mock dataset — wajib dipertahankan sampai API siap

Baca `Ekaplus_Shared_Demo_Data.zip`, khususnya `rewards-demo.json` dan README fixture. Jangan membuat ulang dummy per halaman atau mengganti ID yang telah dipakai Ekaplus Mobile. Gunakan satu repository mock state dan adapter API dengan interface sama. Reuse implementasi Local Mock yang sudah terlihat pada screenshot; jangan membuat mock kedua yang independen.

- Default API untuk build produksi; mode demo explicit. Label DEMO dan as-of 15 Feb 2027 dari `meta.as_of`, Reset Demo dengan konfirmasi, data sintetis/role demo terisolasi, tidak ada mutasi ke ERP/API nyata. Jangan menyimpan mock di public/production bundle.
- Baseline PT ABC GP 910001, BC 930001/930002: saldo 84.450, earned 129.450, used 10.000, reserved 35.000, Gold. Japan Trip 2.094.500.000 / 5.000.000.000 (41,89%). Promo Diskon HDP 10%, voucher belanja Rp100.000 hasil redemption. Baca nilai dari fixture, jangan hardcode angka ke UI.
- `RDM-DEMO-002` pending smartphone: approve menghasilkan tepat satu voucher template 602, reserved berkurang 35.000, used bertambah 35.000, available tetap 84.450. Reject dari baseline menghasilkan available 119.450 tanpa voucher. Reset mengembalikan baseline. Penggunaan voucher tidak memotong poin lagi. Program/Promo tidak menerbitkan voucher.
- Semua kartu Ringkasan, checklist, filter, detail, preview dan CTA mengambil state yang sama; mutasi invalidasi selector/cache yang terkait. Preview konteks GP/BC menggunakan aturan eligibility fixture, bukan selalu semua pelanggan. Draft tidak tampil pada katalog mock mobile.
- File JSON yang identik hanya menjamin initial state sama; Local Mock ePanel tidak otomatis mengubah mobile. Pertahankan label Local Mock jika belum ada shared mock API. Bila demo lintas aplikasi realtime diperlukan, gunakan satu mock HTTP service terpisah sesuai README fixture; Next static export tidak dapat menjadi server API. Jangan mengklaim perubahan sudah terlihat di HP jika hanya local preview.
- Mode API: no silent fallback; jika endpoint belum tersedia, tunjukkan blocker spesifik. Preview dapat tetap menampilkan data draft user tanpa mengklaim data telah dipublikasikan.

## 17. Acceptance scenario utama untuk user Marketing baru

Uji dengan role Marketing non-admin: buka Rewards & Benefits → Promo → Buat Promo. Isi informasi, manfaat, target, ketentuan; lihat preview draft sesuai input; simpan draft, lanjut review dan publish sesuai permission. Lihat status publikasi dan lokasi tampil; buka Penggunaan Promo dari CTA. Skenario ini harus selesai tanpa membuka Periode Poin, Master Reward atau Master Voucher dan tanpa mengetahui struktur DB. Uji role Finance yang hanya punya approval: masuk langsung ke tab Penukaran Poin melalui Ringkasan atau menu search, approve/reject, cek hasil voucher dan saldo. Uji pengguna tanpa hak read seluruh modul: menu tidak tampil dan direct URL ditolak. Uji keyboard, layar sempit, reload, back navigation, serta draft yang belum disimpan.

Codex wajib mengirim laporan sebelum/sesudah sidebar, screenshot desktop dan mobile preview jika runtime bisa dijalankan, hasil test/lint/build aktual, mapping route dan permission yang berubah, serta daftar dependency API yang belum siap. Jangan mengubah source mobile atau backend dari repo ePanel; dokumentasikan kontrak yang perlu dikoordinasikan.
