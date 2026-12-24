# Implementasi Modul Promo — ePanel Ekaplus

## 1. Tujuan dan instruksi untuk Codex

Buat modul pengelolaan Promo pada ePanel (admin internal), menggunakan resource Promo yang sudah tersedia pada backend GoBack. Promo akan ditampilkan kepada customer di Ekaplus berdasarkan cakupan yang berlaku.

- Pelajari struktur proyek ePanel, routing, API client, authentication, permission, komponen, design system, serta pola CRUD yang telah ada sebelum mulai implementasi.
- Gunakan kembali komponen yang tersedia: table, pagination, filter, modal/dialog, search-select, form, date-time picker, upload, confirmation, toast, skeleton, empty/error state.
- Ikuti style, bahasa, tema light/dark, responsivitas, dan pola master data yang sudah ada. Jangan membangun design system baru.
- Pertahankan modul lain, jangan refactor di luar cakupan.
- Implementasi tahap ini khusus administrasi Promo di ePanel. Jangan mengubah backend/metadata, aplikasi customer Ekaplus, atau ERPNext tanpa persetujuan.
- Jika kontrak suatu API belum diketahui, cari implementasi yang sudah ada di repository atau dokumentasi proyek. Jangan membuat endpoint, field, atau response palsu untuk production. Laporkan bagian yang masih terblokir.

## 2. Scope fitur dan navigasi

Tambahkan menu **Promo** pada kelompok menu yang sesuai dengan struktur ePanel (Marketing jika tersedia). Ikuti pola route dan permission proyek.

Fitur:
1. Daftar promo: search, filter, sorting, pagination.
2. Tambah promo.
3. Detail dan edit promo.
4. Aktifkan/nonaktifkan promo.
5. Hapus promo dengan konfirmasi dan penanganan error server.
6. Preview promo (banner dan kartu promo customer).
7. Opsional: duplikat promo sebagai form tambah baru, bukan mengubah record lama.

## 3. API

Base URL development: https://api-ekaplusdev.ekatunggal.com

Gunakan konfigurasi base URL dan API client yang sudah ada. Jangan hardcode domain development di komponen, menyimpan token di file source, atau membuat mekanisme login baru.

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | /api/resource/promo | List promo |
| POST | /api/resource/promo | Create promo |
| GET | /api/resource/promo/{id} | Detail promo |
| PUT | /api/resource/promo/{id} | Update promo |
| DELETE | /api/resource/promo/{id} | Delete promo |

**Penting: endpoint detail, PUT, dan DELETE wajib menggunakan `id` record, bukan `name` atau `promo_name`.**

- `id`: identifier internal yang dikembalikan API; gunakan untuk row key, routing, detail, edit, delete, dan perubahan is_active. Pertahankan tipe ID sesuai kontrak backend.
- `name`: kode promo otomatis dari naming series `series:PRM.YYYY..MM..DD..#####.`; read-only, tidak perlu diisi oleh admin.
- `promo_name`: nama promo unik dan wajib diisi admin.
- Baca pola response envelope, query filters, search, paging, sorting, dan include child table dari API client dan resource lain yang sudah berjalan. Jangan mengasumsikan format Frappe/ERPNext hanya karena endpoint mirip.
- Saat edit, ambil detail terbaru beserta child table. Pertahankan identifier child row yang disyaratkan backend saat update; jangan mengirim ulang field sistem secara sembarangan.
- Untuk aktifkan/nonaktifkan gunakan PUT pada ID yang benar dengan `is_active` 1/0. Verifikasi apakah PUT menerima partial update atau membutuhkan payload lengkap; jangan sampai scope dan field lain hilang.
- Setelah mutasi sukses, invalidate/refetch data dan tampilkan status terbaru.
- Tampilkan pesan validasi/error backend; jangan menampilkan sukses bila request gagal.

## 4. Daftar Promo

Gunakan pola list/master data yang sudah berlaku di ePanel.

Kolom yang disarankan:
- Thumbnail (promo_image, fallback yang wajar).
- Kode promo (name) dan nama promo (promo_name).
- Jenis promo dan benefit ringkas.
- Periode (start_date–end_date).
- Cakupan cabang, customer, dan produk (ringkas All atau jumlah pilihan apabila jumlah valid tersedia).
- Status periode, indikator unggulan, aksi.

Search: name, promo_name, description (sesuai SearchFields backend).
Filter jika didukung server: jenis promo, status, periode, featured, cabang.
Default usulan sorting: sort_order ASC; gunakan name/id sebagai secondary tie-breaker bila didukung. Jangan melakukan filter/sort global hanya pada halaman yang sedang dipaginasi. Apabila server belum mendukung filter tertentu, gunakan alternatif yang benar atau laporkan keterbatasannya.
Aksi: lihat, edit, aktif/nonaktif, hapus. Opsi duplikat jika sesuai pola UI ePanel.

Status periode dihitung dari data:
- Nonaktif: is_active = 0, terlepas dari periode.
- Terjadwal: aktif dan sekarang sebelum start_date.
- Berlangsung: aktif dan start_date <= sekarang <= end_date.
- Berakhir: aktif dan sekarang setelah end_date.
- Data tanggal tidak valid: tampilkan status tidak valid/tidak diketahui, jangan menganggap berlangsung.

Tidak perlu field status baru pada database. Gunakan timezone bisnis sesuai konfigurasi backend/aplikasi. Jangan mengubah waktu diam-diam dengan konversi UTC yang tidak sesuai kontrak.

Kartu statistik bersifat opsional; tampilkan hanya jika dapat dihitung secara akurat terhadap seluruh data yang relevan, bukan hanya page aktif.

## 5. Form Tambah/Edit

Gunakan satu halaman form dengan pengelompokan yang jelas (atau layout master form existing jika konsisten). Jangan menampilkan semua field benefit sekaligus. Gunakan label yang mudah dipahami admin, sambil mempertahankan field/value API asli.

### A. Informasi Promo

| Field API | UI | Ketentuan |
|---|---|---|
| promo_name | Nama Promo | Data, mandatory, unique |
| promo_type | Jenis Promo | Select, mandatory |
| description | Deskripsi | Textarea, mandatory |
| terms_and_conditions | Syarat & Ketentuan | Textarea, mandatory |
| start_date | Mulai | Datetime, mandatory |
| end_date | Berakhir | Datetime, mandatory |
| is_active | Aktif | Switch/checkbox, default 0 |
| is_featured | Promo Unggulan | Switch/checkbox, default 0 |
| sort_order | Urutan | Integer, default 0 |

Gunakan format tanggal untuk input dan payload yang kompatibel dengan backend; contoh payload `2026-12-22 00:00:00`. Perhatikan jam mulai dan berakhir, bukan tanggal saja.

### B. Benefit Promo (dinamis)

Nilai promo_type harus persis mengikuti backend:

| Nilai promo_type | Field benefit yang tampil |
|---|---|
| Percentage Discount | discount_percentage, max_discount_amount |
| Fixed Discount | discount_amount |
| Special Price | special_price |
| Bonus Item | bonus_item, bonus_qty |
| Free Shipping | Tidak ada field benefit tambahan pada metadata saat ini |
| Other | Benefit dijelaskan melalui description dan terms_and_conditions |

Semua angka benefit default 0. bonus_item adalah Link ke resource item.

- Percentage: diskon > 0 dan <= 100%. Maksimum diskon tidak negatif.
- Fixed: nominal diskon > 0.
- Special Price: harga khusus > 0.
- Bonus Item: item wajib dipilih, bonus_qty > 0.
- Saat mengganti promo_type, bersihkan field benefit yang tidak relevan (angka menjadi 0, link menjadi kosong/null sesuai kontrak backend), termasuk saat edit.
- Gunakan format rupiah di tampilan untuk nilai uang, tetapi kirim angka murni ke API.
- Free Shipping dan Other tidak memiliki field perhitungan tambahan saat ini. Jangan mengarang field baru atau menjanjikan perhitungan otomatis.

### C. Ketentuan Promo

| Field | Tipe / default | Label |
|---|---|---|
| minimum_purchase_amount | Float / 0 | Minimal Pembelian (Rp) |
| minimum_purchase_qty | Float / 0 | Minimal Kuantitas |
| usage_limit | Int / 0 | Batas Penggunaan Total |
| usage_limit_per_customer | Int / 0 | Batas Penggunaan per Customer |
| is_combinable | Check / 0 | Dapat Digabung dengan Promo Lain |

Seluruh batas dan kuantitas tidak boleh negatif; batas penggunaan harus integer.
Usulan arti nilai 0: tidak ada batasan untuk field minimum/limit/maksimum diskon. Konfirmasi konsistensinya dengan rule backend sebelum menampilkan keterangan tersebut sebagai aturan final.
Field usage_limit, usage_limit_per_customer dan is_combinable saat ini dikelola sebagai konfigurasi. Jangan mengklaim kuota tersisa, jumlah penggunaan, atau aturan stacking telah berjalan tanpa bukti backend transaksi.

### D. Cakupan Cabang (multi-select child table)

- branch_scope: Select dengan nilai API `All` atau `Selected`, default All.
- branches: Table promo_branch.
- All: sembunyikan/disable pemilihan, payload branches = [].
- Selected: tampilkan pencarian master cabang dan daftar cabang terpilih. Minimal satu baris; bisa menambah lebih dari satu dan menghapus setiap pilihan.
- Tampilkan nama/kode cabang yang mudah dipahami; kirim nilai Link branch sesuai format ID/reference API. Jangan memakai display label sebagai referensi.
- Cegah duplikasi branch.

Struktur tiap child promo_branch:
`branch` — Link ke branch.
Contoh:

```json
{
  "branch_scope": "Selected",
  "branches": [
    {"branch": "56"},
    {"branch": "59"}
  ]
}
```

### E. Cakupan Customer (multi-level, multi-select child table)

- customer_scope: Select `All` atau `Selected`, default All.
- customers: Table promo_customer.
- All: payload customers = [], tanpa pemilihan customer.
- Selected: gunakan tabel target dengan aksi tambah/hapus, minimal satu baris dan dapat menambah banyak customer. Setiap baris boleh memiliki level yang berbeda, termasuk kombinasi NBID, GPID, GCID dan BCID pada promo yang sama.
- Alur tambah: pilih level → cari master customer sesuai level → pilih hasil → tambah ke daftar.
- Admin tidak mengetik ID atau nama customer secara manual. Isi data dari pilihan master customer. Gunakan API autocomplete/search/pagination yang sudah digunakan ePanel untuk tiap level.
- Tampilkan kolom Level, Customer ID, Nama Customer, Cabang (jika tersedia), dan Aksi.
- Untuk BCID, tampilkan/isi cabang dari master yang sesuai apabila tersedia. Untuk level lain jangan memaksa cabang tertentu tanpa memastikan kontrak backend. Gunakan `branch` jika memang relevan dan sesuai data master.
- Cegah duplikasi kombinasi level + customer_id + branch yang telah dinormalisasi.
- Jangan mengganti level/cakupan customer secara otomatis ketika admin mengubah cakupan cabang. Validasi konflik berdasarkan aturan backend yang berlaku.
- Cocokkan aturan targeting dengan method GetPromosByScope yang sudah ada bila tersedia. Jangan membuat algoritma eligibility frontend yang berbeda dari backend.

Struktur tiap child promo_customer:

| Field | Tipe | Keterangan |
|---|---|---|
| level | Select, wajib | NBID / GPID / GCID / BCID (uppercase) |
| customer_id | Data, wajib | ID customer pada level yang dipilih |
| customer_name | Data | Nama customer terpilih dari master |
| branch | Link branch | Opsional pada metadata |

Contoh:

```json
{
  "customer_scope": "Selected",
  "customers": [
    {"level": "GPID", "customer_id": "1", "customer_name": "PT Customer A"},
    {"level": "GCID", "customer_id": "12", "customer_name": "PT Customer B"},
    {"level": "BCID", "customer_id": "25", "customer_name": "Toko Furniture C", "branch": "59"}
  ]
}
```

Cakupan cabang dan customer adalah dua pengaturan independen. Interpretasi yang diusulkan (verifikasi terhadap method backend):
- All + All: semua customer/cabang yang berhak.
- Selected branch + All customer: customer dalam cabang terpilih.
- All branch + Selected customer: target customer terpilih dan turunannya sesuai hierarki.
- Selected branch + Selected customer: irisan cakupan cabang dan customer.
- Antar baris target customer menggunakan OR; antar dimensi cakupan menggunakan AND pada konteks yang relevan.
- Hindari penghitungan ganda ketika parent dan child customer sama-sama terpilih. Penentuan akses aktual adalah tanggung jawab server.

### F. Cakupan Produk

- item_scope: Select `All` atau `Selected`, default All.
- items: Table promo_item.
- All: items = [].
- Selected: tampilkan pencarian item master, daftar item terpilih dan aksi hapus. Minimal satu pilihan, cegah duplikasi sesuai identitas row.
- **Metadata child promo_item belum diberikan**. Sebelum membuat request untuk Selected, periksa schema resource promo_item yang nyata di repository/dokumentasi. Jangan menebak nama field child item. Laporkan blocker jika schema tidak tersedia.

### G. Media Promo

| Field | Tipe | Penggunaan UI |
|---|---|---|
| banner | AttachImage, IsPrivate false | Banner promo |
| promo_image | AttachImage, IsPrivate false | Gambar kartu/detail promo |

- Gunakan mekanisme upload existing ePanel. Upload file, lalu simpan path/reference yang diberikan server di payload promo, misalnya `/files/promo-banner.jpg`.
- Jangan mengirim object File mentah di JSON payload promo.
- Preview, replace, remove image; dukung path relatif melalui resolver URL aset yang sudah ada.
- Validasi jenis dan ukuran file sesuai aturan upload backend. Editor memakai rasio banner promo 2,15:1 (1290 × 600 px) dan gambar promo 1:1.
- Jangan membuat URL upload baru atau menyimpan base64 jika tidak sesuai mekanisme backend.
- Preview kartu promo menggunakan nilai form aktual (nama, periode, benefit, deskripsi, media). Jangan mengklaim preview identik dengan customer UI jika belum diverifikasi.

## 6. Contoh Payload POST

Berikut contoh untuk dua cabang dan tiga target customer. ID/nama/path merupakan contoh ilustrasi, bukan master data production.

```json
{
  "promo_name": "Promo Spesial Akhir Tahun 2026",
  "promo_type": "Percentage Discount",
  "description": "Nikmati diskon 10% untuk pembelian produk yang memenuhi ketentuan.",
  "terms_and_conditions": "Minimal pembelian Rp5.000.000. Maksimal diskon Rp1.000.000. Tidak dapat digabungkan dengan promo lainnya.",
  "start_date": "2026-12-22 00:00:00",
  "end_date": "2026-12-31 23:59:59",
  "is_active": 1,
  "is_featured": 1,
  "sort_order": 1,
  "discount_percentage": 10,
  "discount_amount": 0,
  "max_discount_amount": 1000000,
  "special_price": 0,
  "bonus_qty": 0,
  "minimum_purchase_amount": 5000000,
  "minimum_purchase_qty": 0,
  "usage_limit": 100,
  "usage_limit_per_customer": 5,
  "is_combinable": 0,
  "branch_scope": "Selected",
  "branches": [
    {"branch": "56"},
    {"branch": "59"}
  ],
  "customer_scope": "Selected",
  "customers": [
    {"level": "GPID", "customer_id": "1", "customer_name": "PT Customer A"},
    {"level": "GCID", "customer_id": "12", "customer_name": "PT Customer B"},
    {"level": "BCID", "customer_id": "25", "customer_name": "Toko Furniture C", "branch": "59"}
  ],
  "item_scope": "All",
  "items": [],
  "banner": "/files/promo-banner.jpg",
  "promo_image": "/files/promo-image.jpg"
}
```

Field bonus_item tidak diperlukan pada Percentage Discount. Pada PUT setelah berganti dari Bonus Item, gunakan representasi kosong yang benar menurut kontrak backend agar nilai lama terhapus.
Tidak perlu mengirim id/name untuk create. Gunakan 0/1 untuk Check sesuai contoh kontrak yang diberikan. Jangan mengandalkan truthiness string "0" untuk interpretasi checkbox.

## 7. UX, akses, dan error handling

- Admin ePanel hanya dapat melakukan aksi yang diizinkan role-nya. API menggunakan auth yang sudah ada; PublicList dan PublicRead pada metadata bernilai false.
- State loading awal, empty list, tidak ada hasil pencarian, error jaringan, error validasi, permission denied, dan not found harus jelas.
- Form edit harus memuat data aktual, termasuk seluruh pilihan cabang/customer/item dan media. Jangan kehilangan child rows yang belum terlihat/terload.
- Disable submit saat proses simpan; cegah duplicate submission.
- Setelah sukses, kembali/refetch sesuai pola navigasi ePanel. Saat gagal, pertahankan input.
- Konfirmasi hapus dengan nama/kode promo; tunduk pada permission dan penolakan server. Jangan membuat cascade delete baru.
- Konfirmasi perubahan aktif/nonaktif bila sesuai pola aplikasi; jelaskan efeknya.
- Validasi wajib, whitespace-only, duplikat, angka, dan tanggal (end_date tidak lebih awal dari start_date).
- Tangani pelanggaran unique promo_name dari server sebagai field error. Validasi frontend tidak menggantikan server.
- Pastikan form nyaman digunakan pada desktop dan mobile, light dan dark mode. Gunakan label, fokus keyboard, pesan error yang terhubung dengan input, dan ukuran target aksi yang layak.

## 8. Acceptance criteria dan pengujian

- [ ] Menu Promo muncul pada lokasi dan role yang tepat.
- [ ] List menggunakan API nyata; search/filter/pagination/sort yang diaktifkan berfungsi sesuai kontrak.
- [ ] Detail, edit, toggle, delete, dan route detail memakai id, bukan name.
- [ ] Create mengirim field API dengan tipe dan enum yang benar.
- [ ] Keenam promo_type menampilkan benefit yang tepat dan mereset nilai tidak relevan saat tipe berubah.
- [ ] Form menolak required field kosong, tanggal terbalik, persentase tidak sah, angka negatif, dan promo_name duplikat (error dari server).
- [ ] Multi-branch: tambah dua atau lebih, hapus satu, cegah duplikat, simpan dan baca kembali.
- [ ] Multi-customer: tambah beberapa target dengan level NBID/GPID/GCID/BCID termasuk campuran level, isi nama/ID/cabang dari master, cegah duplikat, simpan dan baca kembali.
- [ ] Perubahan All → Selected membutuhkan minimal satu child; Selected → All menyimpan array kosong; verifikasi server benar-benar menghapus relasi lama.
- [ ] Cakupan item All berfungsi; Selected diuji setelah metadata promo_item dikonfirmasi.
- [ ] Edit promo tidak menghilangkan field atau child row yang tidak diubah, termasuk saat toggle is_active.
- [ ] Status periode benar sebelum mulai, tepat saat mulai/akhir, setelah akhir, dan ketika nonaktif, sesuai timezone yang disepakati.
- [ ] Upload dan preview banner serta promo_image menggunakan path server dan mekanisme existing; kegagalan upload ditangani.
- [ ] Error jaringan, API, permission, 404, dan duplicate submit ditangani tanpa false success.
- [ ] Tampilan responsif dan konsisten dengan ePanel.
- [ ] Jalankan lint, typecheck, build, dan test yang tersedia dalam proyek. Laporkan hasil aktual dan test yang belum bisa dijalankan.

## 9. Batasan dan hal yang harus dikonfirmasi

Jangan menambahkan perhitungan diskon transaksi, auto-apply Sales Order ERPNext, redemption/usage counter, atau workflow approval pada tahap ini. Metadata Promo saja belum membuktikan fungsi-fungsi tersebut tersedia.

Detail yang belum disediakan: schema promo_item, format response/query list, detail API master cabang/customer/item pada setiap level, kontrak upload, semantics PUT terhadap child rows, timezone, arti 0 pada limit, identitas customer untuk batas penggunaan, serta aturan penargetan aktual GetPromosByScope. Gunakan implementasi existing sebagai sumber kebenaran; jika belum ditemukan, laporkan, jangan mengarang.

## 10. Output pekerjaan Codex

Setelah selesai:
- Ringkas implementasi, route, dan file yang dibuat/diubah.
- Jelaskan API nyata yang dipakai dan mapping field.
- Laporkan keputusan desain yang diambil serta kontrak yang dikonfirmasi/belum dikonfirmasi.
- Sertakan hasil pengujian dan keterbatasan.
- Jangan menyatakan fitur selesai jika masih mock atau belum terhubung API. Pisahkan secara jelas fitur yang selesai dan yang terblokir.
