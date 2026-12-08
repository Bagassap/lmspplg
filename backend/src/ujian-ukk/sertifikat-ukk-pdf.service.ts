import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { join } from 'path';
import { existsSync } from 'fs';
import { ASPEK_NILAI } from './aspek-nilai';

export type SertifikatPdfData = {
  nama: string;
  kelas: string;
  nomor: string;
  skor: Record<string, number>;
  rataRata: number;
};

export const TANGGAL_SERTIFIKAT = { tempat: 'Batang', tanggal: '25 November 2026', tahunUkk: 2026, tahunAjaran: '2026/2027' };
const KEPALA_SEKOLAH = 'Amin Zaenudin, SE.';
const KETUA_KK = 'Wahyu Hidayat, S.Kom.';

const ASET = join(process.cwd(), 'src', 'assets');
const FONT = (f: string) => join(ASET, 'fonts', f);
const GAMBAR = (f: string) => join(ASET, 'sertifikat', f);
const TEKS = '#1F1F1F';

export type JenisBackground = 'sertifikat' | 'nilai';
export const FOLDER_BACKGROUND = join(process.cwd(), 'storage', 'sertifikat-ukk');
export const pathBackground = (jenis: JenisBackground) => join(FOLDER_BACKGROUND, `background-${jenis}.jpg`);
export const pathBackgroundBawaan = (jenis: JenisBackground) => (jenis === 'sertifikat' ? GAMBAR('background.jpg') : null);
export function backgroundAktif(jenis: JenisBackground) {
  const kustom = pathBackground(jenis);
  return existsSync(kustom) ? kustom : pathBackgroundBawaan(jenis);
}

function formatNilai(n: number) {
  return Number.isInteger(n) ? String(n) : n.toLocaleString('id-ID', { maximumFractionDigits: 2 });
}

@Injectable()
export class SertifikatUkkPdfService {
  async build(data: SertifikatPdfData): Promise<Buffer> {
    const doc = new PDFDocument({ size: 'A4', margin: 0, autoFirstPage: false, info: { Title: `Sertifikat UKK ${data.nama}` } });
    doc.registerFont('Judul', FONT('BebasNeue-Regular.ttf'));
    doc.registerFont('Nama', FONT('Cinzel-Bold.ttf'));
    doc.registerFont('Isi', FONT('Poppins-Regular.ttf'));
    doc.registerFont('IsiSemi', FONT('Poppins-SemiBold.ttf'));
    doc.registerFont('IsiTebal', FONT('Poppins-Bold.ttf'));
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    const done = new Promise<Buffer>((resolve, reject) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
    });

    this.halamanSertifikat(doc, data);
    this.halamanNilai(doc, data);
    doc.end();
    return done;
  }

  private halamanSertifikat(doc: PDFKit.PDFDocument, data: SertifikatPdfData) {
    doc.addPage({ size: 'A4', margin: 0 });
    const W = doc.page.width;
    const H = doc.page.height;
    const bg = backgroundAktif('sertifikat');
    if (bg) doc.image(bg, 0, 0, { width: W, height: H });

    const tinggiSmk = 36;
    const lebarSmk = (843 / 174) * tinggiSmk;
    const tinggiPplg = 50;
    const lebarPplg = (676 / 904) * tinggiPplg;
    const jarak = 16;
    const total = lebarSmk + jarak + lebarPplg;
    const xAwal = (W - total) / 2;
    const yLogo = 72;
    doc.image(GAMBAR('logo-smk.png'), xAwal, yLogo + (tinggiPplg - tinggiSmk) / 2, { height: tinggiSmk });
    doc.image(GAMBAR('logo-pplg.png'), xAwal + lebarSmk + jarak, yLogo, { height: tinggiPplg });

    doc.font('Judul').fontSize(82).fillColor(TEKS).text('SERTIFIKAT', 0, 168, { width: W, align: 'center', characterSpacing: 3 });
    doc.font('IsiSemi').fontSize(10.5).fillColor(TEKS).text(data.nomor, 0, 254, { width: W, align: 'center' });

    doc.font('IsiSemi').fontSize(10.5).text('Diberikan Kepada :', 0, 300, { width: W, align: 'center' });

    const lebarNama = W - 150;
    let nama = data.nama.trim().toUpperCase().replace(/\s+/g, ' ');
    let ukuran = 32;
    doc.font('Nama');
    while (ukuran > 22 && doc.fontSize(ukuran).widthOfString(nama) > lebarNama) ukuran -= 1;
    if (doc.fontSize(ukuran).widthOfString(nama) > lebarNama) {
      const kata = nama.split(' ');
      nama = [...kata.slice(0, 2), ...kata.slice(2).map((k) => `${k.charAt(0)}.`)].join(' ');
    }
    const yNama = 326;
    const emas = doc.linearGradient(75, yNama, W - 75, yNama + ukuran);
    emas.stop(0, '#B07A12').stop(0.35, '#E3B53B').stop(0.55, '#F6D873').stop(0.75, '#D9A42C').stop(1, '#A8700E');
    doc.fontSize(ukuran).fillColor(emas).text(nama, 75, yNama + (32 - ukuran) / 2, { width: lebarNama, align: 'center', lineBreak: false });

    const lebarPar = 330;
    const xPar = (W - lebarPar) / 2;
    this.paragrafTengah(doc, [
      ['Isi', 'Telah mengikuti'],
      ['IsiTebal', 'Ujian Kompetensi Keahlian'],
      ['Isi', `(UKK) ${TANGGAL_SERTIFIKAT.tahunUkk}, Kompetensi Keahlian`],
      ['IsiTebal', 'Pengembangan Perangkat Lunak dan GIM'],
      ['Isi', `tahun ajaran ${TANGGAL_SERTIFIKAT.tahunAjaran}`],
    ], xPar, 384, lebarPar, 10.5, 15);

    doc.font('IsiTebal').fontSize(10.5).text(`${TANGGAL_SERTIFIKAT.tempat}, ${TANGGAL_SERTIFIKAT.tanggal}`, 0, 462, { width: W, align: 'center' });

    const xKiri = 96;
    const xKanan = 362;
    const lebarKol = 190;
    doc.font('Isi').fontSize(9.5).fillColor(TEKS);
    doc.text('Mengetahui,', xKiri, 512, { width: lebarKol });
    doc.text("Kepala SMK Ma'arif NU 01 Limpung", xKiri, 525, { width: lebarKol });
    doc.text('Ketua Kompetensi Keahlian', xKanan, 525, { width: lebarKol });
    doc.font('IsiTebal').fontSize(9.5);
    doc.text(KEPALA_SEKOLAH, xKiri, 590, { width: lebarKol });
    doc.text(KETUA_KK, xKanan, 590, { width: lebarKol });

    this.segel(doc, W / 2, 690, 52);
  }

  private paragrafTengah(doc: PDFKit.PDFDocument, bagian: [string, string][], x: number, y: number, lebar: number, ukuran: number, tinggiBaris: number) {
    const kata = bagian.flatMap(([font, teks]) => teks.split(' ').filter(Boolean).map((k) => ({ font, k })));
    doc.fontSize(ukuran).fillColor(TEKS);
    const spasi = doc.font('Isi').widthOfString(' ');
    const lebarKata = (w: { font: string; k: string }) => doc.font(w.font).widthOfString(w.k);
    const baris: { font: string; k: string }[][] = [[]];
    let isi = 0;
    for (const w of kata) {
      const l = lebarKata(w);
      const cur = baris[baris.length - 1];
      if (cur.length && isi + spasi + l > lebar) {
        baris.push([w]);
        isi = l;
      } else {
        isi += (cur.length ? spasi : 0) + l;
        cur.push(w);
      }
    }
    baris.forEach((b, i) => {
      const total = b.reduce((t, w, j) => t + lebarKata(w) + (j ? spasi : 0), 0);
      let cx = x + (lebar - total) / 2;
      for (const w of b) {
        doc.font(w.font).text(w.k, cx, y + i * tinggiBaris, { lineBreak: false });
        cx += lebarKata(w) + spasi;
      }
    });
  }

  private segel(doc: PDFKit.PDFDocument, cx: number, cy: number, r: number) {
    const titik: [number, number][] = [];
    const gerigi = 36;
    for (let i = 0; i < gerigi * 2; i++) {
      const sudut = (Math.PI * i) / gerigi - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.9;
      titik.push([cx + Math.cos(sudut) * rr, cy + Math.sin(sudut) * rr]);
    }
    doc.save();
    doc.opacity(0.25).circle(cx + 2, cy + 3, r).fill('#6B4A0B');
    doc.restore();

    const luar = doc.linearGradient(cx - r, cy - r, cx + r, cy + r);
    luar.stop(0, '#F7DC7A').stop(0.45, '#C8901E').stop(0.7, '#F2CF62').stop(1, '#9C6A0E');
    doc.polygon(...titik).fill(luar);

    const tengah = doc.linearGradient(cx + r, cy - r, cx - r, cy + r);
    tengah.stop(0, '#F9E38E').stop(0.5, '#D19A26').stop(1, '#A7720F');
    doc.circle(cx, cy, r * 0.8).fill(tengah);
    doc.circle(cx, cy, r * 0.8).lineWidth(1.2).stroke('#8A5C0A');
    doc.circle(cx, cy, r * 0.72).lineWidth(0.6).dash(1.5, { space: 1.5 }).stroke('#FBE7A1');
    doc.undash();

    const dalam = doc.linearGradient(cx - r, cy - r, cx + r, cy + r);
    dalam.stop(0, '#FCEBA6').stop(0.5, '#DDAA36').stop(1, '#B07A12');
    doc.circle(cx, cy, r * 0.64).fill(dalam);

    const sisi = r * 0.86;
    doc.save();
    doc.opacity(0.45);
    doc.image(GAMBAR('emblem-emas.png'), cx - sisi / 2, cy - sisi / 2 - 1, { fit: [sisi, sisi], align: 'center', valign: 'center' });
    doc.restore();
  }

  private halamanNilai(doc: PDFKit.PDFDocument, data: SertifikatPdfData) {
    doc.addPage({ size: 'A4', margin: 0 });
    const W = doc.page.width;
    const H = doc.page.height;
    const bg = backgroundAktif('nilai');
    if (bg) doc.image(bg, 0, 0, { width: W, height: H });
    else doc.rect(0, 0, W, H).fill('#F0EDE2');

    const xTabel = 94;
    const lebarTabel = W - xTabel * 2;
    const yTabel = 140;
    const tinggiBaris = 58;
    const lebarNilai = 98;

    doc.save();
    doc.opacity(0.16);
    const lebarWm = 300;
    doc.image(GAMBAR('logo-pplg-pudar.png'), (W - lebarWm) / 2, yTabel + 40, { width: lebarWm });
    doc.restore();

    doc.font('IsiSemi').fontSize(10).fillColor(TEKS);
    doc.text('Nama', 128, 80).text('Kelas', 128, 96);
    doc.text(':', 172, 80).text(':', 172, 96);
    doc.text(data.nama.toUpperCase(), 184, 80, { width: W - 184 - 90, lineBreak: false, ellipsis: true });
    doc.text(data.kelas.toUpperCase(), 184, 96);

    const baris = [
      ...ASPEK_NILAI.map((a) => ({ label: a.label, nilai: data.skor[a.key] })),
      { label: 'Nilai Rata - Rata', nilai: data.rataRata },
    ];
    doc.lineWidth(0.9).strokeColor('#1F1F1F');
    baris.forEach((b, i) => {
      const y = yTabel + i * tinggiBaris;
      doc.rect(xTabel, y, lebarTabel, tinggiBaris).stroke();
      doc.moveTo(xTabel + lebarTabel - lebarNilai, y).lineTo(xTabel + lebarTabel - lebarNilai, y + tinggiBaris).stroke();
      const lebarLabel = lebarTabel - lebarNilai - 40;
      doc.font('IsiSemi').fontSize(10).fillColor(TEKS);
      const tinggiTeks = doc.heightOfString(b.label, { width: lebarLabel, lineGap: 1 });
      doc.text(b.label, xTabel + 30, y + (tinggiBaris - tinggiTeks) / 2 + 1.5, { width: lebarLabel, lineGap: 1 });
      const nilai = b.nilai === undefined || b.nilai === null ? '-' : formatNilai(Number(b.nilai));
      doc.font('IsiSemi').fontSize(10.5).text(nilai, xTabel + lebarTabel - lebarNilai, y + tinggiBaris / 2 - 7, { width: lebarNilai, align: 'center' });
    });

    const yTtd = yTabel + baris.length * tinggiBaris + 30;
    const xTtd = xTabel + lebarTabel - 160;
    doc.font('Isi').fontSize(9.5).text('Ketua Kompetensi Keahlian', xTtd, yTtd, { width: 170 });
    doc.font('IsiTebal').fontSize(9.5).text(KETUA_KK, xTtd, yTtd + 56, { width: 170 });
  }
}
