# Security Specification — Portal Kunci Jawaban ASAS SMPN 1 Sukowono

## 1. Data Invariants
1. Dokumen `answerKeys/{keyId}` hanya dapat dibuat, diubah, atau dihapus oleh admin terverifikasi (`email_verified == true`).
2. Setiap `answerKeys/{keyId}` wajib memiliki `grade` bernilai `"7"`, `"8"`, atau `"9"` dan `subjectId` dari daftar 7 mata pelajaran resmi (`bahasa-indonesia`, `pai`, `matematika`, `pend-pancasila`, `bahasa-inggris`, `ips`, `ipa`).
3. `driveUrl` hanya boleh kosong (`""`) atau berupa tautan HTTPS valid ke `drive.google.com` atau `docs.google.com` (maksimal 500 karakter).
4. Jika `isOpen == true`, maka `driveUrl` tidak boleh kosong (mencegah siswa membuka tautan kosong).
5. `createdAt` bersifat immutable setelah dibuat, dan `createdAt`/`updatedAt` wajib menggunakan `request.time`.
6. Koleksi `admins/{adminId}` hanya dapat dibaca oleh pemilik dokumen atau admin terotorisasi, dan hanya dapat ditulis oleh bootstrapped admin (`nurbasit.46@guru.smp.belajar.id` dengan `email_verified == true`).

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Create AnswerKey**: Pengguna anonim/tidak login mencoba membuat dokumen di `/answerKeys/7-ipa`.
2. **Non-Admin Authenticated Create**: Pengguna login dengan email non-admin (`siswa@gmail.com`) mencoba menulis `/answerKeys/7-ipa`.
3. **Unverified Admin Email Spoof**: Pengguna dengan token email admin namun `email_verified == false` mencoba menulis `/answerKeys/7-ipa`.
4. **Shadow Field Injection**: Admin mencoba membuat dokumen `/answerKeys/7-ipa` dengan field tambahan `isVerified: true`.
5. **Invalid URL / XSS Injection**: Admin mencoba menyimpan `driveUrl: "javascript:alert(1)"` atau `driveUrl: "http://evil.com"`.
6. **Open Without Drive URL**: Admin mencoba menyimpan `isOpen: true` sementara `driveUrl: ""`.
7. **Invalid Grade Manipulation**: Admin mencoba menyimpan `grade: "12"` atau `subjectId: "fisika-kuantum"`.
8. **Oversized String / Resource Exhaustion**: Admin mencoba mengisi `note` sepanjang 500 karakter (batas 160) atau `keyId` sepanjang 200 karakter.
9. **Spoofed Timestamp**: Admin mencoba mengirim `updatedAt` berupa timestamp masa lalu/kustom alih-alih `serverTimestamp()` (`request.time`).
10. **Immutable Field Mutation**: Admin mencoba mengubah `createdAt` pada operasi `update` di `/answerKeys/7-ipa`.
11. **Self-Assigned Admin Escalation**: Pengguna biasa mencoba membuat dokumen di `/admins/{uid}` untuk mengangkat dirinya sendiri sebagai admin.
12. **PII Leak via Blanket Read on Admins**: Pengguna biasa yang login mencoba membaca daftar `/admins` (`list`) atau dokumen admin lain (`get`).
