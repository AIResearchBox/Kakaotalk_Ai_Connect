import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / ".doc_tools"))

import pypdfium2 as pdfium


pdf_path = Path(__file__).resolve().parent / "doc_render" / "architecture_lecture.pdf"
output_dir = pdf_path.parent / "pages"
output_dir.mkdir(parents=True, exist_ok=True)

document = pdfium.PdfDocument(str(pdf_path))
page_images = []
for index in range(len(document)):
    page = document[index]
    bitmap = page.render(scale=1.6)
    image = bitmap.to_pil()
    image.save(output_dir / f"page-{index + 1}.png")
    page_images.append(image.copy())

thumb_width = 360
thumbs = []
for image in page_images:
    ratio = thumb_width / image.width
    thumbs.append(image.resize((thumb_width, int(image.height * ratio))))

columns = 2
gap = 20
rows = (len(thumbs) + columns - 1) // columns
cell_height = max(image.height for image in thumbs)
sheet = __import__("PIL.Image", fromlist=["Image"]).new(
    "RGB",
    (
        columns * thumb_width + (columns + 1) * gap,
        rows * cell_height + (rows + 1) * gap,
    ),
    "white",
)
for index, image in enumerate(thumbs):
    x = gap + (index % columns) * (thumb_width + gap)
    y = gap + (index // columns) * (cell_height + gap)
    sheet.paste(image, (x, y))
sheet.save(output_dir / "contact-sheet.png")

print(f"{len(document)} pages rendered to {output_dir}")
