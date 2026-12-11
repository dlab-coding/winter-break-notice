function toBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => canvas.toBlob(
    blob => blob ? resolve(blob) : reject(new Error("이미지를 생성할 수 없습니다.")), type, quality
  ));
}

async function makePDF(canvas, dimensions) {
  const jpeg = new Uint8Array(await (await toBlob(canvas, "image/jpeg", .98)).arrayBuffer());
  const points = dimensions.map(n => (n * 72 / 25.4).toFixed(4));
  const encoder = new TextEncoder();
  const parts = [];
  const offsets = [0];
  let length = 0;
  function append(value) {
    const bytes = typeof value === "string" ? encoder.encode(value) : value;
    parts.push(bytes);
    length += bytes.length;
  }
  function object(id, segments) {
    offsets[id] = length;
    append(id + " 0 obj\n");
    segments.forEach(append);
    append("\nendobj\n");
  }
  append("%PDF-1.4\n");
  append(new Uint8Array([37, 226, 227, 207, 211, 10]));
  object(1, ["<< /Type /Catalog /Pages 2 0 R >>"]);
  object(2, ["<< /Type /Pages /Kids [3 0 R] /Count 1 >>"]);
  object(3, ["<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + points.join(" ") +
    "] /Resources << /XObject << /Poster 4 0 R >> >> /Contents 5 0 R >>"]);
  object(4, ["<< /Type /XObject /Subtype /Image /Width " + canvas.width + " /Height " + canvas.height +
    " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + jpeg.length + " >>\nstream\n",
    jpeg, "\nendstream"]);
  const draw = "q\n" + points[0] + " 0 0 " + points[1] + " 0 0 cm\n/Poster Do\nQ\n";
  object(5, ["<< /Length " + encoder.encode(draw).length + " >>\nstream\n", draw, "endstream"]);
  const xref = length;
  append("xref\n0 6\n0000000000 65535 f \n");
  offsets.slice(1).forEach(offset => append(String(offset).padStart(10,"0") + " 00000 n \n"));
  append("trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n");
  return new Blob(parts, { type: "application/pdf" });
}

export function encodePoster(canvas, format) {
  return format.extension === "pdf" ? makePDF(canvas, format.mm) : toBlob(canvas, "image/png");
}

export function saveDownload(blob, name) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
