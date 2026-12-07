"""Apply the manuscript's editorial notes to the media that immediately follow."""
import re
from xml.etree import ElementTree as ET


def comparison_rows(note, count):
    """Read the order of plates in a note. Positions refer to this passage only."""
    if count < 2:
        return []
    if re.search(r"三张.*同一行", note) and count >= 3:
        return [(0, 3)]
    if not re.search(r"并排|并列|并置|双联|作为一组", note):
        return []
    if re.search(r"先并列.*再并列", note):
        return [(start, 2) for start in range(0, count - 1, 2)]
    if "构造图全幅在前" in note and "接浅、深底" in note:
        # The mark's construction precedes the two signatures. A fourth standalone
        # wayfinding plate follows, outside the three images described by this note.
        return [(1, 2)] if count >= 3 else []
    if re.search(r"后两图|之后两张|随后两份|再将.*作为一组", note):
        return [(count - 2, 2)]
    return [(0, 2)]


def set_image_size(plate, treatment):
    if plate.tag != "img":
        return
    plate.set("data-image-layout", treatment)
    if treatment.startswith("native"):
        plate.set("style", f'--original-width:{int(plate.get("width"))}px')


def full_width_plates(note, count):
    """Locate the items described as full-width; adjacent plates keep their own size."""
    if not count or not re.search(r"全宽|通栏|全幅|整行|占满内容宽度|纵向阅读", note):
        return []
    if "依次全宽" in note:
        return range(count)
    if "首图、影片" in note or "各自全宽" in note:
        return [0, count - 1]
    if re.search(r"最后全宽|下一行全宽|随后全宽", note):
        return [count - 1]
    if "手机四屏板须整行" in note and count == 3:
        return [1]
    if "两张四屏板纵向阅读" in note and count >= 2:
        return [count - 2, count - 1]
    return [0]


def apply_layout(group, note):
    """Keep native HTML tiles intact and interpret the remaining Markdown plates."""
    plates = [item for item in group if item.tag != "figcaption"]
    authored_rows = [p for p in plates if p.get("data-layout-source") == "html"]
    drawings = [p for p in plates if p.tag == "img"]
    group.set("data-layout-source", "annotation" if note else "manuscript")
    if "宽银幕影片" in note or "影片全宽" in note:
        layout = "film-sequence"
    elif re.search(r"草稿|画布|工作稿|代码草图|团队原型", note):
        layout = "design-boards"
    elif re.search(r"局部放大|按图边提取|内嵌原图", note):
        layout = "detail"
    elif authored_rows:
        layout = "comparison"
    else:
        layout = "sequence" if len(plates) > 1 else "full-width"

    for index in full_width_plates(note, len(plates)):
        plate = plates[index]
        if plate.tag in {"img", "svg", "video"} and not plate.get("data-image-layout"):
            plate.set("data-image-layout", "full-width")
    if "纵向阅读" in note:
        layout = "vertical-sequence"

    # An explicit SVG viewport, figure, grid or image width takes precedence.
    # Never break apart an already combined original to manufacture a row.
    if note and not authored_rows and len(drawings) == len(plates):
        if "正文栏宽" in note and "原始像素" in note:
            set_image_size(drawings[-1], "native-text")
        elif "列表局部靠左" in note:
            set_image_size(drawings[0], "native")
        elif "局部图按原生像素" in note and "→" in note and len(drawings) == 3:
            # Full workspace → controls detail → closing screen.
            set_image_size(drawings[1], "native")
        elif "按各自比例留白" in note:
            for plate in drawings:
                set_image_size(plate, "native")
        if "窄幅居中" in note:
            for plate in drawings:
                if plate.get("src").lower().endswith(".gif"):
                    set_image_size(plate, "portrait")

        rows = comparison_rows(note, len(plates))
        for start, width in reversed(rows):
            row = ET.Element("div", {
                "class": "case-pair",
                "data-layout": "comparison", "data-narrow-layout": "stack",
                "data-layout-source": "annotation"})
            row.extend(plates[start:start + width])
            group[start:start + width] = [row]
        if rows and layout != "design-boards":
            layout = "comparison" if len(group) == 1 else "comparison-sequence"
    group.set("data-layout", layout)
