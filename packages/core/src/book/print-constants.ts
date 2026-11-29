/**
 * Standar batas cetak fisik untuk puzzle dan aktivitas buku (KDP / POD).
 * 
 * CATATAN PENTING:
 * Nilai-nilai ini diadopsi dari standar industri penerbitan print-on-demand (POD).
 * Harap dicek ulang terhadap spesifikasi teknis dan panduan cetak Amazon KDP terbaru sebelum rilis produksi.
 */

/**
 * Ukuran fisik minimum sel labirin dan sudoku (dalam mm).
 * Sumber: Standar kenyamanan garis pensil anak dan dewasa pada kertas 50-60 lb Amazon KDP.
 * Di bawah 3.5 mm, jalur labirin terlalu rapat dan sulit digambar menggunakan pensil standar.
 */
export const MIN_CELL_MM = 3.5;

/**
 * Ukuran fisik minimum huruf dalam kisi pencarian kata (dalam pt).
 * Sumber: Standar keterbacaan tipografi teks cetak hitam-putih pada resolusi 300 DPI.
 * Di bawah 7 pt, huruf cetak kisi wordsearch berisiko buram atau sulit dibaca bagi pembaca umum.
 * (Untuk buku edisi Large Print / Anak, disarankan minimal 10-14 pt).
 */
export const MIN_LETTER_PT = 7.0;
