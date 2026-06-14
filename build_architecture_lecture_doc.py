from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK, WD_LINE_SPACING
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor
from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / "로컬_AI_서버_시스템_아키텍처_강의자료.docx"
DIAGRAM = ROOT / "architecture_diagram.png"

FONT = "Malgun Gothic"
MONO = "Consolas"
NAVY = "17365D"
BLUE = "2E74B5"
DARK_BLUE = "1F4D78"
INK = "17202A"
MUTED = "5F6B76"
LIGHT_BLUE = "E8F1F8"
LIGHT_GRAY = "F2F4F7"
PALE_GREEN = "EAF4EA"
PALE_GOLD = "FFF4D6"
PALE_RED = "FCE8E6"
WHITE = "FFFFFF"
BORDER = "CCD6E0"


def set_run_font(run, name=FONT, size=None, color=INK, bold=None, italic=None):
    run.font.name = name
    run._element.get_or_add_rPr().rFonts.set(qn("w:ascii"), name)
    run._element.get_or_add_rPr().rFonts.set(qn("w:hAnsi"), name)
    run._element.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), name)
    if size is not None:
        run.font.size = Pt(size)
    if color:
        run.font.color.rgb = RGBColor.from_string(color)
    if bold is not None:
        run.bold = bold
    if italic is not None:
        run.italic = italic


def set_cell_shading(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)
    shd.set(qn("w:fill"), fill)


def set_cell_margins(cell, top=80, start=120, bottom=80, end=120):
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in("w:tcMar")
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)
    for margin, value in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
        node = tc_mar.find(qn(f"w:{margin}"))
        if node is None:
            node = OxmlElement(f"w:{margin}")
            tc_mar.append(node)
        node.set(qn("w:w"), str(value))
        node.set(qn("w:type"), "dxa")


def set_table_geometry(table, widths_dxa, indent=120):
    table.autofit = False
    table.alignment = WD_TABLE_ALIGNMENT.LEFT
    tbl_pr = table._tbl.tblPr
    tbl_w = tbl_pr.find(qn("w:tblW"))
    if tbl_w is None:
        tbl_w = OxmlElement("w:tblW")
        tbl_pr.append(tbl_w)
    tbl_w.set(qn("w:w"), str(sum(widths_dxa)))
    tbl_w.set(qn("w:type"), "dxa")

    tbl_ind = tbl_pr.find(qn("w:tblInd"))
    if tbl_ind is None:
        tbl_ind = OxmlElement("w:tblInd")
        tbl_pr.append(tbl_ind)
    tbl_ind.set(qn("w:w"), str(indent))
    tbl_ind.set(qn("w:type"), "dxa")

    grid = table._tbl.tblGrid
    for child in list(grid):
        grid.remove(child)
    for width in widths_dxa:
        col = OxmlElement("w:gridCol")
        col.set(qn("w:w"), str(width))
        grid.append(col)

    for row in table.rows:
        for index, width in enumerate(widths_dxa):
            cell = row.cells[index]
            tc_pr = cell._tc.get_or_add_tcPr()
            tc_w = tc_pr.find(qn("w:tcW"))
            if tc_w is None:
                tc_w = OxmlElement("w:tcW")
                tc_pr.append(tc_w)
            tc_w.set(qn("w:w"), str(width))
            tc_w.set(qn("w:type"), "dxa")
            set_cell_margins(cell)
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER


def set_repeat_table_header(row):
    tr_pr = row._tr.get_or_add_trPr()
    tbl_header = OxmlElement("w:tblHeader")
    tbl_header.set(qn("w:val"), "true")
    tr_pr.append(tbl_header)


def set_paragraph_shading(paragraph, fill):
    p_pr = paragraph._p.get_or_add_pPr()
    shd = p_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        p_pr.append(shd)
    shd.set(qn("w:fill"), fill)


def set_paragraph_border(paragraph, color=BORDER, size="8", space="4"):
    p_pr = paragraph._p.get_or_add_pPr()
    p_bdr = p_pr.find(qn("w:pBdr"))
    if p_bdr is None:
        p_bdr = OxmlElement("w:pBdr")
        p_pr.append(p_bdr)
    for edge in ("top", "left", "bottom", "right"):
        node = OxmlElement(f"w:{edge}")
        node.set(qn("w:val"), "single")
        node.set(qn("w:sz"), size)
        node.set(qn("w:space"), space)
        node.set(qn("w:color"), color)
        p_bdr.append(node)


def add_page_number(paragraph):
    paragraph.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run = paragraph.add_run("Page ")
    set_run_font(run, size=9, color=MUTED)
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = " PAGE "
    separate = OxmlElement("w:fldChar")
    separate.set(qn("w:fldCharType"), "separate")
    text = OxmlElement("w:t")
    text.text = "1"
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    run._r.extend([begin, instr, separate, text, end])


def add_numbering_definition(doc, num_id, abstract_id, ordered):
    numbering = doc.part.numbering_part.element
    abstract = OxmlElement("w:abstractNum")
    abstract.set(qn("w:abstractNumId"), str(abstract_id))
    multi = OxmlElement("w:multiLevelType")
    multi.set(qn("w:val"), "singleLevel")
    abstract.append(multi)

    lvl = OxmlElement("w:lvl")
    lvl.set(qn("w:ilvl"), "0")
    start = OxmlElement("w:start")
    start.set(qn("w:val"), "1")
    lvl.append(start)
    num_fmt = OxmlElement("w:numFmt")
    num_fmt.set(qn("w:val"), "decimal" if ordered else "bullet")
    lvl.append(num_fmt)
    lvl_text = OxmlElement("w:lvlText")
    lvl_text.set(qn("w:val"), "%1." if ordered else "•")
    lvl.append(lvl_text)
    suff = OxmlElement("w:suff")
    suff.set(qn("w:val"), "tab")
    lvl.append(suff)
    p_pr = OxmlElement("w:pPr")
    tabs = OxmlElement("w:tabs")
    tab = OxmlElement("w:tab")
    tab.set(qn("w:val"), "num")
    tab.set(qn("w:pos"), "540")
    tabs.append(tab)
    p_pr.append(tabs)
    ind = OxmlElement("w:ind")
    ind.set(qn("w:left"), "540")
    ind.set(qn("w:hanging"), "270")
    p_pr.append(ind)
    spacing = OxmlElement("w:spacing")
    spacing.set(qn("w:after"), "80")
    spacing.set(qn("w:line"), "300")
    spacing.set(qn("w:lineRule"), "auto")
    p_pr.append(spacing)
    lvl.append(p_pr)
    r_pr = OxmlElement("w:rPr")
    r_fonts = OxmlElement("w:rFonts")
    r_fonts.set(qn("w:ascii"), FONT)
    r_fonts.set(qn("w:hAnsi"), FONT)
    r_fonts.set(qn("w:eastAsia"), FONT)
    r_pr.append(r_fonts)
    lvl.append(r_pr)
    abstract.append(lvl)
    first_num_index = next(
        (
            index
            for index, child in enumerate(numbering)
            if child.tag == qn("w:num")
        ),
        len(numbering),
    )
    numbering.insert(first_num_index, abstract)

    num = OxmlElement("w:num")
    num.set(qn("w:numId"), str(num_id))
    abstract_num_id = OxmlElement("w:abstractNumId")
    abstract_num_id.set(qn("w:val"), str(abstract_id))
    num.append(abstract_num_id)
    numbering.append(num)


def apply_numbering(paragraph, num_id):
    p_pr = paragraph._p.get_or_add_pPr()
    num_pr = OxmlElement("w:numPr")
    ilvl = OxmlElement("w:ilvl")
    ilvl.set(qn("w:val"), "0")
    num_id_node = OxmlElement("w:numId")
    num_id_node.set(qn("w:val"), str(num_id))
    num_pr.extend([ilvl, num_id_node])
    p_pr.append(num_pr)


def add_bullet(doc, text):
    paragraph = doc.add_paragraph()
    apply_numbering(paragraph, 9001)
    run = paragraph.add_run(text)
    set_run_font(run, size=11)
    return paragraph


def add_step(doc, text, num_id=9002):
    paragraph = doc.add_paragraph()
    apply_numbering(paragraph, num_id)
    run = paragraph.add_run(text)
    set_run_font(run, size=11)
    return paragraph


def add_body(doc, text, bold_prefix=None):
    paragraph = doc.add_paragraph()
    paragraph.style = doc.styles["Normal"]
    if bold_prefix and text.startswith(bold_prefix):
        first = paragraph.add_run(bold_prefix)
        set_run_font(first, size=11, bold=True, color=DARK_BLUE)
        rest = paragraph.add_run(text[len(bold_prefix):])
        set_run_font(rest, size=11)
    else:
        run = paragraph.add_run(text)
        set_run_font(run, size=11)
    return paragraph


def add_callout(doc, title, text, fill=LIGHT_BLUE, accent=BLUE):
    paragraph = doc.add_paragraph()
    paragraph.paragraph_format.space_before = Pt(5)
    paragraph.paragraph_format.space_after = Pt(8)
    paragraph.paragraph_format.left_indent = Inches(0.10)
    paragraph.paragraph_format.right_indent = Inches(0.10)
    set_paragraph_shading(paragraph, fill)
    set_paragraph_border(paragraph, color=accent, size="10", space="5")
    title_run = paragraph.add_run(f"{title}\n")
    set_run_font(title_run, size=11, bold=True, color=accent)
    body_run = paragraph.add_run(text)
    set_run_font(body_run, size=10.5, color=INK)
    return paragraph


def add_code_block(doc, code):
    paragraph = doc.add_paragraph()
    paragraph.paragraph_format.space_before = Pt(4)
    paragraph.paragraph_format.space_after = Pt(8)
    paragraph.paragraph_format.left_indent = Inches(0.12)
    paragraph.paragraph_format.right_indent = Inches(0.12)
    paragraph.paragraph_format.line_spacing = 1.0
    set_paragraph_shading(paragraph, "F7F8FA")
    set_paragraph_border(paragraph, color=BORDER, size="6", space="4")
    run = paragraph.add_run(code)
    set_run_font(run, name=MONO, size=9.2, color="1E293B")
    return paragraph


def add_table(doc, headers, rows, widths, header_fill=LIGHT_BLUE):
    table = doc.add_table(rows=1, cols=len(headers))
    table.style = "Table Grid"
    set_table_geometry(table, widths)
    header = table.rows[0]
    set_repeat_table_header(header)
    for index, text in enumerate(headers):
        cell = header.cells[index]
        set_cell_shading(cell, header_fill)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_after = Pt(0)
        run = p.add_run(text)
        set_run_font(run, size=10, bold=True, color=NAVY)
    for values in rows:
        row = table.add_row()
        for index, value in enumerate(values):
            cell = row.cells[index]
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.08
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER if index == 0 else WD_ALIGN_PARAGRAPH.LEFT
            run = p.add_run(value)
            set_run_font(run, size=9.5)
    doc.add_paragraph().paragraph_format.space_after = Pt(0)
    return table


def add_heading(doc, text, level):
    paragraph = doc.add_paragraph(text, style=f"Heading {level}")
    paragraph.paragraph_format.keep_with_next = True
    return paragraph


def add_page_break(doc):
    paragraph = doc.add_paragraph()
    paragraph.add_run().add_break(WD_BREAK.PAGE)


def make_diagram():
    width, height = 1600, 860
    image = Image.new("RGB", (width, height), f"#{WHITE}")
    draw = ImageDraw.Draw(image)
    font_path = Path("C:/Windows/Fonts/malgun.ttf")
    bold_path = Path("C:/Windows/Fonts/malgunbd.ttf")
    body = ImageFont.truetype(str(font_path), 30)
    small = ImageFont.truetype(str(font_path), 24)
    heading = ImageFont.truetype(str(bold_path), 34)
    title = ImageFont.truetype(str(bold_path), 44)

    draw.text((60, 35), "같은 Wi-Fi 안에서 동작하는 로컬 AI 질의 시스템", font=title, fill=f"#{NAVY}")
    draw.text((60, 96), "외부 클라우드 없이 PC의 GPU와 로컬 모델이 답변을 생성한다.", font=body, fill=f"#{MUTED}")

    boxes = [
        (60, 220, 335, 500, "1. 태블릿", ["채팅 입력", "request_code.js", "GET 요청"], "E8F1F8"),
        (455, 220, 760, 500, "2. Node 서버", ["0.0.0.0:3000", "질문 검증", "응답 정리"], "EAF4EA"),
        (880, 220, 1170, 500, "3. Ollama", ["127.0.0.1:11434", "모델 실행 관리", "GPU 연결"], "FFF4D6"),
        (1290, 220, 1540, 500, "4. Gemma", ["gemma4:e4b", "답변 생성", "RTX 3080"], "FCE8E6"),
    ]
    for x1, y1, x2, y2, label, lines, fill in boxes:
        draw.rounded_rectangle((x1, y1, x2, y2), radius=24, fill=f"#{fill}", outline=f"#{BORDER}", width=4)
        tw = draw.textbbox((0, 0), label, font=heading)[2]
        draw.text(((x1 + x2 - tw) / 2, y1 + 42), label, font=heading, fill=f"#{NAVY}")
        y = y1 + 125
        for line in lines:
            tw = draw.textbbox((0, 0), line, font=small)[2]
            draw.text(((x1 + x2 - tw) / 2, y), line, font=small, fill=f"#{INK}")
            y += 52

    def arrow(x1, x2, y, label):
        draw.line((x1, y, x2, y), fill=f"#{BLUE}", width=8)
        draw.polygon([(x2, y), (x2 - 24, y - 15), (x2 - 24, y + 15)], fill=f"#{BLUE}")
        tw = draw.textbbox((0, 0), label, font=small)[2]
        draw.text(((x1 + x2 - tw) / 2, y - 58), label, font=small, fill=f"#{DARK_BLUE}")

    arrow(335, 455, 360, "HTTP GET")
    arrow(760, 880, 360, "POST /api/chat")
    arrow(1170, 1290, 360, "모델 실행")

    draw.line((1480, 560, 170, 560), fill=f"#{DARK_BLUE}", width=7)
    draw.polygon([(170, 560), (195, 545), (195, 575)], fill=f"#{DARK_BLUE}")
    draw.text((555, 580), "텍스트 답변: [AI 모델: gemma4:e4b] + 100자 이내 응답", font=small, fill=f"#{DARK_BLUE}")

    draw.rounded_rectangle((90, 690, 1510, 795), radius=18, fill="#F7F8FA", outline=f"#{BORDER}", width=3)
    draw.text((130, 716), "핵심: 태블릿은 AI를 직접 실행하지 않는다. PC 서버에 질문만 보내고 완성된 텍스트를 돌려받는다.", font=body, fill=f"#{INK}")
    image.save(DIAGRAM)


def configure_styles(doc):
    section = doc.sections[0]
    section.page_width = Inches(8.5)
    section.page_height = Inches(11)
    section.top_margin = Inches(1)
    section.bottom_margin = Inches(1)
    section.left_margin = Inches(1)
    section.right_margin = Inches(1)
    section.header_distance = Inches(0.492)
    section.footer_distance = Inches(0.492)

    normal = doc.styles["Normal"]
    normal.font.name = FONT
    normal._element.rPr.rFonts.set(qn("w:ascii"), FONT)
    normal._element.rPr.rFonts.set(qn("w:hAnsi"), FONT)
    normal._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    normal.font.size = Pt(11)
    normal.font.color.rgb = RGBColor.from_string(INK)
    normal.paragraph_format.space_before = Pt(0)
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.line_spacing = 1.25

    heading_tokens = {
        1: (16, BLUE, 18, 10),
        2: (13, BLUE, 14, 7),
        3: (12, DARK_BLUE, 10, 5),
    }
    for level, (size, color, before, after) in heading_tokens.items():
        style = doc.styles[f"Heading {level}"]
        style.font.name = FONT
        style._element.rPr.rFonts.set(qn("w:ascii"), FONT)
        style._element.rPr.rFonts.set(qn("w:hAnsi"), FONT)
        style._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
        style.font.size = Pt(size)
        style.font.color.rgb = RGBColor.from_string(color)
        style.font.bold = True
        style.paragraph_format.space_before = Pt(before)
        style.paragraph_format.space_after = Pt(after)
        style.paragraph_format.keep_with_next = True

    add_numbering_definition(doc, 9001, 9001, False)
    add_numbering_definition(doc, 9002, 9002, True)
    add_numbering_definition(doc, 9003, 9003, True)


def configure_header_footer(doc):
    section = doc.sections[0]
    header = section.header
    header_p = header.paragraphs[0]
    header_p.paragraph_format.space_after = Pt(0)
    run = header_p.add_run("로컬 AI 시스템 아키텍처  |  강의용 가이드")
    set_run_font(run, size=9, color=MUTED, bold=True)

    footer = section.footer
    footer_p = footer.paragraphs[0]
    add_page_number(footer_p)


def build_document():
    make_diagram()
    doc = Document()
    configure_styles(doc)
    configure_header_footer(doc)

    # Page 1: workshop-style opening
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(18)
    p.paragraph_format.space_after = Pt(2)
    run = p.add_run("LECTURE GUIDE")
    set_run_font(run, size=11, color=BLUE, bold=True)

    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(6)
    run = p.add_run("태블릿과 로컬 AI를 연결하는\n시스템 아키텍처")
    set_run_font(run, size=29, color=NAVY, bold=True)

    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(18)
    run = p.add_run("같은 Wi-Fi에서 GET 요청으로 질문하고, PC의 Gemma 모델이 답하는 구조")
    set_run_font(run, size=13.2, color=MUTED)

    strip = doc.add_table(rows=1, cols=4)
    set_table_geometry(strip, [2340, 2340, 2340, 2340], indent=0)
    strip.style = "Table Grid"
    set_repeat_table_header(strip.rows[0])
    metrics = [
        ("클라이언트", "태블릿"),
        ("중계 서버", "Node.js :3000"),
        ("AI 런타임", "Ollama :11434"),
        ("로컬 모델", "gemma4:e4b"),
    ]
    for cell, (label, value) in zip(strip.rows[0].cells, metrics):
        set_cell_shading(cell, LIGHT_BLUE)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_after = Pt(2)
        r = p.add_run(label + "\n")
        set_run_font(r, size=9, color=BLUE, bold=True)
        r = p.add_run(value)
        set_run_font(r, size=10.5, color=NAVY, bold=True)

    doc.add_paragraph()
    add_heading(doc, "이 강의에서 배우는 것", 1)
    for item in [
        "왜 태블릿과 AI 모델 사이에 별도 서버가 필요한지 설명할 수 있다.",
        "질문이 태블릿에서 출발해 Gemma 모델을 거쳐 다시 돌아오는 과정을 이해한다.",
        "IP 주소, 포트, HTTP 요청, Ollama의 역할을 쉬운 말로 설명할 수 있다.",
        "HTML 태그, 응답 지연, Wi-Fi 단절 같은 실제 문제의 원인과 해결법을 안다.",
    ]:
        add_bullet(doc, item)

    add_callout(
        doc,
        "30초 요약",
        "태블릿은 질문을 보내는 화면이고, PC는 질문을 접수하는 서버이자 AI가 실행되는 장소입니다. "
        "Node 서버가 질문을 Ollama에 전달하면 Gemma가 답을 만들고, 서버가 답을 100자 이내의 순수 텍스트로 정리해 태블릿에 돌려줍니다.",
        fill=PALE_GREEN,
        accent="3B7A57",
    )

    add_page_break(doc)

    # Page 2: architecture
    add_heading(doc, "1. 전체 시스템 구성", 1)
    add_body(doc, "아래 그림은 시스템을 물리적 위치와 통신 순서에 따라 단순화한 것입니다.")
    picture = doc.add_picture(str(DIAGRAM), width=Inches(6.45))
    picture._inline.docPr.set("title", "로컬 AI 시스템 구성도")
    picture._inline.docPr.set(
        "descr",
        "태블릿에서 Node 서버, Ollama, Gemma 모델로 이어지는 요청과 응답 흐름도",
    )
    p = doc.paragraphs[-1]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(8)

    add_heading(doc, "가장 쉬운 비유: 식당 주문", 2)
    analogy_rows = [
        ("태블릿", "손님", "질문을 입력하고 답변을 받는다."),
        ("Node 서버", "주문 접수대", "질문을 확인하고 AI에 전달하며 답변을 정리한다."),
        ("Ollama", "주방 운영 시스템", "어떤 모델을 사용할지 관리하고 GPU에서 실행한다."),
        ("Gemma 모델", "조리사", "질문을 이해하고 실제 답변을 만든다."),
        ("Wi-Fi", "주문 전달 통로", "태블릿과 PC가 서로 통신하게 한다."),
    ]
    add_table(doc, ["시스템 요소", "식당 비유", "실제 역할"], analogy_rows, [1800, 1800, 5760])

    add_callout(
        doc,
        "강의 핵심 문장",
        "태블릿이 AI인 것이 아니라, 태블릿은 같은 네트워크에 있는 PC의 AI 서비스를 원격으로 사용하는 것입니다.",
        fill=PALE_GOLD,
        accent="8A6500",
    )

    add_page_break(doc)

    # Page 3: components and lifecycle
    add_heading(doc, "2. 구성 요소별 역할", 1)
    component_rows = [
        ("태블릿", "request_code.js", "`ai 질문` 명령 감지, URL 인코딩, GET 요청, HTML 제거, 화면 출력"),
        ("공유기/Wi-Fi", "192.168.0.x 대역", "태블릿과 PC를 같은 사설 네트워크로 연결"),
        ("Node 서버", "server.js / 포트 3000", "입력 검증, Ollama 호출, 응답 정리, 오류 처리"),
        ("Ollama", "포트 11434", "Gemma 모델 로딩, GPU 추론, 모델 실행 상태 관리"),
        ("AI 모델", "gemma4:e4b", "한국어 질문을 받아 답변 생성"),
        ("GPU", "RTX 3080 10GB", "모델 연산을 가속해 응답 시간을 단축"),
    ]
    add_table(doc, ["요소", "현재 구성", "담당 업무"], component_rows, [1500, 2400, 5460])

    add_heading(doc, "3. 질문 한 번의 처리 순서", 1)
    steps = [
        "사용자가 태블릿 채팅방에 `ai 대한민국의 수도는 어디야?`라고 입력한다.",
        "request_code.js가 앞의 `ai `를 제거하고 질문만 추출한다.",
        "encodeURIComponent()가 한글과 공백을 URL에서 안전한 형태로 바꾼다.",
        "태블릿이 PC의 `192.168.0.8:3000/ask`로 HTTP GET 요청을 보낸다.",
        "Node 서버가 질문을 검사한 뒤 Ollama의 `/api/chat`에 전달한다.",
        "Ollama가 RTX 3080에서 `gemma4:e4b` 모델을 실행한다.",
        "Node 서버가 HTML/Markdown을 제거하고 답변을 최대 100자로 제한한다.",
        "태블릿이 모델명과 답변을 화면에 출력한다. 실패하면 한 번 재시도한다.",
    ]
    for step in steps:
        add_step(doc, step)

    add_callout(
        doc,
        "데이터 흐름을 한 줄로",
        "사용자 입력 → 태블릿 코드 → Wi-Fi → Node 서버 → Ollama → Gemma → Node 서버 → 태블릿 답변",
    )

    add_page_break(doc)

    # Page 4: API and code
    add_heading(doc, "4. 태블릿이 보내는 실제 요청", 1)
    add_body(doc, "태블릿은 JSON을 직접 만들지 않고 간단한 GET 주소를 호출합니다.")
    add_code_block(
        doc,
        "http://192.168.0.8:3000/ask\n"
        "  ?format=text\n"
        "  &question=대한민국의%20수도는%20어디야%3F",
    )

    add_heading(doc, "요청 주소를 구성하는 항목", 2)
    api_rows = [
        ("192.168.0.8", "PC의 Wi-Fi IP 주소", "IP가 바뀌면 태블릿 코드도 수정"),
        ("3000", "Node 서버가 기다리는 포트", "태블릿이 접근해야 하는 외부 포트"),
        ("/ask", "AI 질문 API 경로", "질문 처리 요청"),
        ("format=text", "순수 텍스트 응답 요청", "JSON 파싱 없이 사용"),
        ("question=...", "실제 질문", "한글은 URL 인코딩"),
    ]
    add_table(doc, ["항목", "뜻", "주의점"], api_rows, [1900, 3300, 4160])

    add_heading(doc, "태블릿 코드의 핵심", 2)
    add_code_block(
        doc,
        'var LOCAL_AI_URL = "http://192.168.0.8:3000/ask?format=text&question=";\n'
        "var url = LOCAL_AI_URL + encodeURIComponent(question);\n"
        "var answer = String(Utils.getWebText(url));\n"
        "replier.reply(answer);",
    )
    add_body(
        doc,
        "실제 코드에는 요청 실패 시 1회 재시도와, Utils.getWebText()가 덧붙일 수 있는 HTML 태그를 replace()로 제거하는 과정이 추가되어 있습니다.",
    )

    add_heading(doc, "서버가 돌려주는 최종 형태", 2)
    add_code_block(doc, "[AI 모델: gemma4:e4b]\n서울입니다.")
    add_callout(
        doc,
        "왜 format=text인가?",
        "태블릿 환경은 JSON 파서 사용이 제한적이므로, 서버에서 바로 읽을 수 있는 평문을 반환합니다. "
        "이렇게 하면 replace(), trim(), substring() 같은 기본 문자열 함수만으로 처리할 수 있습니다.",
        fill=PALE_GREEN,
        accent="3B7A57",
    )

    # Page 5: server internals and reliability
    add_heading(doc, "5. Node 서버 내부에서 하는 일", 1)
    server_steps = [
        ("1. 요청 수신", "0.0.0.0:3000에서 같은 네트워크의 요청을 받는다."),
        ("2. 입력 검증", "질문이 비어 있는지, 4,000자를 넘는지 확인한다."),
        ("3. 모델 호출", "Ollama의 127.0.0.1:11434/api/chat으로 질문을 전달한다."),
        ("4. 생성 제어", "생각 모드를 끄고 출력 토큰을 제한해 응답 시간을 안정화한다."),
        ("5. 텍스트 정리", "HTML, Markdown, 엔티티를 제거하고 최대 100자로 제한한다."),
        ("6. 결과 반환", "모델명을 붙여 text/plain 형식으로 태블릿에 돌려준다."),
    ]
    add_table(doc, ["단계", "서버 동작"], server_steps, [1800, 7560])

    add_heading(doc, "현재 주요 설정값", 2)
    settings_rows = [
        ("HOST", "0.0.0.0", "PC의 모든 네트워크 인터페이스에서 요청 수신"),
        ("PORT", "3000", "태블릿이 접속하는 Node 서버 포트"),
        ("AI_BASE_URL", "127.0.0.1:11434", "Ollama는 PC 내부에서만 접근"),
        ("AI_MODEL", "gemma4:e4b", "응답 생성 모델"),
        ("think", "false", "불필요한 장문 추론을 줄여 속도 안정화"),
        ("AI_KEEP_ALIVE", "30m", "모델을 메모리에 유지해 재로딩 지연 방지"),
        ("MAX_ANSWER_LENGTH", "100", "답변 본문을 100자 이내로 제한"),
    ]
    add_table(doc, ["설정", "현재 값", "의미"], settings_rows, [2300, 2200, 4860], header_fill=LIGHT_GRAY)

    add_heading(doc, "응답 안정화를 위해 적용한 장치", 2)
    for item in [
        "태블릿: 첫 요청이 실패하면 같은 주소로 한 번 더 요청한다.",
        "서버: 로컬 모델 호출 제한시간과 입력 길이를 검사한다.",
        "Ollama: 모델을 30분 동안 메모리에 유지한다.",
        "Gemma: 생각 모드를 끄고 짧고 간결한 한국어 답변을 지시한다.",
        "후처리: HTML/Markdown 제거와 100자 강제 제한을 이중으로 적용한다.",
    ]:
        add_bullet(doc, item)

    add_page_break(doc)

    # Page 6: network, security, troubleshooting
    add_heading(doc, "6. 네트워크 조건과 보안 경계", 1)
    add_body(doc, "태블릿이 PC 서버를 찾으려면 다음 조건이 모두 맞아야 합니다.")
    for item in [
        "태블릿의 Wi-Fi가 켜져 있고 PC와 같은 공유기에 연결되어 있어야 한다.",
        "PC의 현재 Wi-Fi IP가 태블릿 코드의 LOCAL_AI_URL과 일치해야 한다.",
        "Node 서버가 포트 3000에서 실행 중이어야 한다.",
        "Windows 방화벽이 사설 네트워크의 TCP 3000 접속을 허용해야 한다.",
        "Ollama가 PC 내부 포트 11434에서 실행 중이어야 한다.",
    ]:
        add_bullet(doc, item)

    add_callout(
        doc,
        "보안상 중요한 점",
        "현재 서버는 같은 네트워크에서 별도 인증 없이 접근할 수 있습니다. 공용 Wi-Fi에서는 사용하지 말고, "
        "실제 운영 환경에서는 API 키, 접근 IP 제한, HTTPS, 요청 횟수 제한을 추가해야 합니다.",
        fill=PALE_RED,
        accent="9B1C1C",
    )

    add_heading(doc, "자주 발생하는 문제와 해결", 2)
    trouble_rows = [
        ("서버 연결 오류", "태블릿 Wi-Fi 꺼짐 또는 다른 공유기", "Wi-Fi를 켜고 PC와 동일한 망인지 확인"),
        ("몇 번 뒤 연결 오류", "답변 생성이 태블릿 제한시간 초과", "think=false, 출력 제한, keep_alive 적용"),
        ("HTML 태그 표시", "태블릿 HTTP 함수가 문서 태그를 덧붙임", "서버와 태블릿 양쪽에서 태그 제거"),
        ("항상 502 오류", "Ollama 미실행 또는 모델 미설치", "Ollama와 gemma4:e4b 상태 확인"),
        ("갑자기 접속 불가", "PC IP 주소 변경", "ipconfig 확인 후 LOCAL_AI_URL 수정"),
        ("답변이 너무 김", "모델이 장문 생성", "MAX_ANSWER_LENGTH=100 적용"),
    ]
    add_table(doc, ["증상", "가능한 원인", "해결 방법"], trouble_rows, [2100, 3300, 3960], header_fill=PALE_GOLD)

    add_heading(doc, "상태 확인 주소", 2)
    add_code_block(doc, "http://192.168.0.8:3000/health")
    add_body(doc, '정상이면 {"status":"ok","provider":"ollama","model":"gemma4:e4b"} 형태가 반환됩니다.')

    # Page 7: lecture demo and speaker notes
    add_heading(doc, "7. 강의 시연 순서", 1)
    demo_steps = [
        "PC에서 Ollama와 Node 서버가 실행 중인지 확인한다.",
        "태블릿 Wi-Fi가 PC와 같은 공유기에 연결되어 있는지 보여준다.",
        "브라우저 또는 상태 주소로 `/health` 응답을 확인한다.",
        "태블릿에서 `ai 대한민국의 수도는 어디야?`를 입력한다.",
        "응답의 `[AI 모델: gemma4:e4b]` 표시와 100자 제한을 확인한다.",
        "Wi-Fi를 잠시 끄고 연결 오류를 재현한 뒤, 다시 켜서 정상 복구를 보여준다.",
    ]
    for step in demo_steps:
        add_step(doc, step, num_id=9003)

    add_heading(doc, "강사가 그대로 읽을 수 있는 설명", 2)
    add_callout(
        doc,
        "1분 설명 스크립트",
        "이 시스템에서 태블릿은 질문 입력기입니다. 질문을 같은 Wi-Fi의 PC 서버로 보내면, Node 서버가 "
        "Ollama에게 전달합니다. Ollama는 RTX 3080에서 Gemma 모델을 실행해 답을 만들고, Node 서버는 "
        "그 답을 HTML 없는 100자 이내 텍스트로 정리합니다. 마지막으로 태블릿이 모델명과 답변을 채팅방에 표시합니다. "
        "따라서 인터넷 클라우드 AI가 아니라, 우리 PC 안의 모델을 네트워크로 사용하는 구조입니다.",
        fill=LIGHT_BLUE,
        accent=BLUE,
    )

    add_heading(doc, "수강생 확인 질문", 2)
    questions = [
        "태블릿이 Ollama의 11434 포트에 직접 접속하지 않고 Node 서버를 거치는 이유는 무엇인가?",
        "0.0.0.0:3000과 127.0.0.1:11434의 차이는 무엇인가?",
        "PC의 IP 주소가 바뀌면 어느 코드를 수정해야 하는가?",
        "HTML 태그 제거와 100자 제한은 왜 모델 지시문만으로 충분하지 않은가?",
        "공용 Wi-Fi에서 현재 구조를 그대로 사용하면 어떤 위험이 있는가?",
    ]
    for question in questions:
        add_bullet(doc, question)

    add_heading(doc, "핵심 용어 정리", 2)
    terms_rows = [
        ("IP 주소", "네트워크에서 장치를 찾는 주소"),
        ("포트", "한 PC 안에서 특정 프로그램을 찾아가는 번호"),
        ("HTTP GET", "주소에 질문을 담아 서버에 요청하는 방식"),
        ("API", "프로그램끼리 요청과 응답을 주고받는 약속"),
        ("Ollama", "로컬 AI 모델을 설치하고 실행하는 프로그램"),
        ("추론", "AI 모델이 입력을 바탕으로 답변을 생성하는 과정"),
    ]
    add_table(doc, ["용어", "쉬운 뜻"], terms_rows, [2200, 7160], header_fill=LIGHT_GRAY)

    add_callout(
        doc,
        "마무리",
        "핵심은 역할 분리입니다. 태블릿은 입력과 표시, Node 서버는 통신과 정리, Ollama는 실행 관리, "
        "Gemma는 답변 생성을 담당합니다. 각 역할을 분리했기 때문에 모델이나 태블릿 코드를 바꾸더라도 전체 구조를 쉽게 유지할 수 있습니다.",
        fill=PALE_GREEN,
        accent="3B7A57",
    )

    core = doc.core_properties
    core.title = "태블릿과 로컬 AI를 연결하는 시스템 아키텍처"
    core.subject = "Node.js, Ollama, Gemma를 활용한 로컬 AI 서버 강의 자료"
    core.author = "AI Work Space"
    core.keywords = "로컬 AI, Ollama, Gemma, Node.js, 태블릿, 시스템 아키텍처"

    doc.save(OUTPUT)
    return OUTPUT


if __name__ == "__main__":
    print(build_document())
