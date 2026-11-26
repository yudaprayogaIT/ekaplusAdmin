# Rewards & Benefits Demo Mode

Mode data ditentukan saat build dan tidak pernah fallback otomatis:

- `NEXT_PUBLIC_REWARDS_DATA_MODE=mock` (default, termasuk saat env tidak diisi): satu fixture `src/mocks/rewards/rewards-demo.json`, dengan state persisten pada namespace local storage khusus demo.
- `NEXT_PUBLIC_REWARDS_DATA_MODE=api`: repository memakai API backend existing. Aktifkan secara eksplisit hanya ketika backend sudah siap.
- `NEXT_PUBLIC_REWARDS_DATA_MODE=mock-api`: ePanel dan Ekaplus Mobile memakai state HTTP yang sama. Set `NEXT_PUBLIC_REWARDS_MOCK_API_URL` bila bukan `http://localhost:4100`.

Jalankan shared service untuk demo lintas aplikasi:

```bash
npm run rewards:mock-api
NEXT_PUBLIC_REWARDS_DATA_MODE=mock-api npm run dev
```

Mobile demo dapat memakai base URL yang sama. Kirim header `X-Demo-GPID: 910001` pada endpoint customer agar data ter-scope ke PT ABC. Service hanya untuk jaringan development, menyimpan state di memory, mendukung paging, lifecycle utama, idempotency, dan `POST /demo/reset`. Reset ditolak ketika `NODE_ENV=production`; `REWARDS_MOCK_RESET_KEY` dapat dipasang untuk membatasi reset.

Untuk build demo lokal tanpa server bersama:

```bash
NEXT_PUBLIC_REWARDS_DATA_MODE=mock npm run build
```

Reset Demo menghapus state namespace demo saja. API Mode tidak mengimpor state local storage dan tidak beralih ke mock saat request gagal.

