# Customer Service — ePanel

## 1. Tujuan

Implementasikan modul Customer Service pada ePanel (Next.js) untuk menerima, membaca, membalas, dan menyelesaikan laporan Masukan/Kendala dari pengguna EkaPlus. ePanel hanya berperan sebagai Admin.

Sebelum coding, pelajari README proyek, struktur folder, API client, autentikasi, permission, komponen UI, design system, pagination, dan pola CRUD existing. Gunakan standar existing; jangan membuat arsitektur atau design system baru.

## 2. Scope

Menu Customer Service:
- Daftar Laporan: ringkasan status, daftar/filter/pencarian, detail, percakapan, balasan, status baca, penyelesaian.
- Kategori Laporan: daftar, tambah, edit, aktif/nonaktif.

Tidak ada menu feedback_message tersendiri. Tidak ada pembuatan laporan customer melalui ePanel. Di luar scope: perubahan EkaPlus, attachment pesan, assignment, SLA, priority, rating, reopen, dan perubahan schema backend.

## 3. API

Base URL: `https://api-ekaplus.ekatunggal.com/api/resource`

| Resource | URL |
|---|---|
| feedback | https://api-ekaplus.ekatunggal.com/api/resource/feedback |
| feedback_category | https://api-ekaplus.ekatunggal.com/api/resource/feedback_category |
| feedback_message | https://api-ekaplus.ekatunggal.com/api/resource/feedback_message |

Gunakan API client dan konfigurasi environment existing. Jangan hardcode token atau membuat mekanisme autentikasi baru. Verifikasi method, format filters, fields, order_by, pagination, envelope response, format tanggal, permission, dan mekanisme link user dari implementasi existing. Contoh request di bawah bersifat ilustratif, bukan kontrak API yang sudah diverifikasi.

## 4. Data model

### feedback

| Field | Keterangan |
|---|---|
| name | ID laporan |
| type | Masukan / Kendala |
| category | Link feedback_category |
| description | Isi laporan awal |
| status_feedback | Menunggu / Dibalas / Selesai |
| last_reply_at | Waktu balasan terakhir |
| last_reply_by | User yang terakhir membalas |
| closed_at | Waktu penyelesaian |
| closed_by | User yang menyelesaikan |
| file_attachment | Lampiran awal private |
| created_by | Identitas pelapor (audit bawaan) |
| updated_by | Identitas pengubah terakhir (audit bawaan) |
| created_at / updated_at | Timestamp audit, verifikasi nama aktual |

**Penting:** field `user` akan dihapus. Jangan bergantung pada field tersebut. `customer_name` pada SearchFields backend akan diperbaiki kemudian; jangan menganggap field tersebut tersedia. Jangan menambah subject atau field customer lainnya.

### feedback_category

| Field | Keterangan |
|---|---|
| name | ID kategori |
| feedback_category_name | Nama kategori, required dan unique |
| type | Masukan / Kendala, opsional |
| disabled | Check, default 0 |
| description | Deskripsi opsional |

### feedback_message

| Field | Keterangan |
|---|---|
| name | ID pesan |
| feedback | Link feedback, required |
| sender_type | Customer / Admin |
| message | Isi pesan |
| is_read | Check, default 0 |
| read_at | Waktu dibaca |
| feedback_message_attachment | Lampiran gambar private; belum diimplementasikan di ePanel |
| created_by | Identitas pengirim pesan |
| updated_by | Identitas pengubah terakhir |
| created_at / updated_at | Timestamp audit, verifikasi nama aktual |

Field attachment pesan sudah tersedia di schema backend. ePanel dapat preview/download attachment existing secara terautentikasi, tetapi upload attachment baru pada balasan Admin tetap di luar scope tahap ini dan field tersebut tidak dikirim saat membalas.

## 5. Identitas pengguna

- Pelapor awal: `feedback.created_by`.
- Pengirim setiap pesan: `feedback_message.created_by`.
- Pihak pengirim: `feedback_message.sender_type`.
- Admin yang membalas: tampilkan nama user dari created_by masing-masing pesan Admin, bukan last_reply_by untuk seluruh pesan.
- `updated_by` hanya untuk audit; perubahan status baca tidak boleh mengubah nama pengirim yang ditampilkan.
- `last_reply_by` dan `closed_by` digunakan untuk informasi balasan terakhir dan penyelesaian.
- Resolve nama user melalui mekanisme link expansion atau user lookup existing yang berizin. Jika hanya ID tersedia, tampilkan ID sebagai fallback; jangan membuat nama fiktif. Hindari N+1 request dengan batch lookup/cache jika didukung.
- Jangan mengirim created_by/updated_by dari frontend; backend mengisinya otomatis berdasarkan sesi.

Contoh: Customer Budi di kiri, Admin Rina dan Admin Doni di kanan dengan nama masing-masing. Jika Doni menandai pesan Budi dibaca, nama pengirim tetap Budi.

## 6. UI/UX Daftar Laporan

Gunakan layout inbox dua panel: kiri daftar laporan, kanan detail dan percakapan. Pada layar sempit gunakan pola master-detail dengan tombol kembali. Ikuti tema light/dark dan komponen existing.

Ringkasan: Total Laporan, Menunggu, Dibalas, Selesai. Hitung dari seluruh cakupan data yang diizinkan, bukan hanya halaman aktif. Jika API belum mendukung agregasi, jangan tampilkan angka yang menyesatkan; laporkan keterbatasannya.

Daftar laporan menampilkan nomor laporan, nama pelapor, tipe, kategori, potongan deskripsi, status, waktu aktivitas terakhir, dan unread count jika didukung. Default urutan aktivitas terakhir terbaru; verifikasi dukungan sorting dan fallback ke created_at jika perlu. Sediakan pagination, refresh, filter tipe/kategori/status, pencarian nomor laporan/deskripsi sesuai dukungan API. Jangan mengirim filter customer_name yang belum tersedia. Pencarian nama pelapor hanya jika backend mendukungnya secara benar.

Detail menampilkan nomor, nama pelapor, tipe, kategori, status, tanggal laporan, attachment awal, percakapan, informasi balasan terakhir dan penyelesaian bila ada.

Percakapan: tampilkan description sebagai pesan awal Customer, kemudian feedback_message sesuai urutan waktu (tie-break ID bila didukung). Hindari duplikasi apabila backend sudah menyimpan pesan awal dalam feedback_message; verifikasi perilaku existing. Bubble Customer di kiri, Admin di kanan. Setiap bubble menampilkan nama pengirim, isi pesan, waktu kirim, dan indikator baca yang relevan. Gunakan scroll percakapan, pagination pesan, dan auto-scroll yang tidak mengganggu pengguna ketika membaca histori.

Composer: textarea, tombol Kirim, validasi trim nonkosong, loading, cegah double submit, pertahankan draft jika gagal. Tidak ada pilihan sender_type. Tiket Selesai bersifat read-only. Tampilkan konfirmasi sebelum menyelesaikan laporan.

## 7. API flow

### Daftar dan detail

GET `/feedback`, GET `/feedback/{name}`, GET `/feedback_category`. Ambil pesan melalui GET `/feedback_message` dengan filter feedback sama dengan ID laporan. Contoh parameter logis:

```json
{"filters":[["feedback","=","CS.2026.12.22.00001"]],"order_by":"created_at asc"}
```

Encode parameter mengikuti API client existing. Jangan mengambil semua pesan seluruh customer untuk difilter di browser.

### Kirim balasan

POST `/feedback_message`

```json
{"feedback":"CS.2026.12.22.00001","sender_type":"Admin","message":"Baik Pak, akan kami cek terlebih dahulu."}
```

Backend harus memvalidasi role Admin, akses tiket, status belum Selesai, dan identitas audit. Jangan percaya sender_type dari client sebagai bukti permission. Setelah berhasil, refresh pesan dan metadata tiket. Jangan menampilkan pesan sebagai berhasil sebelum API mengonfirmasi.

Target business logic: insert pesan dan update feedback (`status_feedback` Dibalas, last_reply_at, last_reply_by) secara atomik di backend. Verifikasi apakah hook/service ini sudah tersedia. Jangan membuat update frontend terpisah tanpa persetujuan jika hook belum tersedia; laporkan blocker integrasi backend. Jangan mengubah backend dalam scope ini.

### Status baca

Saat percakapan benar-benar dibuka dan pesan Customer berhasil dimuat, tandai pesan Customer yang belum dibaca sebagai dibaca menggunakan endpoint/action existing (contoh PUT `/feedback_message/{name}` dengan is_read=1 dan read_at bila kontrak mengharuskannya). Jangan menandai pesan Admin sebagai dibaca dari ePanel. Jangan menimpa read_at yang sudah ada. Utamakan timestamp server. Status baca berlaku per pihak, bukan per admin. Laporan baru tanpa feedback_message tetap terlihat melalui status Menunggu; jangan mengarang unread count.

### Selesaikan laporan

Gunakan action existing atau PUT `/feedback/{name}` jika memang didukung. Target perubahan: `status_feedback` Selesai, closed_at dan closed_by dari backend/session. Verifikasi bahwa backend mencegah pesan baru pada tiket Selesai. Refresh detail dan daftar setelah sukses. Jika endpoint tidak tersedia atau tidak aman, laporkan blocker; jangan berpura-pura berhasil.

### Master kategori

GET `/feedback_category`, GET `/feedback_category/{name}`, POST `/feedback_category`, PUT `/feedback_category/{name}` sesuai kontrak existing. Form: feedback_category_name, type, description, disabled. Validasi nama wajib dan unique. Kategori yang pernah dipakai sebaiknya dinonaktifkan, bukan dihapus. Kategori nonaktif tetap tampil pada laporan historis.

## 8. Workflow status

| Aktivitas | Status target |
|---|---|
| Customer membuat laporan | Menunggu |
| Admin membalas | Dibalas |
| Customer membalas kembali | Menunggu |
| Admin membalas kembali | Dibalas |
| Admin menyelesaikan | Selesai |

Membaca pesan tidak mengubah status tiket. Status dan audit metadata merupakan sumber kebenaran backend. Jangan menyimpulkan Selesai dari status baca. Jangan implementasikan reopen. Perubahan dari sisi customer hanya merupakan kontrak integrasi untuk tahap berikutnya.

## 9. Permission dan error handling

Gunakan permission existing untuk menu, list, detail, reply, read, close, dan pengelolaan kategori. Backend wajib memvalidasi setiap akses; menyembunyikan tombol saja tidak cukup. Lampiran awal bersifat private: gunakan download/preview terautentikasi, jangan mengekspos URL private atau token. Render pesan sebagai teks aman, bukan HTML mentah. Tangani loading, empty, 401/403, 404, network error, validation error, dan konflik status. Jangan gunakan mock sebagai fallback diam-diam pada production. Refresh/polling mengikuti pola existing dan hentikan saat komponen unmount; jangan menambah WebSocket tanpa kebutuhan.

## 10. Acceptance criteria

- Menu dan halaman mengikuti UI, routing, permission, serta API client existing.
- Daftar dan filter bekerja dengan pagination server sesuai kontrak API.
- Identitas pelapor berasal dari feedback.created_by, tanpa ketergantungan pada feedback.user.
- Nama pengirim setiap pesan berasal dari created_by; updated_by tidak mengubah identitas pengirim.
- Customer kiri, semua Admin kanan; nama beberapa admin berbeda tetap terlihat.
- Balasan ePanel selalu sender_type Admin, tidak ada pilihan sender_type.
- Pesan kosong ditolak, double submit dicegah, kegagalan mempertahankan draft.
- Status dan metadata setelah balasan sesuai response backend.
- Hanya pesan Customer yang ditandai dibaca dari ePanel; read_at tidak ditimpa.
- Tiket Selesai tidak dapat dibalas dan tidak memiliki aksi reopen.
- Lampiran awal dan attachment pesan existing dapat dipreview/didownload secara aman; upload attachment balasan belum diimplementasikan.
- Master kategori dapat dibuat, diedit, dan dinonaktifkan; kategori historis tetap terlihat.
- Loading, empty, error, responsive dan light/dark berjalan sesuai standar proyek.
- Tidak ada perubahan schema backend atau modul lain tanpa persetujuan.

## 11. Instruksi pengerjaan Codex

1. Audit struktur existing ePanel dan kontrak API sebelum implementasi.
2. Identifikasi gap API, termasuk lookup nama user, status otomatis, unread, summary, dan endpoint close. Jangan menebak response.
3. Implementasikan service/types menggunakan pola existing, lalu menu, daftar, detail/chat, dan kategori.
4. Implementasikan integrasi yang sudah terverifikasi; laporkan dependency backend yang belum tersedia. Jangan mengirim request mutasi ke production untuk pengujian tanpa izin eksplisit.
5. Jalankan typecheck, lint, build, dan test yang tersedia. Uji skenario dua admin berbeda, status baca yang mengubah updated_by, kegagalan kirim, tiket selesai, kategori nonaktif, dan akses tanpa permission.
6. Perbarui README proyek dengan ringkasan modul dan cara pengujian sesuai standar existing.
7. Laporkan file yang berubah, hasil pengujian aktual, kontrak API yang terverifikasi, asumsi, dan blocker. Jangan mengklaim fitur lulus jika belum diuji.
