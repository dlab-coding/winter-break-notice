const toBlob = (canvas, type, quality) => new Promise((ok, no) =>
  canvas.toBlob(b => b ? ok(b) : no(new Error("이미지를 만들 수 없습니다.")), type, quality));

// 그림 한 장이 들어간 한 쪽짜리 PDF. 종이 크기는 mm로 정확히 맞춘다
async function toPDF(canvas, mm) {
  const jpg = new Uint8Array(await (await toBlob(canvas, "image/jpeg", .95)).arrayBuffer());
  const [w, h] = mm.map(n => (n * 72 / 25.4).toFixed(3)), enc = new TextEncoder(), parts = [], at = [];
  let size = 0;
  const add = v => { const b = typeof v === "string" ? enc.encode(v) : v; parts.push(b); size += b.length; };
  const obj = (...body) => { at.push(size); add(`${at.length} 0 obj\n`); body.forEach(add); add("\nendobj\n"); };
  const draw = `q ${w} 0 0 ${h} 0 0 cm /P Do Q`;
  add("%PDF-1.4\n"); add(new Uint8Array([37, 226, 227, 207, 211, 10]));
  obj("<< /Type /Catalog /Pages 2 0 R >>");
  obj("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  obj(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /P 4 0 R >> >> /Contents 5 0 R >>`);
  obj(`<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`, jpg, "\nendstream");
  obj(`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);
  const xref = size;
  add(`xref\n0 ${at.length + 1}\n0000000000 65535 f \n` + at.map(n => String(n).padStart(10, "0") + " 00000 n \n").join(""));
  add(`trailer\n<< /Size ${at.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}

export const encode = (canvas, format) => format.ext === "pdf" ? toPDF(canvas, format.mm) : toBlob(canvas, "image/png");

export function save(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
}
