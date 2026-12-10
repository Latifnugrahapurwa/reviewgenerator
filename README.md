# ReviewMock Studio

Web app Next.js (App Router + Tailwind CSS) untuk kreator video produk yang ingin membuat **mockup halaman marketplace & komentar/review berbasis AI** dengan cepat—tanpa perlu copy-paste manual lewat Inspect Element.

## Fitur Utama

- **3 Template Desain Siap Pakai**:
  - **Halaman Produk Lengkap**: Gaya marketplace global (header toko, galeri gambar produk, harga, diskon, poin fitur, rating breakdown 5★–1★, dan daftar review).
  - **Fokus Customer Reviews**: Tampilan bersih khusus ringkasan rating & daftar review untuk close-up video.
  - **Kartu Overlay Video**: Kartu komentar mengambang dengan pilihan background **Clean White**, **Dark Studio**, atau **Green Screen (`#00b140`)** dan rasio **Desktop 16:9 / Mobile / Shorts 9:16**.
- **AI Comment Generator (Vercel AI SDK + AI Gateway / BYOK)**:
  - Ditenagai **Vercel AI SDK (`ai` + `Output.object` + `zod`)** dengan output terstruktur yang konsisten.
  - Mendukung **Vercel AI Gateway** (OIDC otomatis di Vercel atau `AI_GATEWAY_API_KEY` dengan format model `provider/model` seperti `google/gemini-2.5-flash`, `openai/gpt-4o-mini`, `anthropic/claude-haiku-4.5`), serta **BYOK (Bring Your Own Key)** langsung di browser (`localStorage`) untuk **Google Gemini** dan **OpenAI**.
- **Inline Click-to-Edit**:
  - Klik langsung teks apa saja di preview (judul produk, harga, nama reviewer, tanggal, isi komentar) untuk mengubahnya seketika.
- **Export & Rekam Layar**:
  - **Download PNG** resolusi tinggi (2x) langsung dari preview.
  - **Mode Rekam Layar** fullscreen tanpa toolbar editor (tekan `Esc` untuk keluar).
  - **Simpan / Export / Import JSON** project.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

## Deploy ke GitHub & Vercel

1. Inisialisasi Git dan push ke repository GitHub Anda:
   ```bash
   git init
   git add .
   git commit -m "Initial ReviewMock Studio app"
   git branch -M main
   git remote add origin https://github.com/USERNAME/REPO_NAME.git
   git push -u origin main
   ```
2. Buka [Vercel](https://vercel.com), pilih **Add New Project**, lalu import repository GitHub tersebut.
3. *(Opsional)* Di **Project Settings → Environment Variables**, tambahkan `AI_GATEWAY_API_KEY` (atau aktifkan Vercel OIDC untuk AI Gateway), maupun `GOOGLE_GENERATIVE_AI_API_KEY` / `OPENAI_API_KEY` jika tidak ingin menempel API key di browser.
4. Klik **Deploy**.
