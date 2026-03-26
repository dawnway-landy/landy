export function addWatermark(html: string): string {
    if (!html) return '';

    const watermarkStyle = `
<style>
  .dawnway-watermark {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%) rotate(-45deg);
    font-size: 80px;
    font-weight: bold;
    color: rgba(0, 0, 0, 0.05);
    pointer-events: none;
    z-index: 9999;
    white-space: nowrap;
    user-select: none;
    font-family: system-ui, -apple-system, sans-serif;
  }
</style>
`;

    const watermarkDiv = `
<div class="dawnway-watermark">PREVIEW · PREVIEW · PREVIEW</div>
`;

    // </head> 앞에 스타일 삽입
    const htmlWithStyle = html.replace('</head>', `${watermarkStyle}</head>`);

    // </body> 앞에 div 삽입
    const finalHtml = htmlWithStyle.replace('</body>', `${watermarkDiv}</body>`);

    return finalHtml;
}
