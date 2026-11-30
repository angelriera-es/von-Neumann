export function exportSvgElement(
  svgElement: SVGSVGElement | null,
  filename: string,
  dark: boolean
) {
  if (!svgElement) return;

  const clone = svgElement.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', '1240');
  clone.setAttribute('height', '730');

  const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  bgRect.setAttribute('width', '1240');
  bgRect.setAttribute('height', '730');
  bgRect.setAttribute('fill', dark ? '#0B1120' : '#F8FAFC');
  clone.insertBefore(bgRect, clone.firstChild);

  const serializer = new XMLSerializer();
  const source = `<?xml version="1.0" encoding="UTF-8"?>\n${serializer.serializeToString(clone)}`;

  const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
