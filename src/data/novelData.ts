import type { ChapterItem, CharacterItem, QuoteItem } from '../types';

export const AUTHOR_EMAIL = 'candra924848@gmail.com';
export const AUTHOR_NAME = 'Chandra Purna Irawan';
export const AUTHOR_PEN_NAME = 'Akimitsu';
export const AUTHOR_INSTAGRAM = '@chandraeveyone';
export const AUTHOR_INSTAGRAM_URL = 'https://instagram.com/chandraeveyone';
export const BOOK_PRICE_ONLINE = 'Rp 30.000,-';
export const BOOK_PRICE_PRINT = 'Rp 108.000,-';
export const PREVIEW_MIN_PAGE = 3;
export const PREVIEW_MAX_PAGE = 91;
export const TOTAL_BOOK_PAGES = 231;

export const NOVEL_TITLE = 'Tunggu Aku di Periode Selanjutnya';
export const NOVEL_SHORT_TITLE = 'Tunggu Aku…';
export const NOVEL_TAGLINE = 'Tentang kerja keras, kehilangan, dan janji yang menunggu waktunya.';

export const COVER_FRONT_SRC = '/assets/cover-front.jpg';
export const COVER_BACK_SRC = '/assets/cover-back.jpg';

export const PROLOG_PARAGRAPHS: string[] = [
  'Bunga flamboyan berguguran di halaman sekolah, merah dan basah di atas paving yang baru disiram hujan. Dua anak laki-laki berdiri berdampingan di bawah pohonnya. Yang satu memegang ijazah dengan kedua tangan, punggung tegak, seperti memegang piala. Yang lain menjepitnya dengan satu tangan, seperti memegang daftar belanjaan, dan tawanya pecah sebelum kamera sempat berbunyi.',
  '“Kita lulus bareng lagi nanti,” katanya sambil menyeka sudut mata dengan punggung tangan. Tak ada yang mencatat kalimat itu. Tak ada yang menggarisbawahinya. Sehelai kelopak jatuh di bahu salah satu dari mereka, dan tak ada yang mengusirnya.',
  'Bertahun-tahun kemudian, di sebuah kamar sempit di sebelah dapur, jempolnya berhenti di atas satu tombol. Lampu belajar berkedip seperti napas yang hampir habis. Di langit-langit, bercak lembap membentuk sesuatu yang mirip awan. Ia menatapnya sebentar, menekan tombol itu, lalu menarik selimut sampai ke dagu. “Iseng doang,” gumamnya. “Toh nggak bakal lolos.”',
  'Sesudah malam itu ada cangkir-cangkir kotor yang tak habis-habis dicuci, dus-dus yang diangkat sampai punggung melengkung, dan jaket hijau yang memudar di pundak. Telapak tangannya mengeras. Di bawah kukunya, hitam oli tak mau pergi. Di dasar kepalanya, tiga nama bersemayam seperti tiga batu di dasar sungai, tak bergeser meski airnya terus mengalir. Dan di suatu tempat, selembar ijazah masih menunggu untuk dipegang lebih tinggi.',
];

export const SYNOPSIS_PARAGRAPHS: string[] = [
  'Awan Pratama tidak punya cita-cita. Di SMA ia duduk di bangku paling belakang dan menjawab “lihat nanti” pada setiap pertanyaan tentang masa depan. Satu-satunya yang membuat hari-harinya tidak kosong adalah Meina, yang suatu hari berangkat kuliah ke luar negeri dan menghilang tanpa jejak.',
  'Tanpa sengaja, Awan lolos ke universitas yang hanya ia daftar karena iseng. Hari pertama kuliah, ia sadar dua hal: ia butuh uang, dan ia tidak punya laptop. Maka ia kuliah sambil bekerja, dari cafe, gudang, sampai menjadi pengemudi ojek online, belajar bahwa kejujuran dan kerja keras sering kali lebih mahal daripada yang tertulis di struk.',
  'Di sela semua itu, hatinya yang sudah dua kali ditinggalkan bertemu dengan Lena, perempuan yang jujur tentang banyak hal, tetapi masih menyimpan nama seseorang yang telah tiada. Sementara itu, sahabat lamanya, Yasa, masih memegang satu janji: lulus bersama, lalu berfoto lagi memegang ijazah.',
];

export const CHARACTERS: CharacterItem[] = [
  {
    name: 'Awan Pratama',
    description:
      'Anak SMA tanpa cita-cita yang lolos kuliah tanpa disangka, lalu menjalani hari dengan kuliah dan kerja.',
  },
  {
    name: 'Meina',
    description:
      'Pacar semasa SMA. Pergi mengejar beasiswa ke luar negeri dan menghapus jejaknya.',
  },
  {
    name: 'Meila',
    description:
      'Teman ospek yang hangat. Awan membiarkannya pergi karena terlalu sibuk bekerja.',
  },
  {
    name: 'Lena',
    description:
      'Perempuan yang ditemui Awan di sore hujan. Pernah berjualan ikan cupang dan menyimpan cerita tentang mantannya.',
  },
  {
    name: 'Yasa',
    description:
      'Juara kelas dan sahabat Awan. Tenang, teliti, dan memegang janji lulus bersama.',
  },
  {
    name: 'Dani',
    description: 'Adik sepupu Awan yang selalu mendengarkan tanpa menyela.',
  },
  {
    name: 'Om Toni',
    description:
      'Pemilik bengkel yang jujur sampai ke angka terkecil di struk.',
  },
  {
    name: 'Bang Fadel',
    description:
      'Atasan di gudang yang menggeser jadwal tanpa diminta dan berdiri di depan Awan saat ia dituduh.',
  },
];

export const QUOTES: QuoteItem[] = [
  {
    text: '“Kamu pasti tau. Kamu cuma takut bilang.”',
    source: 'Bab 1 — Iseng yang Kebablasan',
  },
  {
    text: '“Setidaknya kamu pernah punya sesuatu untuk dikejar.”',
    source: 'Bab 1 — Iseng yang Kebablasan',
  },
  {
    text: 'Menjadi baik, pikirnya, ternyata hanyalah cara lain untuk menjadi mudah ditinggalkan.',
    source: 'Bab 6 — Telepon Tengah Malam',
  },
];

export const CHAPTERS: ChapterItem[] = [
  { number: '—', title: 'Prolog', startPage: 3, chapterId: 'prolog', locked: false },
  { number: '1', title: 'Iseng yang Kebablasan', startPage: 7, chapterId: 'bab-1', locked: false },
  { number: '2', title: 'Dari Cafe ke Gudang', startPage: 27, chapterId: 'bab-2', locked: false },
  { number: '3', title: 'Awal Mula Roda Dua', startPage: 51, chapterId: 'bab-3', locked: false },
  { number: '4', title: 'Jalan Pintas', startPage: 72, chapterId: 'bab-4', locked: false },
  { number: '5', title: 'Lena', startPage: 92, locked: true },
  { number: '6', title: 'Telepon Tengah Malam', startPage: 111, locked: true },
  { number: '7', title: 'Es Teh dan Nasihat Adik Sepupu', startPage: 121, locked: true },
  { number: '8', title: 'Foto Berempat', startPage: 130, locked: true },
  { number: '9', title: 'Debu di Dalam Helm', startPage: 141, locked: true },
  { number: '10', title: 'Helm Pecah, Sandal Rusak', startPage: 151, locked: true },
  { number: '11', title: 'Lama Tak Bersua', startPage: 168, locked: true },
  { number: '12', title: 'Yasa dan Ijazah SMA', startPage: 174, locked: true },
  { number: '13', title: 'Sidang Lebih Dulu', startPage: 186, locked: true },
  { number: '14', title: 'Undangan yang Tak Terjawab', startPage: 195, locked: true },
  { number: '15', title: 'Kangen', startPage: 204, locked: true },
  { number: '16', title: 'Bioskop dan Dua Boneka', startPage: 218, locked: true },
  { number: '—', title: 'Profil Penulis', startPage: 230, locked: true },
];
