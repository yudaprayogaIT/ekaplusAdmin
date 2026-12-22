# EKA+ Admin (ePanel)

Frontend administrasi EKA+ berbasis Next.js. Semua integrasi API menggunakan konfigurasi terpusat di `src/config/api.ts` dan sesi Bearer dari `AuthContext`.

## Menjalankan project

```bash
npm install
npm run dev
```

Pemeriksaan kualitas yang tersedia:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

Project ini belum memiliki script test otomatis pada `package.json`.

## Modul Customer Service

Route `/customer-service` menyediakan:

- inbox laporan dengan filter, pencarian, pagination server, dan ringkasan seluruh data;
- detail laporan dan percakapan Customer/Admin;
- identitas pelapor dan pengirim pesan dari `created_by` beserta link expansion `full_name`;
- balasan Admin, read receipt pesan Customer, dan penyelesaian laporan;
- upload attachment JPG/PNG/WebP/PDF pada balasan Admin, serta preview dan download attachment melalui request terautentikasi;
- pengelolaan kategori termasuk aktivasi/nonaktivasi.

Update dan nonaktif kategori menggunakan `feedback_category.id` sebagai identifier resource; field `name` tidak dipakai untuk URL mutasi.

Modul menggunakan resource `feedback`, `feedback_message`, dan `feedback_category`. Field `user` dan `customer_name` tidak digunakan pada feedback. Identitas pelapor di-resolve dari `created_by`, lalu panel kanan menampilkan detail user dan hierarchy Member Of dari method `member_of/method/memberofusertree`.

### Kontrak backend yang wajib tersedia

- Insert `feedback_message` oleh Admin harus mengubah `status_feedback` menjadi `Dibalas` serta mengisi `last_reply_at` dan `last_reply_by` secara atomik.
- Update `is_read` harus memakai waktu server untuk mengisi `read_at` tanpa mengubah identitas pengirim.
- Perubahan `status_feedback` ke `Selesai` harus mengisi `closed_at` dan `closed_by` dari sesi serta menolak pesan berikutnya.
- Link expansion `created_by.full_name` harus tersedia atau API mengembalikan ID sebagai fallback.
- Attachment private harus menerima Bearer token dari request download.

Frontend selalu refresh setelah mutasi dan memvalidasi metadata hasil backend. Kegagalan hook ditampilkan sebagai error integrasi; frontend tidak mengarang audit metadata atau melakukan update status kedua.

Pencarian laporan memakai filter eksplisit `name` atau `description`. Generic search tidak dipakai agar field `customer_name` yang masih tercantum pada `SearchFields` backend tidak ikut diakses.

Spesifikasi lengkap terdapat di [README_CUSTOMER_SERVICE_EPANEL.md](README_CUSTOMER_SERVICE_EPANEL.md).
