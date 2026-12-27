# Lake Hillier, danau merah muda (@aeydmotion)

1080x1920, 30 fps, 1989 frame (66,3 detik), 31 gambar dengan rata-rata 2,14 detik. Semua set, tokoh, musik, dan efek dibuat dari kode; tidak ada gambar, model, atau suara unduhan.

## Menjalankan di GitHub
1. Taruh seluruh isi folder ini di akar repositori, termasuk folder `.github` (sering tersembunyi).
2. Tab Actions > **Render Pink Lake** > Run workflow. Gerbang jalan dulu; kalau ada butir gagal, termasuk satu tabrakan saja, render tidak dimulai. Setelah itu 12 mesin merender 166 frame masing-masing, lalu satu mesin mencampur suara dan meng-encode.
3. Ambil `pink-lake-mp4` di bagian Artifacts.

Lokal: `npm install && npx playwright install chromium`, `node check.mjs`, `node render.mjs frames 0-1988`, `bash finish.sh`. Intipan: `SCALE=.5 node render.mjs cek "0,249,1385"`.

## Library dan aset
Node 22, playwright 1.63.0 (Chromium), Python 3 + numpy, ffmpeg. Font Anton sudah ada di `web/fonts`. `sheet.py` (opsional) memakai Pillow.

## Suara narator: baca ini dulu
Rekaman asli (`voiceover-asli.wav`) berhenti di "The lake is waiting to blush." Kalimat "Don't forget to follow @aeydmotion" tidak terucap. `voiceover.wav` memakai kalimat itu dari voiceover Mountain Man, disambung setelah jeda 0,34 detik. Kalau ada rekaman lengkap yang baru: timpa `voiceover.wav`, jalankan `python3 timing.py voiceover.wav naskah.txt --out work`, sesuaikan `TOTAL` di `web/story.js`, lalu `node check.mjs`.

## Pemeriksa tabrakan (`tabrakan.mjs`)
Jalan otomatis di dalam `check.mjs`, bisa juga sendiri: `node tabrakan.mjs` atau `node tabrakan.mjs 1361-1424`. Memeriksa setiap frame, termasuk kedua lapisan saat transisi, dengan segitiga dan siluet yang sama dengan yang dilukis.
- tokoh x benda: kepala, badan, pakaian, kaki, sepatu, lengan, tangan, dan tiap jari
- tokoh x tokoh: bidang yang bersilangan atau berjarak kurang dari 10 cm saat bertindihan di layar
- benda x benda: segitiga berpotongan, atau satu benda seluruhnya di dalam benda padat lain
- benda dan tokoh x tanah, lantai, dinding, batang pohon; telapak melayang atau tenggelam
- duduk: pinggul harus setinggi permukaan bangku (toleransi 3 cm)
- kamera tidak boleh masuk ke tanah, air, benda, pohon, atau wajah

Pengecualian yang disengaja: gelas dan sepatu bot boleh masuk ke AIR, kapal mengapung, tiang spanduk tertancap di pasir, tali terikat pada ujungnya, tangan peneliti menyentuh bahu.
Cara tangan memegang: telapak digambar di belakang benda, empat jari digambar di depannya (`lapisKartu`, `pegangGelas`, `gapai` di `web/story.js`).

## Isi
| File | Isi |
|---|---|
| `web/story.js` | naskah gambar: cahaya, kamera, akting, benda di tangan, transisi, daftar bunyi, subtitle |
| `web/world.js`, `web/terrain.js` | Middle Island, danau, laut, hutan, puncak granit, kamar gelap, dunia mikro, semua benda, pijakan |
| `web/stickman.js` | narator (tiga usia), peneliti, kapten 1802, mikroba, alga; kerangka dan siluet untuk pemeriksa |
| `web/shaders.js`, `web/main.js` | mesin gambar dan 11 teknik render |
| `web/words.js` | waktu tiap kata (dari `timing.py`) |
| `check.mjs`, `tabrakan.mjs` | gerbang kualitas; menulis `work/bunyi.json` hanya kalau lolos |
| `audio.py`, `mix.py`, `finish.sh` | musik satu tema, efek, campuran, encode, pemeriksaan akhir |
| `stills/`, `referensi/` | intipan dan lembar standar; tidak dibaca kode |

## Sebelas teknik render, dipakai sesuai scene
| No | Teknik | Di mana terasa |
|---|---|---|
| 01 | Procedural Noise | pasir, granit, kerak garam, lantai hutan, riak danau |
| 02 | Bump Mapping | riak pasir, retakan granit, serat kayu, kristal garam |
| 03 | Roughness Map | pasir kusam, pasir basah di bibir air, garam mengilap, kuningan teropong |
| 04 | Ambient Occlusion | celah batu dan tajuk + SSAO layar; tidak menggelapkan tokoh |
| 05 | Directional Shadow | peta 2048, 12 ketukan, tepi lembut |
| 06 | Subsurface Scattering | air merah muda dalam gelas, sel mikroba, garam, daun |
| 07 | Planar Reflection | permukaan danau; genangan di pasir hanya saat badai |
| 08 | Fresnel Rim | dinding gelas, permukaan air, tepi tokoh menghadap matahari |
| 09 | Distance Fog | tipis di siang hari, tebal saat badai dan di dalam air |
| 10 | Emissive Bloom | terik matahari, lampu kamar gelap, pigmen menyala |
| 11 | ACES Tone Mapping | dunia memakai ACES; tokoh memakai kurva sendiri supaya putihnya bersih |

## Tambahan gambar yang tidak ada di naskah
Permen karet, kuas, foto di kamar gelap, sepatu bot, mikroba berwajah, dan air yang dituang kembali ke danau adalah bahasa gambar, bukan catatan sejarah. Kapten 1802 sengaja tidak diberi nama. Delapan kubus garam berarti "sekitar delapan kali lebih asin dari laut" sesuai naskah.

## Hasil gerbang
```
LOLOS  Potongan keras                     2                          maks 5
LOLOS  Whip pan                           8                          5-8
LOLOS  Dissolve / tembus / sambung        17 / 3 / 0                 tembus min 2
LOLOS  Ekor setelah kata terakhir         10 frame                   maks 15
LOLOS  Dua tokoh berdiri sejajar          0                          maks 2 shot
LOLOS  Shot dengan aksi seluruh badan     29/31                      min 60%
LOLOS  Shot tokoh sebagai pelaku          30/31                      min 60%
LOLOS  Narator terlihat                   27/29                      min 85% shot berwajah
LOLOS  Ukuran gambar berubah >= 1,4x      28/31                      min 70%
LOLOS  Kamera beku                        5.1%                       maks 10%
LOLOS  Pergantian gambar                  31                         30-38 (irama 2 dtk)
LOLOS  Napas rata-rata per gambar         2.14 dtk                   2,0-2,5
LOLOS  Set / suasana cahaya               11 / 12                    min 5 / 3
LOLOS  Makro / lebar                      9 / 6                      min 4 / 3
LOLOS  Objek kunci (gelas air merah muda) 17 shot, 17 arti           min 3 shot, min 3 arti
LOLOS  Ekspresi berbeda                   10                         min 8
LOLOS  Rangkaian ekspresi 3 tahap         15                         min 2
LOLOS  Close-up wajah                     25                         min 3
LOLOS  Kata per subtitle                  2                          maks 2
LOLOS  Suara mulai                        0 frame                    maks 3
LOLOS  Akibat terlihat sejak frame 0      danau kelabu, gelas bocor  sebelum 135
LOLOS  Peristiwa bunyi                    47, dari benda 72%         40-58 (35-50 per 57 dtk), benda min 70%
LOLOS  Bunyi kontak diuji jarak           30 dihitung, 0 dilihat     min 20 dihitung
LOLOS  Sudut kamera di tepi danau (utama) 16                         min 8
LOLOS  Teknik render terpasang            11/11, pantulan 21 shot    11
LOLOS  Banner                             2.0 dtk                    maks 2,5 dtk
LOLOS  Tabrakan, semua frame              0 dari 43927 pasangan      0 (2203 frame)
1989 frame, 4910 posisi tokoh, 0 temuan
```
