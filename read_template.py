import docx
doc = docx.Document(r'C:\Users\kunda\OneDrive\Desktop\DATA PRIVACY CASE STUDY\EMBEDDED_PROJECT\Report template.docx')
for i, para in enumerate(doc.paragraphs):
    print(f'[P{i}] Style={para.style.name!r}: {repr(para.text)[:120]}')
for i, table in enumerate(doc.tables):
    print(f'--- TABLE {i} ---')
    for r, row in enumerate(table.rows):
        for c, cell in enumerate(row.cells):
            print(f'  [{r},{c}]: {repr(cell.text)[:100]}')
