# ArisanChain — bukti testnet

Stellar **testnet** saja. Tidak ada mainnet, tidak ada dana asli, tidak ada
wallet Haris yang disentuh. Akun demo dibuat ephemerally per run, didanai
Friendbot (10.000 XLM testnet/akun), secret key hanya di memori dan tidak
pernah ditulis ke disk.

## Status per 18 Des 2026

- Unit test logika arisan: **9/9 lolos** (`npm test`).
- Rerun demo 18 Des 2026: 6 akun testnet dibuat + didanai Friendbot, lalu
  pengiriman transaksi pertama terhalang approval sesi yang **timeout**
  sebelum transaksi terkirim. Hasil jujur: **0 transaksi terkirim, 0 tx hash**.
  Tidak ada hash yang dikarang.
- Rerun kedua 18 Des 2026 17:08 WIB atas persetujuan eksplisit Haris
  ("Gas rerun demo ArisanChain, kirim 12 tx testnet-nya"): 6 akun testnet
  baru dibuat + didanai Friendbot (escrow
  `GB4GQ672GJFAXWBLNO2QOUCADZUXXF4343HBGXOZKVYXNMTC3T7K4547`), lalu
  pengiriman transaksi pertama `ArisanRT05:R1:Andi` terhalang approval sesi
  yang **timeout lagi**. Hasil jujur tetap: **0/12 transaksi terkirim,
  0 tx hash**. Tidak di-retry tanpa perintah baru Haris.
- Yang dibutuhkan untuk menyelesaikan bukti: approval sesi yang benar-benar
  terjawab saat `npm run demo` mengirim 12 transaksi testnet
  (2 ronde × (5 kontribusi 10 XLM + 1 payout pot 50 XLM)). Run yang berhasil
  menulis `DEMO-RUN-<tanggal>.md` berisi semua hash + link explorer, dan
  `dashboard/proof.json` diperbarui dari hasil itu.

## Akun dari run 18 Des 2026 (public key saja, key sudah dibuang)

- escrow (pengurus): `GAOP2OMMZYZBBZIDSJE7K52EJ7SYMTWRAFIHZBTUYHCEP4P2OGBLFOLI` — https://stellar.expert/explorer/testnet/account/GAOP2OMMZYZBBZIDSJE7K52EJ7SYMTWRAFIHZBTUYHCEP4P2OGBLFOLI
- Andi: `GCRVEUWVTCRLZOL2KO4WB7NUFWKQSWDVSPTUVFUU6Q35A5HRWERKQESU`
- Budi: `GDS2LKWXUAEBDJRC73RBATEKIEO6JOGYBEB5L2XVSAQARV7WPNAKYR7X`
- Citra: `GB3EUVU2YSTWN7AJKUC7NC3C2DEUSSZR227PHHVDY5GWICYKKDP3SKN5`
- Dewi: `GAW22ODXONOXMBTZRNNKL4FP3O6PFZCTEJWV65UYE3TS7XHUGGSSLED7`
- Eko: `GBX4NHZTIFN32KXMYEPFEEUUUFHC4OA53BS63LVACWRH7IRRW6VCYGQJ`

## Transaksi

Belum ada. Tabel hash + link explorer
(`https://stellar.expert/explorer/testnet/tx/<hash>`) diisi dari run demo
yang berhasil, lalu diverifikasi satu-satu via Horizon testnet
(`GET https://horizon-testnet.stellar.org/transactions/<hash>`,
`successful: true`) sebelum masuk BUIDL.

## BERES 12/12 — 27 Des 2026

Semua 12 tx terkirim dan terverifikasi ulang di Horizon testnet (`successful: true`, memo cocok) pada 27 Des malam:

- `ArisanRT05:R1:Andi` — [f9485c43c27b2ce9d85453e259fd057982d9e9d8df93b11f67e96f9b1c9560cc](https://stellar.expert/explorer/testnet/tx/f9485c43c27b2ce9d85453e259fd057982d9e9d8df93b11f67e96f9b1c9560cc)
- `ArisanRT05:R1:Budi` — [f252c1808239f77fb8b674e436eb23c01cd846fa4a757d0721462523ed2248e0](https://stellar.expert/explorer/testnet/tx/f252c1808239f77fb8b674e436eb23c01cd846fa4a757d0721462523ed2248e0)
- `ArisanRT05:R1:Citra` — [87004fc754b65d7516432afb7c0a58b038c546cf05b21c57e8819f69bcbf20b4](https://stellar.expert/explorer/testnet/tx/87004fc754b65d7516432afb7c0a58b038c546cf05b21c57e8819f69bcbf20b4)
- `ArisanRT05:R1:Dewi` — [68b1f4d834bed56a21f9e629e624728a55c979d8872463b33c590deb9aeef7e0](https://stellar.expert/explorer/testnet/tx/68b1f4d834bed56a21f9e629e624728a55c979d8872463b33c590deb9aeef7e0)
- `ArisanRT05:R1:Eko` — [c3b51de2d81456db55229dcc43fab750502e50de7c15b617f195ad48013f8637](https://stellar.expert/explorer/testnet/tx/c3b51de2d81456db55229dcc43fab750502e50de7c15b617f195ad48013f8637)
- `ArisanRT05:R1:POT:Andi` — [090e8f1c247d10eee6ed92b66b8f21e9c7224f4a586a333ccb82fba475f53b7a](https://stellar.expert/explorer/testnet/tx/090e8f1c247d10eee6ed92b66b8f21e9c7224f4a586a333ccb82fba475f53b7a)
- `ArisanRT05:R2:Andi` — [9ae5cecff21f4678f561e9849dd0e74e3a7986ac76bb1c5bd4208ea48850776e](https://stellar.expert/explorer/testnet/tx/9ae5cecff21f4678f561e9849dd0e74e3a7986ac76bb1c5bd4208ea48850776e)
- `ArisanRT05:R2:Budi` — [b7dec75b54120fed7438a373dd71c6af8d2d4042c4a0e424d958825e45c296c9](https://stellar.expert/explorer/testnet/tx/b7dec75b54120fed7438a373dd71c6af8d2d4042c4a0e424d958825e45c296c9)
- `ArisanRT05:R2:Citra` — [676b14ba8ae3d4bf2bef1a648dc121d89a61edec125db866aabd6a76914f3f83](https://stellar.expert/explorer/testnet/tx/676b14ba8ae3d4bf2bef1a648dc121d89a61edec125db866aabd6a76914f3f83)
- `ArisanRT05:R2:Dewi` — [abb5c5444d96b0d25d7f5069eb618e3461b03c7288f3b845c1d6ea2518343aa7](https://stellar.expert/explorer/testnet/tx/abb5c5444d96b0d25d7f5069eb618e3461b03c7288f3b845c1d6ea2518343aa7)
- `ArisanRT05:R2:Eko` — [44bfedc73296ffab80ca94d42e88a1d3085e5fba8f6285e90f23d986edfd8c60](https://stellar.expert/explorer/testnet/tx/44bfedc73296ffab80ca94d42e88a1d3085e5fba8f6285e90f23d986edfd8c60)
- `ArisanRT05:R2:POT:Budi` — [b2cda0c005c23727c57d0ffd69ac567a991ca230794f970d2fa6df63f2463024](https://stellar.expert/explorer/testnet/tx/b2cda0c005c23727c57d0ffd69ac567a991ca230794f970d2fa6df63f2463024)
